import { z } from "zod";

const appEnvValues = ["development", "preview", "production", "test"] as const;
export type AppEnv = (typeof appEnvValues)[number];

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3001"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ENV: z.enum(appEnvValues).default("development"),
  CORS_ALLOWED_ORIGINS: z.string().default("http://localhost:5173,http://localhost:3000"),
  DATABASE_URL: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_MODEL: z.string().min(1).default("google/gemini-2.5-flash"),
  OPENROUTER_FALLBACK_MODELS: z.string().default(""),
  AI_PROVIDER: z.enum(["openrouter", "gemini"]).default("openrouter"),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-2.5-flash"),
  GEMINI_FALLBACK_MODELS: z.string().default(""),
  AI_MAX_TOOL_CALLS: z.coerce.number().int().min(1).max(6).default(6),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).default("noreply@cekendorse.local"),
  EMAIL_TEST_RECIPIENTS: z.string().default(""),
  CRON_SECRET: z.string().min(1).optional(),
  SENTRY_DSN: z.string().url().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatZodIssues(issues: z.ZodIssue[]): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
}

export function parsePublicEnv(
  source: Record<string, string | undefined> = process.env,
): PublicEnv {
  const result = publicEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL || undefined,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      source.NEXT_PUBLIC_SUPABASE_ANON_KEY || undefined,
  });

  if (!result.success) {
    throw new Error(
      `Invalid public environment variables: ${formatZodIssues(result.error.issues)}`,
    );
  }

  return result.data;
}

export function parseServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment variables cannot be accessed in browser.");
  }

  const result = serverEnvSchema.safeParse({
    NODE_ENV: source.NODE_ENV || undefined,
    APP_ENV: source.APP_ENV || undefined,
    CORS_ALLOWED_ORIGINS: source.CORS_ALLOWED_ORIGINS || undefined,
    DATABASE_URL: source.DATABASE_URL || undefined,
    SUPABASE_SERVICE_ROLE_KEY: source.SUPABASE_SERVICE_ROLE_KEY || undefined,
    OPENROUTER_API_KEY: source.OPENROUTER_API_KEY || undefined,
    OPENROUTER_MODEL: source.OPENROUTER_MODEL || undefined,
    OPENROUTER_FALLBACK_MODELS: source.OPENROUTER_FALLBACK_MODELS ?? "",
    AI_PROVIDER: source.AI_PROVIDER || undefined,
    GEMINI_API_KEY: source.GEMINI_API_KEY || undefined,
    GEMINI_MODEL: source.GEMINI_MODEL || undefined,
    GEMINI_FALLBACK_MODELS: source.GEMINI_FALLBACK_MODELS ?? "",
    AI_MAX_TOOL_CALLS: source.AI_MAX_TOOL_CALLS || undefined,
    RESEND_API_KEY: source.RESEND_API_KEY || undefined,
    EMAIL_FROM: source.EMAIL_FROM || undefined,
    EMAIL_TEST_RECIPIENTS: source.EMAIL_TEST_RECIPIENTS ?? "",
    CRON_SECRET: source.CRON_SECRET || undefined,
    SENTRY_DSN: source.SENTRY_DSN || undefined,
  });

  if (!result.success) {
    throw new Error(
      `Invalid server environment variables: ${formatZodIssues(result.error.issues)}`,
    );
  }

  return result.data;
}

export function requireServerEnvVar<K extends keyof ServerEnv>(
  key: K,
  source: Record<string, string | undefined> = process.env,
): NonNullable<ServerEnv[K]> {
  const env = parseServerEnv(source);
  const value = env[key];
  if (value === undefined || value === "") {
    throw new Error(`Missing required server environment variable: ${String(key)}`);
  }
  return value as NonNullable<ServerEnv[K]>;
}

function parseCsvList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function getAllowedTestRecipients(
  source: Record<string, string | undefined> = process.env,
): string[] {
  const env = parseServerEnv(source);
  return parseCsvList(env.EMAIL_TEST_RECIPIENTS).map((item) =>
    item.toLowerCase(),
  );
}

export function getOpenRouterFallbackModels(
  source: Record<string, string | undefined> = process.env,
): string[] {
  const env = parseServerEnv(source);
  return parseCsvList(env.OPENROUTER_FALLBACK_MODELS);
}

export function getGeminiFallbackModels(
  source: Record<string, string | undefined> = process.env,
): string[] {
  const env = parseServerEnv(source);
  return parseCsvList(env.GEMINI_FALLBACK_MODELS);
}

export function getAllowedCorsOrigins(
  source: Record<string, string | undefined> = process.env,
): string[] {
  const env = parseServerEnv(source);
  return env.CORS_ALLOWED_ORIGINS.split(",")
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter((item) => item.length > 0);
}
