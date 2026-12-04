import path from 'path';
import multer from 'multer';
import type { Request, Response, NextFunction } from 'express';
import {
  RESUME_UPLOAD_DIR,
  ensureUploadDir,
  generateSafePdfFilename,
  hasPdfMagicBytes,
  deleteResumeFile,
} from '../utils/fileHelper.ts';
import { AppError } from './errorMiddleware.ts';

ensureUploadDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadDir();
    cb(null, RESUME_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, generateSafePdfFilename(file.originalname));
  },
});

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';
  if (ext !== '.pdf' || !isPdfMime) {
    cb(new AppError('Only PDF files (.pdf) are allowed for resume uploads.', 400));
    return;
  }
  cb(null, true);
};

export const uploadResume = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1,
  },
});

/**
 * Post-upload middleware verifying %PDF- magic bytes on disk.
 */
export function verifyUploadedPdf(req: Request, _res: Response, next: NextFunction): void {
  if (!req.file) {
    next();
    return;
  }
  if (!hasPdfMagicBytes(req.file.path)) {
    deleteResumeFile(req.file.filename);
    next(new AppError('Uploaded file is not a valid PDF document.', 400));
    return;
  }
  next();
}
