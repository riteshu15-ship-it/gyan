import express, { type Express, type Request, type Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { getAllowedOrigins, isOriginAllowed } from './config/cors.js';
import { sanitize } from './middleware/sanitize.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRouter from './routes/index.js';
import { AppError } from './utils/AppError.js';

export function createApp(): Express {
  const app = express();

  // Render/Vercel/Netlify sit behind a reverse proxy: needed for correct client IPs
  // (rate limiting) and for Secure cookies.
  app.set('trust proxy', 1);

  // 1. Security headers
  app.use(helmet());

  // 2. CORS configuration (supports Web, Capacitor Android/iOS, and local development)
  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin, allowedOrigins)) {
          callback(null, true);
        } else {
          callback(AppError.forbidden(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  // 3. Body parsers
  // File uploads (avatars, CSV imports) go through multer with their own limits, so JSON bodies
  // never need to be large. A small cap stops cheap memory-exhaustion requests.
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 4. Cookie parser for refresh token
  app.use(cookieParser());

  // 5. NoSQL injection sanitizer
  app.use(sanitize);

  // 6. Rate limiting for general API endpoints, and never let browsers or proxies cache API data
  app.use('/api', (_req: Request, res: Response, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', generalLimiter);

  // 7. Health check (direct root and under api)
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'gyan-26-backend',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // 8. Mount versioned API routes
  app.use('/api', apiRouter);

  // 9. 404 handler for undefined routes
  app.use((req: Request, _res: Response, next) => {
    next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
  });

  // 10. Global error handler
  app.use(errorHandler);

  return app;
}

export const app = createApp();
