import type { Request, Response, NextFunction } from 'express';
import { Company } from '../models/Company.ts';
import { Job } from '../models/Job.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString, isValidObjectId } from '../middleware/validateMiddleware.ts';

export async function createCompany(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const existing = await Company.findOne({ employerId: req.user._id });
    if (existing && req.user.role !== 'admin') {
      next(new AppError('You already have a company profile. Update it instead.', 409));
      return;
    }

    const companyName = asCleanString(req.body.companyName, 120);
    const description = asCleanString(req.body.description, 3000);
    const location = asCleanString(req.body.location, 120);
    const industry = asCleanString(req.body.industry, 80);

    if (!companyName || !description || !location || !industry) {
      next(new AppError('Company name, description, location, and industry are required.', 400));
      return;
    }

    const company = await Company.create({
      employerId: req.user._id,
      companyName,
      description,
      location,
      industry,
      website: asCleanString(req.body.website, 200),
      companySize: asCleanString(req.body.companySize, 60) || '51-200 employees',
      logo: asCleanString(req.body.logo, 120),
      foundedYear: req.body.foundedYear ? Number(req.body.foundedYear) : null,
    });

    res.status(201).json({
      success: true,
      message: 'Company profile created successfully.',
      company,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCompanies(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const search = asCleanString(req.query.search, 100);
    const industry = asCleanString(req.query.industry, 80);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const filter: Record<string, unknown> = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ companyName: regex }, { industry: regex }, { location: regex }];
    }
    if (industry && industry !== 'All') {
      filter.industry = industry;
    }

    const [companies, total, industries] = await Promise.all([
      Company.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Company.countDocuments(filter),
      Company.distinct('industry'),
    ]);

    const companyIds = companies.map((c) => c._id);
    const jobCounts = await Job.aggregate([
      { $match: { companyId: { $in: companyIds }, status: 'active' } },
      { $group: { _id: '$companyId', openRoles: { $sum: 1 } } },
    ]);

    const countMap = new Map<string, number>(
      jobCounts.map((item: { _id: unknown; openRoles: number }) => [String(item._id), item.openRoles])
    );

    const enriched = companies.map((c) => ({
      ...c,
      openRoles: countMap.get(String(c._id)) || 0,
    }));

    res.json({
      success: true,
      companies: enriched,
      industries,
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

export async function getMyCompany(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    const company = await Company.findOne({ employerId: req.user._id });
    res.json({
      success: true,
      company,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCompanyById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid company ID.', 400));
      return;
    }

    const company = await Company.findById(id).lean();
    if (!company) {
      next(new AppError('Company not found.', 404));
      return;
    }

    const jobs = await Job.find({ companyId: company._id, status: 'active' })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      company,
      jobs,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCompany(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid company ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const company = await Company.findById(id);
    if (!company) {
      next(new AppError('Company not found.', 404));
      return;
    }

    const isOwner = String(company.employerId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('Access denied. You can only modify your own company profile.', 403));
      return;
    }

    if (req.body.companyName !== undefined) company.companyName = asCleanString(req.body.companyName, 120);
    if (req.body.description !== undefined) company.description = asCleanString(req.body.description, 3000);
    if (req.body.website !== undefined) company.website = asCleanString(req.body.website, 200);
    if (req.body.location !== undefined) company.location = asCleanString(req.body.location, 120);
    if (req.body.industry !== undefined) company.industry = asCleanString(req.body.industry, 80);
    if (req.body.companySize !== undefined) company.companySize = asCleanString(req.body.companySize, 60);
    if (req.body.foundedYear !== undefined) {
      company.foundedYear = req.body.foundedYear ? Number(req.body.foundedYear) : null;
    }

    await company.save();

    res.json({
      success: true,
      message: 'Company profile updated successfully.',
      company,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCompany(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id;
    if (!isValidObjectId(id)) {
      next(new AppError('Invalid company ID.', 400));
      return;
    }
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    const company = await Company.findById(id);
    if (!company) {
      next(new AppError('Company not found.', 404));
      return;
    }

    const isOwner = String(company.employerId) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      next(new AppError('Access denied.', 403));
      return;
    }

    await Job.deleteMany({ companyId: company._id });
    await Company.deleteOne({ _id: company._id });

    res.json({
      success: true,
      message: 'Company profile deleted.',
    });
  } catch (err) {
    next(err);
  }
}
