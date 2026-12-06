import rateLimit from 'express-rate-limit';
import type { Request } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Key requests by signed-in user when there is a valid token, otherwise by IP.
 * A whole classroom often shares one school Wi-Fi IP, so an IP-only limit would lock out every
 * student after a handful of requests. Only a token with a valid signature is trusted for the key,
 * so an attacker cannot dodge the limit by sending made-up tokens.
 */
function perUserKey(req: Request): string {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      return `user:${verifyAccessToken(header.slice(7).trim()).userId}`;
    } catch {
      /* invalid token: fall back to IP and let authenticate() reject it */
    }
  }
  return `ip:${req.ip ?? 'unknown'}`;
}

const rateLimitMessage = (message: string) => ({
  error: { code: 'RATE_LIMIT_EXCEEDED', message },
});

/**
 * Login / register limiter: 20 FAILED requests per 15-minute window per IP.
 * Successful requests are not counted, so a classroom signing in from one IP is not blocked; the
 * per-account lockout (utils/lockout.ts) is the real defence against password guessing.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('Too many attempts from this IP, please try again after 15 minutes'),
});

/**
 * Registration-code limiter: 30 requests per 15-minute window per IP.
 * Looser than authLimiter because a school can share one IP; the per-email cooldown and
 * hourly cap in otp.service.ts do the real abuse prevention.
 */
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('Too many requests from this IP, please try again later'),
});

/**
 * General API limiter: 300 requests per 15-minute window, per signed-in user (or per IP when
 * anonymous). Solo quizzes make many small requests, so they have their own limiter below.
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  keyGenerator: perUserKey,
  skip: (req) => req.path.startsWith('/solo'),
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('Too many requests, please try again later'),
});

/**
 * Strict limiter: 5 requests per 15-minute window.
 * For sensitive operations like forgot-password.
 */
export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('Too many requests, please try again after 15 minutes'),
});

/** Token refresh: generous (every page load refreshes) but not unlimited. */
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('Too many requests, please try again later'),
});

/**
 * Public lookups that need no login (certificate verification and PDF download).
 * Certificate ids are sequential, so without a limit anyone could walk through all of them.
 */
export const publicLookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('Too many lookups from this IP, please try again later'),
});

/**
 * Solo play limiter: 400 requests per 15 minutes PER STUDENT (not per IP).
 * A 20-question quiz uses ~45 requests, and a whole classroom often shares one school
 * Wi-Fi IP, so an IP-based limit would lock out everyone after a handful of students.
 */
export const soloLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  keyGenerator: perUserKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitMessage('You are going a bit too fast. Please wait a moment and try again.'),
});
