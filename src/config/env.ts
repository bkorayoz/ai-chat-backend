import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

// Ensure .env is loaded before validating process.env
loadDotenv({ quiet: true });

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET is required'),
  MOCK_APP_CHECK_TOKEN: z.string().min(1, 'MOCK_APP_CHECK_TOKEN is required'),

  // Feature flag env overrides (optional — these override defaults)
  STREAMING_ENABLED: z.string().optional(),
  PAGINATION_LIMIT: z.string().optional(),
  AI_TOOLS_ENABLED: z.string().optional(),
  CHAT_HISTORY_ENABLED: z.string().optional(),
  RATE_LIMIT_PER_MINUTE: z.string().optional(),
  HISTORY_FALLBACK_LIMIT: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

function loadEnv(): EnvConfig {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Invalid environment variables:');
    console.error(result.error.flatten().fieldErrors);
    process.exit(1);
  }

  return result.data;
}

export const env = loadEnv();
