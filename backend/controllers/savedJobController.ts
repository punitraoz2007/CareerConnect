import type { Response, NextFunction } from 'express';
import { SavedJob } from '../models/SavedJob.ts';
import { Job } from '../models/Job.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { isValidObjectId } from '../middleware/validateMiddleware.ts';

export async function saveJob(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    const jobId = req.params.jobId;
    if (!isValidObjectId(jobId)) {
      next(new AppError('Invalid job ID.', 400));
      return;
    }

    const job = await Job.findById(jobId);
    if (!job) {
      next(new AppError('Job listing not found.', 404));
      return;
    }

    const existing = await SavedJob.findOne({ jobSeekerId: req.user._id, jobId });
    if (existing) {
      res.json({
        success: true,
        message: 'Job already saved.',
        savedJob: existing,
      });
      return;
    }

    const savedJob = await SavedJob.create({
      jobSeekerId: req.user._id,
      jobId,
    });

    res.status(201).json({
      success: true,
      message: 'Job saved to your bookmarks.',
      savedJob,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSavedJobs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const savedJobs = await SavedJob.find({ jobSeekerId: req.user._id })
      .populate({
        path: 'jobId',
        populate: { path: 'companyId', select: 'companyName logo location industry' },
      })
      .sort({ createdAt: -1 })
      .lean();

    const validSaved = savedJobs.filter((item) => item.jobId !== null);

    res.json({
      success: true,
      savedJobs: validSaved,
    });
  } catch (err) {
    next(err);
  }
}

export async function removeSavedJob(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    const jobId = req.params.jobId;
    if (!isValidObjectId(jobId)) {
      next(new AppError('Invalid job ID.', 400));
      return;
    }

    await SavedJob.deleteOne({ jobSeekerId: req.user._id, jobId });

    res.json({
      success: true,
      message: 'Job removed from saved list.',
    });
  } catch (err) {
    next(err);
  }
}
