import { z } from 'zod';

/** Accepts true/false, 1/0, yes/no, on/off (any case). Anything else fails startup with a clear message. */
const booleanFlag = (defaultValue: boolean) =>
  z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((value, ctx) => {
      if (value === undefined || value === '') return defaultValue;
      if (['true', '1', 'yes', 'on'].includes(value)) return true;
      if (['false', '0', 'no', 'off'].includes(value)) return false;
      ctx.addIssue({
        code: 'custom',
        message: 'must be true or false',
      });
      return z.NEVER;
    });

/**
 * Zod schema for environment variable validation.
 * Fails fast at startup with clear error messages if any required vars are missing.
 */
const envSchema = z
  .object({
  // Defaults to 'production' so a forgotten NODE_ENV on the server fails safe (secure cookies, no stack
  // traces, no dev-only links). Local development sets NODE_ENV=development in backend/.env.
  NODE_ENV: z.enum(['development', 'production', 'test']).default('production'),
  PORT: z.coerce.number().int().positive().default(5000),

  // MongoDB
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // CORS (comma-separated allowed origins for web & Capacitor mobile apps)
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,https://localhost,http://localhost,capacitor://localhost'),

  // Frontend
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().min(1, 'CLOUDINARY_CLOUD_NAME is required'),
  CLOUDINARY_API_KEY: z.string().min(1, 'CLOUDINARY_API_KEY is required'),
  CLOUDINARY_API_SECRET: z.string().min(1, 'CLOUDINARY_API_SECRET is required'),

  // Email (EmailJS REST API — https://www.emailjs.com/docs/rest-api/send/)
  // Optional in dev/test (emails are logged instead of sent); required in production.
  EMAILJS_SERVICE_ID: z.string().optional(),
  EMAILJS_TEMPLATE_ID: z.string().optional(),
  EMAILJS_PUBLIC_KEY: z.string().optional(),
  EMAILJS_PRIVATE_KEY: z.string().optional(),
  EMAIL_FROM_NAME: z.string().default('GYAN-26'),

  // Error monitoring: off unless a DSN is set (also needs `npm install @sentry/node`)
  SENTRY_DSN: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined))
    .pipe(z.string().url('SENTRY_DSN must be a valid URL').optional()),

  // Feature flags (default off). Data is never deleted when a flag is off.
  FEATURE_DONATIONS: booleanFlag(false),
  FEATURE_TEAMS: booleanFlag(false),

  // Seed
  SEED_ADMIN_EMAIL: z.string().email().optional(),
  SEED_ADMIN_PASSWORD: z.string().optional(),
  })
  .superRefine((cfg, ctx) => {
    // Access and refresh tokens must be signed with different secrets
    if (cfg.JWT_ACCESS_SECRET === cfg.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must be different from JWT_ACCESS_SECRET',
      });
    }
    if (cfg.NODE_ENV !== 'production') return;
    // "*" together with credentials would let any website call the API as a logged-in user
    if (cfg.CORS_ORIGIN.split(',').some((o) => o.trim() === '*')) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGIN'],
        message: 'CORS_ORIGIN must list explicit origins in production ("*" is not allowed)',
      });
    }
    for (const key of [
      'EMAILJS_SERVICE_ID',
      'EMAILJS_TEMPLATE_ID',
      'EMAILJS_PUBLIC_KEY',
      'EMAILJS_PRIVATE_KEY',
    ] as const) {
      if (!cfg[key]) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} is required in production (EmailJS)`,
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Parse and validate environment variables.
 * Throws a descriptive error on failure so the app never starts misconfigured.
 */
function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  ✗ ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    console.error('❌ Environment validation failed:\n' + formatted);
    process.exit(1);
  }

  return result.data;
}

/** Validated, typed environment variables */
export const env = validateEnv();
