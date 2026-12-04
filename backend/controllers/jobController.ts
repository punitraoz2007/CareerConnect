import type { Request, Response, NextFunction } from 'express';
import { Job } from '../models/Job.ts';
import { Company } from '../models/Company.ts';
import { Application } from '../models/Application.ts';
import { SavedJob } from '../models/SavedJob.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString, isValidObjectId } from '../middleware/validateMiddleware.ts';

function parseStringArray(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((item) => asCleanString(item, 300)).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export async function createJob(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    let company = await Company.findOne({ employerId: req.user._id });
    if (!company && req.user.role === 'admin' && req.body.companyId) {
      company = await Company.findById(req.body.companyId);
    }

    if (!company) {
      next(
        new AppError(
          'Please create your Company Profile before posting your first job listing.',
          400
        )
      );
      return;
    }

    const title = asCleanString(req.body.title, 140);
    const description = asCleanString(req.body.description, 5000);
    const location = asCleanString(req.body.location, 120);
    const category = asCleanString(req.body.category, 80);
    const salaryMin = Number(req.body.salaryMin);
    const salaryMax = Number(req.body.salaryMax);

    if (!title || !description || !location || !category) {
      next(new AppError('Title, description, location, and category are required.', 400));
      return;
    }

    if (Number.isNaN(salaryMin) || Number.isNaN(salaryMax) || salaryMin < 0 || salaryMax < salaryMin) {
      next(new AppError('Please provide a valid salary range (maximum >= minimum).', 400));
      return;
    }

    const job = await Job.create({
      employerId: company.employerId,
      companyId: company._id,
      title,
      description,
      responsibilities: parseStringArray(req.body.responsibilities),
      requirements: parseStringArray(req.body.requirements),
      skills: parseStringArray(req.body.skills),
      location,
      category,
      jobType: req.body.jobType || 'Full-Time',
      experienceLevel: req.body.experienceLevel || 'Mid',
      salaryMin,
      salaryMax,
      status: req.body.status === 'draft' ? 'draft' : 'active',
      isFeatured: Boolean(req.body.isFeatured && req.user.role === 'admin'),
    });

    const populated = await Job.findById(job._id).populate('companyId');

    res.status(201).json({
      success: true,
      message: 'Job listing published successfully.',
      job: populated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const keyword = asCleanString(req.query.keyword, 100);
    const location = asCleanString(req.query.location, 100);
    const category = asCleanString(req.query.category, 80);
    const jobType = asCleanString(req.query.jobType, 40);
    const experienceLevel = asCleanString(req.query.experienceLevel, 40);
    const salaryMin = Number(req.query.salaryMin) || 0;
    const salaryMax = Number(req.query.salaryMax) || 0;
    const featured = req.query.featured === 'true';
    const sortParam = asCleanString(req.query.sort, 30) || 'latest';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));

    const filter: Record<string, unknown> = { status: 'active' };

    if (keyword) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingCompanies = await Company.find({ companyName: regex }).select('_id');
      const companyIds = matchingCompanies.map((c) => c._id);

      filter.$or = [
        { title: regex },
        { description: regex },
        { skills: regex },
        { category: regex },
        ...(companyIds.length > 0 ? [{ companyId: { $in: companyIds } }] : []),
      ];
    }

    if (location) {
      const escapedLoc = location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.location = new RegExp(escapedLoc, 'i');
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (jobType && jobType !== 'All') {
      filter.jobType = jobType;
    }

    if (experienceLevel && experienceLevel !== 'All') {
      filter.experienceLevel = experienceLevel;
    }

    if (salaryMin > 0) {
      filter.salaryMax = { $gte: salaryMin };
    }

    if (salaryMax > 0) {
      filter.salaryMin = { $lte: salaryMax };
    }

    if (featured) {
      filter.isFeatured = true;
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortParam === 'salary_desc') {
      sortObj = { salaryMax: -1, createdAt: -1 };
    } else if (sortParam === 'salary_asc') {
      sortObj = { salaryMin: 1, createdAt: -1 };
    }

    const [jobs, total, categoriesAggregation] = await Promise.all([
      Job.find(filter)
        .populate('companyId', 'companyName logo location industry companySize website')
        .sort(sortObj)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Job.countDocuments(filter),
      Job.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    res.json({
      success: true,
      jobs,
      categories: categoriesAggregation.map((c: { _id: string; count: number }) => ({
        name: c._id,
        count: c.count,
      })),
      pagination: {
        total,
        page,
        pages: Math.max(1, Math.ceil(total / limit)),
        limit,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyJobs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const jobs = await Job.find({ employerId: req.user._id })
      .populate('companyId', 'companyName logo location industry')
      .sort({ createdAt: -1 })
      .lean();

    const jobIds = jobs.map((j) => j._id);
    const appCounts = await Application.aggregate([
      { $match: { jobId: { $in: jobIds } } },
      {
        $group: {
          _id: '$jobId',
          totalApplicants: { $sum: 1 },
          pendingApplicants: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map<string, { totalApplicants: number; pendingApplicants: number }>(
      appCounts.map((item: { _id: unknown; totalApplicants: number; pendingApplicants: number }) => [
        String(item._id),
        {
          totalApplicants: item.totalApplicants,
          pendingApplicants: item.pendingApplicants,
        },
      ])
    );

    const enrichedJobs = jobs.map((job) => {
      const counts = countMap.get(String(job._id)) || {
        totalApplicants: 0,
        pendingApplicants: 0,
      };
      return {
        ...job,
        ...counts,
      };
    });

    res.json({
      success: true,
      jobs: enrichedJobs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getJobById(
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

    const job = await Job.findById(id)
      .populate('companyId', 'companyName logo description website location industry companySize')
      .lean();

    if (!job) {
      next(new AppError('Job listing not found.', 404));
      return;
    }

    const applicantCount = await Application.countDocuments({ jobId: job._id });

    res.json({
      success: true,
      job: {
        ...job,
        applicantCount,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateJob(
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
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const job = await Job.findById(id);
    if (!job) {
      next(new AppError('Job listing not found.', 404));
      return;
    }

    const isOwner = String(job.employerId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('Access denied. You can only modify your own job listings.', 403));
      return;
    }

    if (req.body.title !== undefined) job.title = asCleanString(req.body.title, 140);
    if (req.body.description !== undefined) job.description = asCleanString(req.body.description, 5000);
    if (req.body.location !== undefined) job.location = asCleanString(req.body.location, 120);
    if (req.body.category !== undefined) job.category = asCleanString(req.body.category, 80);
    if (req.body.jobType !== undefined) job.jobType = req.body.jobType;
    if (req.body.experienceLevel !== undefined) job.experienceLevel = req.body.experienceLevel;
    if (req.body.status !== undefined && ['active', 'closed', 'draft'].includes(req.body.status)) {
      job.status = req.body.status;
    }
    if (req.body.responsibilities !== undefined) {
      job.responsibilities = parseStringArray(req.body.responsibilities);
    }
    if (req.body.requirements !== undefined) {
      job.requirements = parseStringArray(req.body.requirements);
    }
    if (req.body.skills !== undefined) {
      job.skills = parseStringArray(req.body.skills);
    }
    if (req.body.salaryMin !== undefined) job.salaryMin = Number(req.body.salaryMin);
    if (req.body.salaryMax !== undefined) job.salaryMax = Number(req.body.salaryMax);
    if (req.user.role === 'admin' && req.body.isFeatured !== undefined) {
      job.isFeatured = Boolean(req.body.isFeatured);
    }

    if (job.salaryMax < job.salaryMin) {
      next(new AppError('Maximum salary must be greater than or equal to minimum salary.', 400));
      return;
    }

    await job.save();
    const populated = await Job.findById(job._id).populate('companyId');

    res.json({
      success: true,
      message: 'Job listing updated successfully.',
      job: populated,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteJob(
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
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const job = await Job.findById(id);
    if (!job) {
      next(new AppError('Job listing not found.', 404));
      return;
    }

    const isOwner = String(job.employerId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('Access denied. You can only delete your own job listings.', 403));
      return;
    }

    await Promise.all([
      Application.deleteMany({ jobId: job._id }),
      SavedJob.deleteMany({ jobId: job._id }),
      Job.deleteOne({ _id: job._id }),
    ]);

    res.json({
      success: true,
      message: 'Job listing deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function reportJob(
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
    if (!req.user) {
      next(new AppError('Please sign in to report a listing.', 401));
      return;
    }

    const reason = asCleanString(req.body.reason, 500);
    if (!reason || reason.length < 5) {
      next(new AppError('Please enter a brief reason (min 5 characters).', 400));
      return;
    }

    const job = await Job.findById(id);
    if (!job) {
      next(new AppError('Job listing not found.', 404));
      return;
    }

    const alreadyReported = job.reports.some(
      (r) => String(r.userId) === String(req.user?._id)
    );
    if (alreadyReported) {
      next(new AppError('You have already reported this job listing.', 409));
      return;
    }

    job.reports.push({
      userId: req.user._id,
      reason,
      createdAt: new Date(),
    });
    await job.save();

    res.status(201).json({
      success: true,
      message: 'Report submitted for administrator review.',
    });
  } catch (err) {
    next(err);
  }
}
