import fs from 'fs';
import type { Response, NextFunction } from 'express';
import { Application } from '../models/Application.ts';
import { Job } from '../models/Job.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString, isValidObjectId } from '../middleware/validateMiddleware.ts';
import { deleteResumeFile, resolveSafeResumePath } from '../utils/fileHelper.ts';

export async function applyToJob(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const jobId = asCleanString(req.body.jobId, 60);
    if (!isValidObjectId(jobId)) {
      if (req.file) deleteResumeFile(req.file.filename);
      next(new AppError('Invalid job ID.', 400));
      return;
    }

    const job = await Job.findById(jobId);
    if (!job) {
      if (req.file) deleteResumeFile(req.file.filename);
      next(new AppError('Job listing not found.', 404));
      return;
    }

    if (job.status !== 'active') {
      if (req.file) deleteResumeFile(req.file.filename);
      next(new AppError('This job listing is no longer accepting applications.', 400));
      return;
    }

    const existing = await Application.findOne({
      jobId: job._id,
      jobSeekerId: req.user._id,
    });
    if (existing) {
      if (req.file) deleteResumeFile(req.file.filename);
      next(new AppError('You have already applied to this job listing.', 409));
      return;
    }

    let resumePath = '';
    let resumeOriginalName = 'resume.pdf';

    if (req.file) {
      resumePath = `/uploads/resumes/${req.file.filename}`;
      resumeOriginalName = req.file.originalname;
    } else if (req.user.resumeUrl) {
      resumePath = req.user.resumeUrl;
      resumeOriginalName = req.user.resumeName || 'profile-resume.pdf';
    } else {
      next(
        new AppError(
          'Please attach a PDF resume or upload a resume to your Job Seeker profile first.',
          400
        )
      );
      return;
    }

    const coverLetter = asCleanString(req.body.coverLetter, 3000);

    const application = await Application.create({
      jobId: job._id,
      jobSeekerId: req.user._id,
      employerId: job.employerId,
      resume: resumePath,
      resumeOriginalName,
      coverLetter,
      status: 'pending',
    });

    const populated = await Application.findById(application._id).populate({
      path: 'jobId',
      populate: { path: 'companyId', select: 'companyName logo location' },
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      application: populated,
    });
  } catch (err) {
    if (req.file) deleteResumeFile(req.file.filename);
    next(err);
  }
}

export async function getMyApplications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const applications = await Application.find({ jobSeekerId: req.user._id })
      .populate({
        path: 'jobId',
        select: 'title location jobType category salaryMin salaryMax status companyId',
        populate: { path: 'companyId', select: 'companyName logo location industry' },
      })
      .sort({ appliedAt: -1 })
      .lean();

    res.json({
      success: true,
      applications,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmployerApplications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const filter: Record<string, unknown> = { employerId: req.user._id };
    const jobId = asCleanString(req.query.jobId, 60);
    const status = asCleanString(req.query.status, 30);

    if (jobId && isValidObjectId(jobId)) {
      filter.jobId = jobId;
    }
    if (status && ['pending', 'reviewing', 'shortlisted', 'accepted', 'rejected'].includes(status)) {
      filter.status = status;
    }

    const applications = await Application.find(filter)
      .populate('jobId', 'title location jobType category status')
      .populate('jobSeekerId', 'name email phone headline location skills experienceSummary profileImage')
      .sort({ appliedAt: -1 })
      .lean();

    const statusSummary = await Application.aggregate([
      { $match: { employerId: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      applications,
      statusSummary,
    });
  } catch (err) {
    next(err);
  }
}

export async function getApplicationById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid application ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const application = await Application.findById(id)
      .populate({
        path: 'jobId',
        populate: { path: 'companyId', select: 'companyName logo location' },
      })
      .populate('jobSeekerId', 'name email phone headline bio location skills experienceSummary profileImage')
      .lean();

    if (!application) {
      next(new AppError('Application not found.', 404));
      return;
    }

    const isJobSeekerOwner = String(application.jobSeekerId._id || application.jobSeekerId) === String(req.user._id);
    const isEmployerOwner = String(application.employerId) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isJobSeekerOwner && !isEmployerOwner && !isAdmin) {
      next(new AppError('Access denied to this application.', 403));
      return;
    }

    res.json({
      success: true,
      application,
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadApplicationResume(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid application ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const application = await Application.findById(id);
    if (!application) {
      next(new AppError('Application not found.', 404));
      return;
    }

    const isJobSeekerOwner = String(application.jobSeekerId) === String(req.user._id);
    const isEmployerOwner = String(application.employerId) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isJobSeekerOwner && !isEmployerOwner && !isAdmin) {
      next(new AppError('Access denied to this resume.', 403));
      return;
    }

    const safePath = resolveSafeResumePath(application.resume);
    if (!safePath || !fs.existsSync(safePath)) {
      next(new AppError('Resume file not found on server.', 404));
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(application.resumeOriginalName || 'applicant-resume.pdf')}"`
    );
    fs.createReadStream(safePath).pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid application ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const status = asCleanString(req.body.status, 30);
    if (!['pending', 'reviewing', 'shortlisted', 'accepted', 'rejected'].includes(status)) {
      next(new AppError('Invalid application status value.', 400));
      return;
    }

    const application = await Application.findById(id);
    if (!application) {
      next(new AppError('Application not found.', 404));
      return;
    }

    const isEmployerOwner = String(application.employerId) === String(req.user._id);
    if (!isEmployerOwner && req.user.role !== 'admin') {
      next(new AppError('Access denied. You can only manage applicants for your own jobs.', 403));
      return;
    }

    application.status = status as typeof application.status;
    await application.save();

    res.json({
      success: true,
      message: `Application status updated to ${status}.`,
      application,
    });
  } catch (err) {
    next(err);
  }
}

export async function withdrawApplication(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid application ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const application = await Application.findById(id);
    if (!application) {
      next(new AppError('Application not found.', 404));
      return;
    }

    const isOwner = String(application.jobSeekerId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('Access denied. You can only withdraw your own applications.', 403));
      return;
    }

    if (application.resume && application.resume !== req.user.resumeUrl) {
      deleteResumeFile(application.resume);
    }

    await Application.deleteOne({ _id: application._id });

    res.json({
      success: true,
      message: 'Application withdrawn successfully.',
    });
  } catch (err) {
    next(err);
  }
}
