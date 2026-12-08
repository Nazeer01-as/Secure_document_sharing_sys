import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';

export function createApp() {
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
    .map((origin) => origin.trim())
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

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'trustvault-api',
      timestamp: new Date().toISOString(),
    });
  });

  // 404 handler for unknown API routes
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Global error handler (never leaks internal stack traces in production)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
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
