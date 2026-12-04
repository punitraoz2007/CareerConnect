import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`API endpoint not found: ${req.method} ${req.originalUrl}`, 404));
}

interface ExtendedError extends Error {
  statusCode?: number;
  code?: number | string;
  keyValue?: Record<string, unknown>;
  errors?: Record<string, { message: string }>;
}

export function errorHandler(
  err: ExtendedError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Resume file size exceeds the 5MB maximum limit.';
    } else {
      message = `File upload error: ${err.message}`;
    }
  } else if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join('. ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier format.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'record';
    message = `A duplicate ${duplicateField} already exists.`;
  }

  if (statusCode >= 500) {
    console.error('[CareerConnect Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}
