import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import { env } from './config/env';
import { createApiRateLimiter, createAuthRateLimiter } from './middleware/rateLimit';
import { createAuditRouter } from './routes/audit.routes';
import { createAuthRouter } from './routes/auth.routes';
import { createDocumentRouter } from './routes/document.routes';
import { defaultStorageService, StorageService } from './services/storage.service';

export interface AppOptions {
  authRateLimitMax?: number;
  apiRateLimitMax?: number;
  storageService?: StorageService;
}

export function createApp(options: AppOptions = {}) {
  const app = express();

  // Trust proxy for Render / reverse-proxy rate limiting & secure cookies
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.FRONTEND_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests without Origin header (e.g., curl, health checks, Supertest)
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS policy: Origin not allowed'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api', createApiRateLimiter(options.apiRateLimitMax ?? 300));

  app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      service: 'TrustVault API',
      status: 'ok',
      health: '/api/health',
    });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'trustvault-api',
      timestamp: new Date().toISOString(),
    });
  });

  const authRateLimiter = createAuthRateLimiter(options.authRateLimitMax ?? 15);
  app.use('/api/auth', createAuthRouter(authRateLimiter));
  app.use('/api/documents', createDocumentRouter(options.storageService ?? defaultStorageService));
  app.use('/api/audit', createAuditRouter());

  // 404 handler for unknown API routes
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Global error handler (never leaks internal stack traces in production)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'File exceeds maximum allowed size of 10MB' });
        return;
      }
      res.status(400).json({ error: `Upload error: ${err.message}` });
      return;
    }

    if (err.message.startsWith('CORS policy')) {
      res.status(403).json({ error: 'Origin not allowed' });
      return;
    }

    if (env.NODE_ENV !== 'test') {
      console.error('Unhandled error:', err.message);
    }

    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
