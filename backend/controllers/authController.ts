import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { User, type IUser } from '../models/User.ts';
import { Company } from '../models/Company.ts';
import { signToken } from '../utils/jwt.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString } from '../middleware/validateMiddleware.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';

function sanitizeUserResponse(user: IUser) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    profileImage: user.profileImage,
    headline: user.headline,
    bio: user.bio,
    location: user.location,
    skills: user.skills,
    experienceSummary: user.experienceSummary,
    resumeUrl: user.resumeUrl,
    resumeName: user.resumeName,
    isApproved: user.isApproved,
    approvalStatus: user.approvalStatus,
    createdAt: user.createdAt,
  };
}

function setSessionCookie(res: Response, token: string): void {
  res.cookie('cc_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function getAdminStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    res.json({
      success: true,
      adminExists: adminCount > 0,
    });
  } catch (err) {
    next(err);
  }
}

export async function setupFirstAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      next(new AppError('An administrator account has already been claimed.', 403));
      return;
    }

    const name = asCleanString(req.body.name, 100);
    const email = asCleanString(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || password.length < 6) {
      next(new AppError('Name, valid email, and password (min 6 chars) are required.', 400));
      return;
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      next(new AppError('An account with this email already exists.', 409));
      return;
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: 'admin',
      isApproved: true,
      approvalStatus: 'approved',
      headline: 'Platform Administrator',
    });

    const token = signToken(String(admin._id), admin.role);
    setSessionCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Administrator account created and signed in.',
      token,
      user: sanitizeUserResponse(admin),
    });
  } catch (err) {
    next(err);
  }
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const name = asCleanString(req.body.name, 100);
    const email = asCleanString(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const requestedRole = req.body.role;
    const phone = asCleanString(req.body.phone, 40);
    const location = asCleanString(req.body.location, 120);

    if (!name || !email || password.length < 6) {
      next(new AppError('Please provide name, valid email, and password (min 6 characters).', 400));
      return;
    }

    if (requestedRole !== 'employer' && requestedRole !== 'jobseeker') {
      next(new AppError('Registration role must be either employer or jobseeker.', 400));
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      next(new AppError('An account with this email already exists.', 409));
      return;
    }

    const isEmployer = requestedRole === 'employer';
    const user = await User.create({
      name,
      email,
      password,
      role: requestedRole,
      phone,
      location,
      isApproved: !isEmployer,
      approvalStatus: isEmployer ? 'pending' : 'approved',
    });

    let company = null;
    if (isEmployer && req.body.companyName) {
      company = await Company.create({
        employerId: user._id,
        companyName: asCleanString(req.body.companyName, 120),
        industry: asCleanString(req.body.industry, 80) || 'Technology',
        location: location || asCleanString(req.body.companyLocation, 120) || 'Remote',
        description:
          asCleanString(req.body.companyDescription, 1000) ||
          `${asCleanString(req.body.companyName, 120)} hiring portal on CareerConnect.`,
        website: asCleanString(req.body.website, 200),
      });
    }

    const token = signToken(String(user._id), user.role);
    setSessionCookie(res, token);

    res.status(201).json({
      success: true,
      message: isEmployer
        ? 'Employer account registered. Pending admin approval before publishing jobs.'
        : 'Account registered successfully.',
      token,
      user: sanitizeUserResponse(user),
      company,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = asCleanString(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      next(new AppError('Please provide both email and password.', 400));
      return;
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      next(new AppError('Invalid email or password.', 401));
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      next(new AppError('Invalid email or password.', 401));
      return;
    }

    const company = user.role === 'employer' ? await Company.findOne({ employerId: user._id }) : null;
    const token = signToken(String(user._id), user.role);
    setSessionCookie(res, token);

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: sanitizeUserResponse(user),
      company,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('cc_session', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
  });
  res.json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Not authenticated.', 401));
      return;
    }
    const company =
      req.user.role === 'employer' ? await Company.findOne({ employerId: req.user._id }) : null;
    const token = signToken(String(req.user._id), req.user.role);

    res.json({
      success: true,
      token,
      user: sanitizeUserResponse(req.user),
      company,
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = asCleanString(req.body.email, 120).toLowerCase();
    if (!email) {
      next(new AppError('Please provide your registered email address.', 400));
      return;
    }

    const user = await User.findOne({ email });
    if (user) {
      const rawCode = crypto.randomBytes(3).toString('hex').toUpperCase();
      user.resetTokenHash = crypto.createHash('sha256').update(rawCode).digest('hex');
      user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save({ validateBeforeSave: false });
      console.info(`[Password Reset] Reset code generated for ${email}: ${rawCode}`);
    }

    res.json({
      success: true,
      message:
        'If an account exists for that email, a 6-character reset code has been generated and logged for verification (valid for 15 minutes).',
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const email = asCleanString(req.body.email, 120).toLowerCase();
    const code = asCleanString(req.body.code, 20).toUpperCase();
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!email || !code || newPassword.length < 6) {
      next(
        new AppError('Email, reset code, and a new password (min 6 characters) are required.', 400)
      );
      return;
    }

    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const user = await User.findOne({
      email,
      resetTokenHash: codeHash,
      resetTokenExpires: { $gt: new Date() },
    }).select('+resetTokenHash +resetTokenExpires +password');

    if (!user) {
      next(new AppError('Invalid or expired reset code.', 400));
      return;
    }

    user.password = newPassword;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully. You may now sign in.',
    });
  } catch (err) {
    next(err);
  }
}
