import type { Request, Response, NextFunction } from 'express';
import { User, type IUser, type UserRole } from '../models/User.ts';
import { verifyToken } from '../utils/jwt.ts';
import { AppError } from './errorMiddleware.ts';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const parts = cookieHeader.split(';');
    for (const part of parts) {
      const [key, ...rest] = part.trim().split('=');
      if (key === 'cc_session') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return null;
}

export async function protect(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      next(new AppError('Authentication required. Please log in.', 401));
      return;
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId);
    if (!user) {
      next(new AppError('Account no longer exists.', 401));
      return;
    }

    req.user = user;
    next();
  } catch {
    next(new AppError('Invalid or expired session. Please log in again.', 401));
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. This action requires one of the following roles: ${allowedRoles.join(', ')}.`,
          403
        )
      );
      return;
    }
    next();
  };
}

export function requireApprovedEmployer(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(new AppError('Authentication required.', 401));
    return;
  }
  if (req.user.role === 'admin') {
    next();
    return;
  }
  if (req.user.role !== 'employer') {
    next(new AppError('Employer privileges required.', 403));
    return;
  }
  if (!req.user.isApproved || req.user.approvalStatus !== 'approved') {
    next(
      new AppError(
        'Your employer account is pending admin approval before you can publish jobs.',
        403
      )
    );
    return;
  }
  next();
}
