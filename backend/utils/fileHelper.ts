import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');
export const RESUME_UPLOAD_DIR = path.resolve(UPLOADS_ROOT, 'resumes');

export function ensureUploadDir(): void {
  if (!fs.existsSync(RESUME_UPLOAD_DIR)) {
    fs.mkdirSync(RESUME_UPLOAD_DIR, { recursive: true });
  }
}

/**
 * Resolves a stored filename safely within RESUME_UPLOAD_DIR, blocking path traversal.
 */
export function resolveSafeResumePath(storedPath: string): string | null {
  if (!storedPath) return null;
  const filename = path.basename(storedPath);
  if (!filename || filename === '.' || filename === '..') return null;
  const resolved = path.resolve(RESUME_UPLOAD_DIR, filename);
  if (!resolved.startsWith(RESUME_UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

/**
 * Verifies PDF magic header (%PDF-) from the uploaded file on disk.
 */
export function hasPdfMagicBytes(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(5);
    const bytesRead = fs.readSync(fd, buffer, 0, 5, 0);
    fs.closeSync(fd);
    return bytesRead === 5 && buffer.toString('ascii') === '%PDF-';
  } catch {
    return false;
  }
}

/**
 * Deletes an uploaded resume file safely from disk if it exists.
 */
export function deleteResumeFile(storedPath?: string | null): boolean {
  if (!storedPath) return false;
  const safePath = resolveSafeResumePath(storedPath);
  if (!safePath) return false;
  try {
    if (fs.existsSync(safePath)) {
      fs.unlinkSync(safePath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Generates a unique safe PDF filename using crypto.
 */
export function generateSafePdfFilename(originalName: string): string {
  const base = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  return `${base || 'resume'}-${uniqueSuffix}.pdf`;
}

/**
 * Writes a valid minimal sample PDF to disk for seeded resumes so download works cleanly.
 */
export function writeSampleResumePdf(filename: string, candidateName: string, title: string): string {
  ensureUploadDir();
  const safePath = resolveSafeResumePath(filename);
  if (!safePath) {
    throw new Error('Invalid sample resume filename');
  }
  if (!fs.existsSync(safePath)) {
    const sanitizedName = candidateName.replace(/[()\\]/g, '');
    const sanitizedTitle = title.replace(/[()\\]/g, '');
    const contentStream = `BT /F1 16 Tf 50 750 Td (${sanitizedName}) Tj 0 -24 Td /F1 12 Tf (${sanitizedTitle}) Tj 0 -24 Td (CareerConnect Verified Candidate Resume) Tj ET`;
    const pdfContent = [
      '%PDF-1.4',
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
      `4 0 obj << /Length ${contentStream.length} >> stream\n${contentStream}\nendstream endobj`,
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
      'xref',
      '0 6',
      '0000000000 65535 f ',
      '0000000009 00000 n ',
      '0000000058 00000 n ',
      '0000000115 00000 n ',
      '0000000241 00000 n ',
      `0000000${(300 + contentStream.length).toString().padStart(3, '0')} 00000 n `,
      'trailer << /Size 6 /Root 1 0 R >>',
      'startxref',
      '420',
      '%%EOF',
    ].join('\n');
    fs.writeFileSync(safePath, pdfContent, 'utf8');
  }
  return `/uploads/resumes/${path.basename(safePath)}`;
}
