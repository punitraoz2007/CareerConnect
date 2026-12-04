import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes.ts';
import userRoutes from './routes/userRoutes.ts';
import companyRoutes from './routes/companyRoutes.ts';
import jobRoutes from './routes/jobRoutes.ts';
import applicationRoutes from './routes/applicationRoutes.ts';
import savedJobRoutes from './routes/savedJobRoutes.ts';
import adminRoutes from './routes/adminRoutes.ts';
import contactRoutes from './routes/contactRoutes.ts';
import { sanitizeInputs } from './middleware/validateMiddleware.ts';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.ts';
import { Job } from './models/Job.ts';
import { Company } from './models/Company.ts';
import { User } from './models/User.ts';

export function createBackendApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);
  if (process.env.APP_URL) {
    allowedOrigins.add(process.env.APP_URL.replace(/\/$/, ''));
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.has(normalized) || normalized.endsWith('.run.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS policy'));
      },
      credentials: true,
    })
  );

  app.use(morgan('dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(sanitizeInputs);

  // CSRF defense for cookie-authenticated mutations
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    const hasBearer = req.headers.authorization?.startsWith('Bearer ');
    const hasSessionCookie = req.headers.cookie?.includes('cc_session=');

    if (isMutation && hasSessionCookie && !hasBearer) {
      const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
      const origin = req.headers.origin;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      let originMatchesHost = false;
      if (origin && host) {
        try {
          originMatchesHost = new URL(origin).host === String(host).split(',')[0].trim();
        } catch {
          originMatchesHost = false;
        }
      }
      if (!hasCustomHeader && !originMatchesHost) {
        res.status(403).json({
          success: false,
          message: 'Cross-site request validation failed.',
        });
        return;
      }
    }
    next();
  });

  // Health & public overview stats
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ success: true, status: 'ok', service: 'CareerConnect API' });
  });

  app.get('/api/stats/public', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [activeJobs, totalCompanies, totalSeekers] = await Promise.all([
        Job.countDocuments({ status: 'active' }),
        Company.countDocuments(),
        User.countDocuments({ role: 'jobseeker' }),
      ]);
      res.json({
        success: true,
        stats: {
          activeJobs,
          totalCompanies,
          totalSeekers,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Domain API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/companies', companyRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/saved-jobs', savedJobRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/contact', contactRoutes);

  // 404 handler scoped to /api routes
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
