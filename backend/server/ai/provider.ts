import "server-only";
import { AppError } from "@/lib/api/response";
import {
  getOpenRouterFallbackModels,
  parsePublicEnv,
  parseServerEnv,
  requireServerEnvVar,
} from "@/lib/env";

export interface AiCompletionRequest {
  systemPrompt: string;
  userPrompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  jsonMode?: boolean;
  requestId?: string;
}

export interface AiToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface AiToolCall {
  id: string;
  name: string;
  rawArguments: string;
}

export type AiConversationMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | {
      role: "assistant";
      content: string | null;
      toolCalls?: AiToolCall[];
    }
  | {
      role: "tool";
      toolCallId: string;
      toolName: string;
      content: string;
    };

export interface AiToolCompletionRequest {
  messages: AiConversationMessage[];
  tools: AiToolDefinition[];
  toolChoice?:
    | "auto"
    | "none"
    | { type: "function"; function: { name: string } };
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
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

export interface AiToolCompletionResponse {
  content: string;
  toolCalls: AiToolCall[];
  finishReason: string | null;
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
  completeWithTools?(
    request: AiToolCompletionRequest,
  ): Promise<AiToolCompletionResponse>;
}

export interface OpenRouterAdapterConfig {
  apiKey: string;
  model: string;
  fallbackModels?: string[];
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
const DEFAULT_TIMEOUT_MS = 18_000;
const DEFAULT_MAX_RETRIES = 1;
const DEFAULT_MAX_INPUT_CHARS = 24_000;
const DEFAULT_MAX_OUTPUT_TOKENS_CAP = 2_000;
const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientNetworkError(error: unknown): boolean {
  return error instanceof Error && error.name === "TypeError";
}

interface OpenRouterRawToolCall {
  id?: string;
  type?: string;
  function?: {
    name?: string;
    arguments?: string;
  };
}

interface OpenRouterChatResponse {
  model?: string;
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | Array<{ type?: string; text?: string }> | null;
      tool_calls?: OpenRouterRawToolCall[];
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

function extractToolCalls(payload: OpenRouterChatResponse): AiToolCall[] {
  const rawCalls = payload.choices?.[0]?.message?.tool_calls;
  if (!Array.isArray(rawCalls)) return [];

  const parsed: AiToolCall[] = [];
  for (let i = 0; i < rawCalls.length; i += 1) {
    const item = rawCalls[i];
    const fnName = item?.function?.name?.trim();
    if (!fnName) continue;
    parsed.push({
      id: item?.id?.trim() || `call_${i + 1}`,
      name: fnName,
      rawArguments:
        typeof item?.function?.arguments === "string"
          ? item.function.arguments
          : "{}",
    });
  }
  return parsed;
}

function serializeConversationMessage(
  msg: AiConversationMessage,
): Record<string, unknown> {
  if (msg.role === "assistant") {
    const out: Record<string, unknown> = {
      role: "assistant",
      content: msg.content ?? "",
    };
    if (msg.toolCalls && msg.toolCalls.length > 0) {
      out.tool_calls = msg.toolCalls.map((call) => ({
        id: call.id,
        type: "function",
        function: {
          name: call.name,
          arguments: call.rawArguments,
        },
      }));
    }
    return out;
  }

  if (msg.role === "tool") {
    return {
      role: "tool",
      tool_call_id: msg.toolCallId,
      name: msg.toolName,
      content: msg.content,
    };
  }

  return {
    role: msg.role,
    content: msg.content,
  };
}

function measureMessagesLength(messages: readonly AiConversationMessage[]): number {
  let total = 0;
  for (const msg of messages) {
    if (msg.content) total += msg.content.length;
    if (msg.role === "assistant" && msg.toolCalls) {
      for (const tc of msg.toolCalls) {
        total += tc.name.length + tc.rawArguments.length;
      }
    }
  }
  return total;
}

export class OpenRouterAiProvider implements AiProvider {
  public readonly providerName = "openrouter";
  public readonly modelName: string;

