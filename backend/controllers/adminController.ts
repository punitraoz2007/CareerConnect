import type { Response, NextFunction } from 'express';
import { User } from '../models/User.ts';
import { Job } from '../models/Job.ts';
import { Application } from '../models/Application.ts';
import { SavedJob } from '../models/SavedJob.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString, isValidObjectId } from '../middleware/validateMiddleware.ts';

function formatMonthLabel(year: number, month: number): string {
  const date = new Date(year, month - 1, 1);
  return date.toLocaleString('en-US', { month: 'short', year: '2-digit' });
}

export async function getDashboardStats(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [
      totalUsers,
      totalEmployers,
      totalJobSeekers,
      totalJobs,
      totalApplications,
      pendingEmployersCount,
      reportedJobsCount,
      recentUsers,
      recentJobs,
      userTrendRaw,
      jobTrendRaw,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'employer' }),
      User.countDocuments({ role: 'jobseeker' }),
      Job.countDocuments(),
      Application.countDocuments(),
      User.countDocuments({ role: 'employer', approvalStatus: 'pending' }),
      Job.countDocuments({ 'reports.0': { $exists: true } }),
      User.find().sort({ createdAt: -1 }).limit(6).lean(),
      Job.find()
        .populate('companyId', 'companyName location')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      User.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              role: '$role',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Job.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            jobs: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    const regMap = new Map<string, { month: string; jobseekers: number; employers: number }>();
    for (const item of userTrendRaw as Array<{
      _id: { year: number; month: number; role: string };
      count: number;
    }>) {
      const key = `${item._id.year}-${item._id.month}`;
      if (!regMap.has(key)) {
        regMap.set(key, {
          month: formatMonthLabel(item._id.year, item._id.month),
          jobseekers: 0,
          employers: 0,
        });
      }
      const entry = regMap.get(key)!;
      if (item._id.role === 'jobseeker') entry.jobseekers += item.count;
      if (item._id.role === 'employer') entry.employers += item.count;
    }

    const jobAnalytics = (
      jobTrendRaw as Array<{ _id: { year: number; month: number }; jobs: number }>
    ).map((item) => ({
      month: formatMonthLabel(item._id.year, item._id.month),
      jobs: item.jobs,
    }));

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalEmployers,
        totalJobSeekers,
        totalJobs,
        totalApplications,
        pendingEmployersCount,
        reportedJobsCount,
      },
      registrationAnalytics: Array.from(regMap.values()),
      jobAnalytics,
      recentUsers,
      recentJobs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const role = asCleanString(req.query.role, 30);
    const approvalStatus = asCleanString(req.query.approvalStatus, 30);
    const search = asCleanString(req.query.search, 100);

    const filter: Record<string, unknown> = {};
    if (role && ['admin', 'employer', 'jobseeker'].includes(role)) {
      filter.role = role;
    }
    if (approvalStatus && ['pending', 'approved', 'rejected'].includes(approvalStatus)) {
      filter.approvalStatus = approvalStatus;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { location: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();

    res.json({
      success: true,
      users,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminJobs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const onlyReported = req.query.reported === 'true';
    const filter: Record<string, unknown> = {};
    if (onlyReported) {
      filter['reports.0'] = { $exists: true };
    }

    const jobs = await Job.find(filter)
      .populate('companyId', 'companyName location')
      .populate('employerId', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      jobs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminApplications(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const applications = await Application.find()
      .populate({
        path: 'jobId',
        select: 'title location category companyId',
        populate: { path: 'companyId', select: 'companyName' },
      })
      .populate('jobSeekerId', 'name email')
      .populate('employerId', 'name email')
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

export async function updateEmployerApproval(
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

    const status = asCleanString(req.body.approvalStatus, 30);
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      next(new AppError('approvalStatus must be approved, rejected, or pending.', 400));
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      next(new AppError('Employer user not found.', 404));
      return;
    }
    if (user.role !== 'employer') {
      next(new AppError('Approval status applies only to employer accounts.', 400));
      return;
    }

    user.approvalStatus = status as typeof user.approvalStatus;
    user.isApproved = status === 'approved';
    await user.save();

    res.json({
      success: true,
      message: `Employer account marked as ${status}.`,
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteJobByAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid job ID.', 400));
      return;
    }

    const job = await Job.findById(id);
    if (!job) {
      next(new AppError('Job not found.', 404));
      return;
    }

    await Promise.all([
      Application.deleteMany({ jobId: job._id }),
      SavedJob.deleteMany({ jobId: job._id }),
      Job.deleteOne({ _id: job._id }),
    ]);

    res.json({
      success: true,
      message: 'Job listing removed by administrator.',
    });
  } catch (err) {
    next(err);
  }
}
