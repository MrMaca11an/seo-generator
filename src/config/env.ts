import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(3000),
  FLOWISE_BASE_URL: z
    .string()
    .url()
    .describe(
      'Базовый URL инстанса Flowise (например https://flowise.example.com)',
    ),
  FLOWISE_CHATFLOW_ID: z
    .string()
    .min(1)
    .describe('ID экспортированного chatflow'),
  FLOWISE_API_KEY: z
    .string()
    .min(1)
    .optional()
    .describe('Bearer token при включённой авторизации на Flowise'),
  FLOWISE_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(120000)
    .default(45000),
  SSE_HEARTBEAT_MS: z.coerce.number().int().min(500).max(60000).default(10000),
});

export type EnvConfig = z.infer<typeof envSchema>;

let cached: EnvConfig | null = null;

/** Единая точка валидации ENV на старте процесса и перед первым запросом к Flowise. */
export function getValidatedEnv(): EnvConfig {
  if (!cached) {
    cached = envSchema.parse(process.env);
  }
  return cached;
}

/** Только для unit/e2e тестов: сброс кеша после изменения process.env */
export function resetEnvCacheForTests(): void {
  cached = null;
}
