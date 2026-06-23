import 'dotenv/config';
import { z } from 'zod';

const booleanString = z.enum(['true', 'false']).default('false').transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: booleanString,
  DB_POOL_MAX: z.coerce.number().int().positive().default(20),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  API_KEY: z.string().min(16),
  ADMIN_API_KEY: z.string().min(16),
  CORS_ORIGINS: z.string().default('http://localhost:3001'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().positive().default(120),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  AI_ENRICHMENT_ENABLED: booleanString.default('true'),
  CAMPUSCONNECT_API_URL: z.string().url().optional().or(z.literal('')),
  CAMPUSCONNECT_API_KEY: z.string().optional(),
  AUTO_PUBLISH: booleanString,
  COLLECTOR_MODULES: z.string().default(''),
  AICTE_SOURCE_URL: z.string().url().optional().or(z.literal('')),
  UNSTOP_SOURCE_URL: z.string().url().optional().or(z.literal('')),
  SCHOLARSHIP_SOURCE_URL: z.string().url().optional().or(z.literal('')),
  HACKATHON_SOURCE_URL: z.string().url().optional().or(z.literal('')),
  CAREER_PAGE_SOURCES: z.string().default('[]'),
  STARTUP_CAREER_PAGE_SOURCES: z.string().default('[]'),
  COLLECT_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(5),
  PUBLISH_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(10),
  COLLECTION_TIMEOUT_MS: z.coerce.number().positive().default(30_000),
  FUZZY_DUPLICATE_THRESHOLD: z.coerce.number().min(0).max(1).default(0.86)
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const env = parsed.data;
export const corsOrigins = env.CORS_ORIGINS.split(',').map((v) => v.trim()).filter(Boolean);

export function parseJsonEnv<T>(value: string, fallback: T): T {
  try { return JSON.parse(value) as T; } catch { return fallback; }
}
