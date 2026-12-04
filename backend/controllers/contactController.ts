import type { Request, Response, NextFunction } from 'express';
import { ContactMessage } from '../models/ContactMessage.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import { asCleanString } from '../middleware/validateMiddleware.ts';

export async function submitContactMessage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const name = asCleanString(req.body.name, 100);
    const email = asCleanString(req.body.email, 120).toLowerCase();
    const subject = asCleanString(req.body.subject, 160);
    const message = asCleanString(req.body.message, 3000);

    if (!name || !email || !subject || !message) {
      next(new AppError('All contact fields (name, email, subject, message) are required.', 400));
      return;
    }

    const saved = await ContactMessage.create({
      name,
      email,
      subject,
      message,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out. Your inquiry has been logged.',
      contactMessage: saved,
    });
  } catch (err) {
    next(err);
  }
}
