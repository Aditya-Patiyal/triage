import dotenv from 'dotenv';
import { z } from 'zod';

// Load .env into process.env. Values already set in the environment win,
// which lets tests and the in-memory dev script inject their own values.
dotenv.config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5050),
  // Tests connect to an in-memory MongoDB themselves, so the URI is optional there.
  MONGODB_URI: isTest ? z.string().optional() : z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  // Comma-separated list, e.g. "http://localhost:5173,https://triage.vercel.app"
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Fail fast at startup with a readable message instead of failing later at runtime.
  const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  console.error(`Invalid environment configuration:\n${problems.join('\n')}`);
  console.error('Copy server/.env.example to server/.env and fill in the values.');
  process.exit(1);
}

const env = parsed.data;

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  mongoUri: env.MONGODB_URI,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN,
  clientOrigins: env.CLIENT_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  // bcrypt cost factor: lower in tests so the suite stays fast.
  bcryptRounds: env.NODE_ENV === 'test' ? 4 : 12,
});