  private readonly apiKey: string;
  private readonly candidateModels: string[];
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
    this.candidateModels = Array.from(
      new Set(
        [config.model, ...(config.fallbackModels ?? [])]
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      ),
    );
    if (this.candidateModels.length === 0) {
      this.candidateModels.push(config.model);
    }
    this.baseUrl = (config.baseUrl ?? DEFAULT_OPENROUTER_BASE_URL).replace(
      /\/+$/,
      "",
    );
    this.appUrl = config.appUrl ?? "http://localhost:3001";
    this.defaultTimeoutMs = config.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = Math.max(
      0,
      Math.min(2, config.maxRetries ?? DEFAULT_MAX_RETRIES),
    );
    this.maxInputChars = config.maxInputChars ?? DEFAULT_MAX_INPUT_CHARS;
    this.maxOutputTokensCap =
      config.maxOutputTokensCap ?? DEFAULT_MAX_OUTPUT_TOKENS_CAP;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.sleepImpl = config.sleepImpl ?? defaultSleep;
  }

  private mapHttpError(status: number, contextMessage: string): AppError {
    if (status === 429) {
      return new AppError({
        code: "RATE_LIMITED",
        message:
          "Kuota layanan AI sedang sibuk. Silakan coba lagi sebentar lagi.",
        status: 429,
      });
    }
    return new AppError({
      code: "SERVICE_UNAVAILABLE",
      message: contextMessage,
      status: 503,
      details: { upstreamStatus: status },
    });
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

    let lastError: AppError | null = null;

    for (const candidateModel of this.candidateModels) {
      let attempt = 0;
      let useJsonMode =
        Boolean(request.jsonMode) && candidateModel !== "openrouter/free";
      let jsonModeFallbackUsed = false;

      while (attempt <= this.maxRetries) {
        const startedAt = Date.now();
        try {
          const body: Record<string, unknown> = {
            model: candidateModel,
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

          const response = await this.fetchImpl(
            `${this.baseUrl}/chat/completions`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${this.apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": this.appUrl,
                "X-Title": "CekEndorse",
              },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(timeoutMs),
            },
          );

          const latencyMs = Date.now() - startedAt;

          if (!response.ok) {
            if (response.status === 400 && useJsonMode && !jsonModeFallbackUsed) {
              useJsonMode = false;
              jsonModeFallbackUsed = true;
              continue;
            }

            const mappedError = this.mapHttpError(
              response.status,
              "Layanan analisis AI sementara tidak tersedia. Silakan coba lagi.",
            );
            if (response.status === 401 || response.status === 403) {
              throw mappedError;
            }

            lastError = mappedError;
            const isRetryable = RETRYABLE_STATUS_CODES.has(response.status);
            if (isRetryable && attempt < this.maxRetries) {
              attempt += 1;
              await this.sleepImpl(300 * attempt);
              continue;
            }

            // Break to try next fallback model if configured
            break;
          }

          const data = (await response.json()) as OpenRouterChatResponse;
          const content = extractTextContent(data);
          if (!content) {
            const emptyErr = new AppError({
              code: "SERVICE_UNAVAILABLE",
              message: "Model AI mengembalikan respons kosong.",
              status: 503,
            });
            lastError = emptyErr;
            if (attempt < this.maxRetries) {
              attempt += 1;
              await this.sleepImpl(300 * attempt);
              continue;
            }
            break;
          }

          return {
            content,
            provider: this.providerName,
            model: data.model ?? candidateModel,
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
          lastError = mapped;

          if (isTransientNetworkError(error) && attempt < this.maxRetries) {
            attempt += 1;
            await this.sleepImpl(300 * attempt);
            continue;
          }

          break;
        }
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

  /**
   * Executes a multi-turn OpenRouter/Gemini function-calling request (Phase B6.1).
   * Supports automatic fallback across configured candidate models if a model
   * is rate-limited or does not support tool calling (HTTP 400/404).
   */
  async completeWithTools(
    request: AiToolCompletionRequest,
  ): Promise<AiToolCompletionResponse> {
    const totalInputChars = measureMessagesLength(request.messages);
    if (totalInputChars > this.maxInputChars) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Panjang percakapan agen melebihi batas maksimum pemrosesan AI.",
        status: 400,
      });
    }

    const maxTokens = Math.min(
      Math.max(128, request.maxOutputTokens ?? 1_200),
      this.maxOutputTokensCap,
    );
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;

    let lastError: AppError | null = null;

    for (const candidateModel of this.candidateModels) {
      let attempt = 0;

      while (attempt <= this.maxRetries) {
        const startedAt = Date.now();
        try {
          const body: Record<string, unknown> = {
            model: candidateModel,
            temperature: request.temperature ?? 0,
            max_tokens: maxTokens,
            messages: request.messages.map(serializeConversationMessage),
          };

          if (request.tools.length > 0) {
            body.tools = request.tools.map((tool) => ({
              type: "function",
              function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters,
              },
            }));
            body.tool_choice = request.toolChoice ?? "auto";
          }

          const response = await this.fetchImpl(
            `${this.baseUrl}/chat/completions`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${this.apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": this.appUrl,
                "X-Title": "CekEndorse",
              },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(timeoutMs),
            },
          );

          const latencyMs = Date.now() - startedAt;

          if (!response.ok) {
            const mappedError = this.mapHttpError(
              response.status,
              "Layanan agen AI sementara tidak tersedia. Silakan coba lagi.",
            );
            if (response.status === 401 || response.status === 403) {
              throw mappedError;
            }

            lastError = mappedError;

            // Model may not support tool calling (400/404): immediately move to next model
            if (response.status === 400 || response.status === 404) {
              break;
            }

            const isRetryable = RETRYABLE_STATUS_CODES.has(response.status);
            if (isRetryable && attempt < this.maxRetries) {
              attempt += 1;
              await this.sleepImpl(300 * attempt);
              continue;
            }

            break;
          }

          const data = (await response.json()) as OpenRouterChatResponse;
          const content = extractTextContent(data);
          const toolCalls = extractToolCalls(data);

          if (!content && toolCalls.length === 0) {
            const emptyErr = new AppError({
              code: "SERVICE_UNAVAILABLE",
              message:
                "Model AI tidak mengembalikan konten maupun pemanggilan tool.",
              status: 503,
            });
            lastError = emptyErr;
            if (attempt < this.maxRetries) {
              attempt += 1;
              await this.sleepImpl(300 * attempt);
              continue;
            }
            break;
          }

          return {
            content,
            toolCalls,
            finishReason: data.choices?.[0]?.finish_reason ?? null,
            provider: this.providerName,
            model: data.model ?? candidateModel,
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
              "Waktu tunggu layanan agen AI habis atau koneksi gagal. Silakan coba lagi.",
            status: 503,
          });
          lastError = mapped;

          if (isTransientNetworkError(error) && attempt < this.maxRetries) {
            attempt += 1;
            await this.sleepImpl(300 * attempt);
            continue;
          }

          break;
        }
      }
    }

    throw (
      lastError ??
      new AppError({
        code: "SERVICE_UNAVAILABLE",
        message: "Layanan agen AI gagal memproses permintaan.",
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
      message:
        "Konfigurasi penyedia AI (OPENROUTER_API_KEY) belum diatur di server.",
      status: 503,
    });
  }

  return new OpenRouterAiProvider({
    apiKey,
    model: serverEnv.OPENROUTER_MODEL,
    fallbackModels: getOpenRouterFallbackModels(),
    appUrl: publicEnv.NEXT_PUBLIC_APP_URL,
  });
}
