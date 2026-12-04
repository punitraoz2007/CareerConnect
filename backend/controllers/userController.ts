import fs from 'fs';
import type { Response, NextFunction } from 'express';
import { User } from '../models/User.ts';
import { Company } from '../models/Company.ts';
import { Job } from '../models/Job.ts';
import { Application } from '../models/Application.ts';
import { SavedJob } from '../models/SavedJob.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString, isValidObjectId } from '../middleware/validateMiddleware.ts';
import { deleteResumeFile, resolveSafeResumePath } from '../utils/fileHelper.ts';

export async function getProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Not authenticated.', 401));
      return;
    }
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Not authenticated.', 401));
      return;
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      next(new AppError('User account not found.', 404));
      return;
    }

    if (req.body.name !== undefined) {
      const cleanName = asCleanString(req.body.name, 100);
      if (cleanName.length < 2) {
        next(new AppError('Name must be at least 2 characters.', 400));
        return;
      }
      user.name = cleanName;
    }
    if (req.body.phone !== undefined) user.phone = asCleanString(req.body.phone, 40);
    if (req.body.headline !== undefined) user.headline = asCleanString(req.body.headline, 140);
    if (req.body.bio !== undefined) user.bio = asCleanString(req.body.bio, 2000);
    if (req.body.location !== undefined) user.location = asCleanString(req.body.location, 120);
    if (req.body.experienceSummary !== undefined) {
      user.experienceSummary = asCleanString(req.body.experienceSummary, 1000);
    }

    if (req.body.skills !== undefined) {
      if (Array.isArray(req.body.skills)) {
        user.skills = req.body.skills
          .map((s: unknown) => asCleanString(s, 50))
          .filter(Boolean)
          .slice(0, 20);
      } else if (typeof req.body.skills === 'string') {
        user.skills = req.body.skills
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
          .slice(0, 20);
      }
    }

    if (req.file) {
      if (user.resumeUrl) {
        deleteResumeFile(user.resumeUrl);
      }
      user.resumeUrl = `/uploads/resumes/${req.file.filename}`;
      user.resumeName = req.file.originalname;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadProfileResume(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || !req.user.resumeUrl) {
      next(new AppError('No resume found on your profile.', 404));
      return;
    }
    const safePath = resolveSafeResumePath(req.user.resumeUrl);
    if (!safePath || !fs.existsSync(safePath)) {
      next(new AppError('Resume file is no longer available on disk.', 404));
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(req.user.resumeName || 'resume.pdf')}"`
    );
    fs.createReadStream(safePath).pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const role = asCleanString(req.query.role, 30);
    const search = asCleanString(req.query.search, 100);

    const filter: Record<string, unknown> = {};
    if (role && ['admin', 'employer', 'jobseeker'].includes(role)) {
      filter.role = role;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { location: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      users,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid user ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Not authenticated.', 401));
      return;
    }

    const isSelf = String(req.user._id) === id;
    const isAdmin = req.user.role === 'admin';
    let isApplicantOfEmployer = false;

    if (req.user.role === 'employer' && !isSelf) {
      const application = await Application.findOne({
        employerId: req.user._id,
        jobSeekerId: id,
      });
      isApplicantOfEmployer = Boolean(application);
    }

    if (!isSelf && !isAdmin && !isApplicantOfEmployer) {
      next(new AppError('Access denied to this user profile.', 403));
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      next(new AppError('User not found.', 404));
      return;
    }

    res.json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid user ID.', 400));
      return;
    }
    if (req.user && String(req.user._id) === id) {
      next(new AppError('Administrators cannot delete their own active account.', 400));
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      next(new AppError('User not found.', 404));
      return;
    }

    if (user.resumeUrl) {
      deleteResumeFile(user.resumeUrl);
    }

    if (user.role === 'employer') {
      const employerJobs = await Job.find({ employerId: user._id }).select('_id');
      const jobIds = employerJobs.map((j) => j._id);
      await Application.deleteMany({ $or: [{ employerId: user._id }, { jobId: { $in: jobIds } }] });
      await SavedJob.deleteMany({ jobId: { $in: jobIds } });
      await Job.deleteMany({ employerId: user._id });
      await Company.deleteMany({ employerId: user._id });
    } else if (user.role === 'jobseeker') {
      const apps = await Application.find({ jobSeekerId: user._id });
      for (const app of apps) {
        if (app.resume && app.resume !== user.resumeUrl) {
          deleteResumeFile(app.resume);
        }
      }
      await Application.deleteMany({ jobSeekerId: user._id });
      await SavedJob.deleteMany({ jobSeekerId: user._id });
    }

    await User.deleteOne({ _id: user._id });

    res.json({
      success: true,
      message: 'User account and associated records removed.',
    });
  } catch (err) {
    next(err);
  }
}
