import crypto from 'crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { UserRole } from '../models/User.ts';

// Ephemeral fallback secret per process if JWT_SECRET is not set in environment
const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : FALLBACK_SECRET;
}

export interface JwtPayload {
  userId: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export function signToken(userId: string, role: UserRole): string {
  const options: SignOptions = { expiresIn: '7d' };
  return jwt.sign({ userId, role }, getJwtSecret(), options);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, getJwtSecret()) as JwtPayload;
}
