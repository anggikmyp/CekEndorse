import "server-only";
import { AppError } from "@/lib/api/response";
import { parsePublicEnv, parseServerEnv, requireServerEnvVar } from "@/lib/env";

export interface AiCompletionRequest {
  systemPrompt: string;
  userPrompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  jsonMode?: boolean;
  requestId?: string;
}

export interface AiTokenUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AiCompletionResponse {
  content: string;
  provider: string;
  model: string;
  latencyMs: number;
  usage?: AiTokenUsage;
}

/**
 * Provider-agnostic AI interface so domain services stay decoupled from
 * OpenRouter or any specific model vendor (Phase B3.1 & Architecture 7.1).
 */
export interface AiProvider {
  readonly providerName: string;
  readonly modelName: string;
  complete(request: AiCompletionRequest): Promise<AiCompletionResponse>;
}

export interface OpenRouterAdapterConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
  appUrl?: string;
  defaultTimeoutMs?: number;
  maxRetries?: number;
  maxInputChars?: number;
  maxOutputTokensCap?: number;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
}

const DEFAULT_OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RETRIES = 1;
const DEFAULT_MAX_INPUT_CHARS = 12_000;
const DEFAULT_MAX_OUTPUT_TOKENS_CAP = 1_500;
const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAbortOrNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "TimeoutError" ||
    error.name === "AbortError" ||
    error.name === "TypeError"
  );
}

interface OpenRouterChatResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

function extractTextContent(payload: OpenRouterChatResponse): string {
  const raw = payload.choices?.[0]?.message?.content;
  if (typeof raw === "string") {
    return raw.trim();
  }
  if (Array.isArray(raw)) {
    return raw
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .join("")
      .trim();
  }
  return "";
}

export class OpenRouterAiProvider implements AiProvider {
  public readonly providerName = "openrouter";
  public readonly modelName: string;

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly appUrl: string;
  private readonly defaultTimeoutMs: number;
  private readonly maxRetries: number;
  private readonly maxInputChars: number;
  private readonly maxOutputTokensCap: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleepImpl: (ms: number) => Promise<void>;

  constructor(config: OpenRouterAdapterConfig) {
    this.apiKey = config.apiKey;
    this.modelName = config.model;
    this.baseUrl = (config.baseUrl ?? DEFAULT_OPENROUTER_BASE_URL).replace(
      /\/+$/,
      "",
    );
    this.appUrl = config.appUrl ?? "http://localhost:3001";
    this.defaultTimeoutMs = config.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = Math.max(0, Math.min(2, config.maxRetries ?? DEFAULT_MAX_RETRIES));
    this.maxInputChars = config.maxInputChars ?? DEFAULT_MAX_INPUT_CHARS;
    this.maxOutputTokensCap =
      config.maxOutputTokensCap ?? DEFAULT_MAX_OUTPUT_TOKENS_CAP;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.sleepImpl = config.sleepImpl ?? defaultSleep;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResponse> {
    const totalInputChars =
      request.systemPrompt.length + request.userPrompt.length;
    if (totalInputChars > this.maxInputChars) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Panjang input melebihi batas maksimum pemrosesan AI.",
        status: 400,
      });
    }

    const maxTokens = Math.min(
      Math.max(128, request.maxOutputTokens ?? 1_000),
      this.maxOutputTokensCap,
    );
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;

    let attempt = 0;
    let lastError: AppError | null = null;
    let useJsonMode =
      Boolean(request.jsonMode) && this.modelName !== "openrouter/free";
    let jsonModeFallbackUsed = false;

    while (attempt <= this.maxRetries) {
      const startedAt = Date.now();
      try {
        const body: Record<string, unknown> = {
          model: this.modelName,
          temperature: request.temperature ?? 0,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: request.systemPrompt },
            { role: "user", content: request.userPrompt },
          ],
        };

        if (useJsonMode) {
          body.response_format = { type: "json_object" };
        }

        const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": this.appUrl,
            "X-Title": "CekEndorse",
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
        });

        const latencyMs = Date.now() - startedAt;

        if (!response.ok) {
          if (response.status === 400 && useJsonMode && !jsonModeFallbackUsed) {
            useJsonMode = false;
            jsonModeFallbackUsed = true;
            continue;
          }

          const isRetryable = RETRYABLE_STATUS_CODES.has(response.status);
          const mappedError =
            response.status === 429
              ? new AppError({
                  code: "RATE_LIMITED",
                  message:
                    "Kuota layanan AI sedang sibuk. Silakan coba lagi sebentar lagi.",
                  status: 429,
                })
              : new AppError({
                  code: "SERVICE_UNAVAILABLE",
                  message:
                    "Layanan analisis AI sementara tidak tersedia. Silakan coba lagi.",
                  status: 503,
                  details: { upstreamStatus: response.status },
                });

          if (isRetryable && attempt < this.maxRetries) {
            lastError = mappedError;
            attempt += 1;
            await this.sleepImpl(300 * attempt);
            continue;
          }

          throw mappedError;
        }

        const data = (await response.json()) as OpenRouterChatResponse;
        const content = extractTextContent(data);
        if (!content) {
          throw new AppError({
            code: "SERVICE_UNAVAILABLE",
            message: "Model AI mengembalikan respons kosong.",
            status: 503,
          });
        }

        return {
          content,
          provider: this.providerName,
          model: data.model ?? this.modelName,
          latencyMs,
          usage: data.usage
            ? {
                promptTokens: data.usage.prompt_tokens,
                completionTokens: data.usage.completion_tokens,
                totalTokens: data.usage.total_tokens,
              }
            : undefined,
        };
      } catch (error) {
        if (error instanceof AppError) {
          throw error;
        }

        const mapped = new AppError({
          code: "SERVICE_UNAVAILABLE",
          message:
            "Waktu tunggu layanan AI habis atau koneksi gagal. Silakan coba lagi.",
          status: 503,
        });

        if (isAbortOrNetworkError(error) && attempt < this.maxRetries) {
          lastError = mapped;
          attempt += 1;
          await this.sleepImpl(300 * attempt);
          continue;
        }

        throw mapped;
      }
    }

    throw (
      lastError ??
      new AppError({
        code: "SERVICE_UNAVAILABLE",
        message: "Layanan analisis AI gagal memproses permintaan.",
        status: 503,
      })
    );
  }
}

export function createConfiguredAiProvider(): AiProvider {
  const serverEnv = parseServerEnv();
  const publicEnv = parsePublicEnv();

  let apiKey: string;
  try {
    apiKey = requireServerEnvVar("OPENROUTER_API_KEY");
  } catch {
    throw new AppError({
      code: "SERVICE_UNAVAILABLE",
      message: "Konfigurasi penyedia AI (OPENROUTER_API_KEY) belum diatur di server.",
      status: 503,
    });
  }

  return new OpenRouterAiProvider({
    apiKey,
    model: serverEnv.OPENROUTER_MODEL,
    appUrl: publicEnv.NEXT_PUBLIC_APP_URL,
  });
}
