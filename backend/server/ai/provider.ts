import "server-only";
import { AppError } from "@/lib/api/response";
import {
  getGeminiFallbackModels,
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
  thoughtSignature?: string;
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
const DEFAULT_GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta";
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

function dedupeCandidateModels(
  primaryModel: string,
  fallbackModels?: string[],
): string[] {
  const deduped = Array.from(
    new Set(
      [primaryModel, ...(fallbackModels ?? [])]
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  );
  return deduped.length > 0 ? deduped : [primaryModel];
}

function mapProviderHttpError(status: number, contextMessage: string): AppError {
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

function clampMaxTokens(
  requested: number | undefined,
  fallbackDefault: number,
  cap: number,
): number {
  return Math.min(Math.max(128, requested ?? fallbackDefault), cap);
}

export type GeminiDirectAdapterConfig = Omit<OpenRouterAdapterConfig, "appUrl">;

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
    this.candidateModels = dedupeCandidateModels(
      config.model,
      config.fallbackModels,
    );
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
    return mapProviderHttpError(status, contextMessage);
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

interface GeminiPart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: {
    name?: string;
    args?: Record<string, unknown>;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
  };
}

interface GeminiContentBlock {
  role: "user" | "model";
  parts: GeminiPart[];
}

interface GeminiGenerateContentResponse {
  modelVersion?: string;
  candidates?: Array<{
    finishReason?: string | null;
    content?: {
      role?: string;
      parts?: GeminiPart[];
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

/**
 * Normalizes JSON Schema definitions (including nullable type arrays like
 * `["string", "null"]`) into Google Gemini OpenAPI schema format.
 */
export function convertToGeminiSchema(
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  if (Array.isArray(schema.type)) {
    const typeStrings = schema.type.filter(
      (item): item is string => typeof item === "string",
    );
    const hasNull = typeStrings.includes("null");
    const nonNullType = typeStrings.find((item) => item !== "null") ?? "string";
    out.type = nonNullType.toUpperCase();
    if (hasNull) {
      out.nullable = true;
    }
  } else if (typeof schema.type === "string" && schema.type.trim().length > 0) {
    out.type = schema.type.trim().toUpperCase();
  }

  if (typeof schema.description === "string") {
    out.description = schema.description;
  }
  if (Array.isArray(schema.enum)) {
    out.enum = schema.enum;
  }
  if (Array.isArray(schema.required)) {
    out.required = schema.required;
  }
  if (typeof schema.minimum === "number") {
    out.minimum = schema.minimum;
  }
  if (typeof schema.maximum === "number") {
    out.maximum = schema.maximum;
  }

  if (
    schema.properties &&
    typeof schema.properties === "object" &&
    !Array.isArray(schema.properties)
  ) {
    const convertedProps: Record<string, unknown> = {};
    for (const [key, propSchema] of Object.entries(
      schema.properties as Record<string, unknown>,
    )) {
      if (
        propSchema &&
        typeof propSchema === "object" &&
        !Array.isArray(propSchema)
      ) {
        convertedProps[key] = convertToGeminiSchema(
          propSchema as Record<string, unknown>,
        );
      }
    }
    if (Object.keys(convertedProps).length > 0) {
      out.properties = convertedProps;
    }
  }

  if (
    schema.items &&
    typeof schema.items === "object" &&
    !Array.isArray(schema.items)
  ) {
    out.items = convertToGeminiSchema(schema.items as Record<string, unknown>);
  }

  return out;
}

function parseJsonObjectSafe(raw: string): Record<string, unknown> {
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { result: parsed };
  } catch {
    return { result: raw };
  }
}

function extractGeminiTextParts(parts: readonly GeminiPart[]): string {
  return parts
    .filter((part) => part.thought !== true && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

function extractGeminiToolCalls(parts: readonly GeminiPart[]): AiToolCall[] {
  const calls: AiToolCall[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (!part) continue;
    const fnName = part.functionCall?.name?.trim();
    if (!fnName) continue;
    calls.push({
      id: `gemini_call_${i + 1}`,
      name: fnName,
      rawArguments: JSON.stringify(part.functionCall?.args ?? {}),
      ...(part.thoughtSignature
        ? { thoughtSignature: part.thoughtSignature }
        : {}),
    });
  }
  return calls;
}

function mapGeminiUsage(
  meta: GeminiGenerateContentResponse["usageMetadata"],
): AiTokenUsage | undefined {
  if (!meta) return undefined;
  return {
    promptTokens: meta.promptTokenCount,
    completionTokens: meta.candidatesTokenCount,
    totalTokens: meta.totalTokenCount,
  };
}

function buildGeminiToolRequestPayload(
  request: AiToolCompletionRequest,
  maxTokens: number,
): Record<string, unknown> {
  const systemParts: Array<{ text: string }> = [];
  const contents: GeminiContentBlock[] = [];
  let prevRole: AiConversationMessage["role"] | null = null;

  for (const msg of request.messages) {
    if (msg.role === "system") {
      if (msg.content.trim().length > 0) {
        systemParts.push({ text: msg.content });
      }
      prevRole = msg.role;
      continue;
    }

    if (msg.role === "user") {
      contents.push({
        role: "user",
        parts: [{ text: msg.content }],
      });
      prevRole = msg.role;
      continue;
    }

    if (msg.role === "assistant") {
      const parts: GeminiPart[] = [];
      if (msg.content && msg.content.trim().length > 0) {
        parts.push({ text: msg.content });
      }
      for (const call of msg.toolCalls ?? []) {
        parts.push({
          ...(call.thoughtSignature
            ? { thoughtSignature: call.thoughtSignature }
            : {}),
          functionCall: {
            name: call.name,
            args: parseJsonObjectSafe(call.rawArguments),
          },
        });
      }
      if (parts.length > 0) {
        contents.push({ role: "model", parts });
      }
      prevRole = msg.role;
      continue;
    }

    if (msg.role === "tool") {
      const fnPart: GeminiPart = {
        functionResponse: {
          name: msg.toolName,
          response: parseJsonObjectSafe(msg.content),
        },
      };
      const last = contents[contents.length - 1];
      if (prevRole === "tool" && last && last.role === "user") {
        last.parts.push(fnPart);
      } else {
        contents.push({
          role: "user",
          parts: [fnPart],
        });
      }
      prevRole = msg.role;
    }
  }

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: request.temperature ?? 0,
      maxOutputTokens: maxTokens,
    },
  };

  if (systemParts.length > 0) {
    body.systemInstruction = { parts: systemParts };
  }

  if (request.tools.length > 0) {
    body.tools = [
      {
        functionDeclarations: request.tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          parameters: convertToGeminiSchema(tool.parameters),
        })),
      },
    ];

    if (request.toolChoice === "none") {
      body.toolConfig = { functionCallingConfig: { mode: "NONE" } };
    } else if (
      request.toolChoice &&
      typeof request.toolChoice === "object" &&
      request.toolChoice.type === "function"
    ) {
      body.toolConfig = {
        functionCallingConfig: {
          mode: "ANY",
          allowedFunctionNames: [request.toolChoice.function.name],
        },
      };
    } else {
      body.toolConfig = { functionCallingConfig: { mode: "AUTO" } };
    }
  }

  return body;
}

/**
 * Direct Google Gemini REST API (Google AI Studio) provider adapter with
 * native function calling, `thoughtSignature` preservation, and model fallback.
 */
export class GeminiDirectAiProvider implements AiProvider {
  public readonly providerName = "gemini";
  public readonly modelName: string;

  private readonly apiKey: string;
  private readonly candidateModels: string[];
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;
  private readonly maxRetries: number;
  private readonly maxInputChars: number;
  private readonly maxOutputTokensCap: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleepImpl: (ms: number) => Promise<void>;

  constructor(config: GeminiDirectAdapterConfig) {
    this.apiKey = config.apiKey;
    this.modelName = config.model;
    this.candidateModels = dedupeCandidateModels(
      config.model,
      config.fallbackModels,
    );
    this.baseUrl = (config.baseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(
      /\/+$/,
      "",
    );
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

  private async runWithModelFallback<T>(params: {
    timeoutMs: number;
    contextErrorMessage: string;
    buildBody: (options: { disableJsonModeFallback: boolean }) => Record<string, unknown>;
    parseResponse: (
      data: GeminiGenerateContentResponse,
      candidateModel: string,
      latencyMs: number,
    ) => T | null;
    emptyErrorMessage: string;
    allowJsonModeFallback?: boolean;
  }): Promise<T> {
    let lastError: AppError | null = null;

    for (const candidateModel of this.candidateModels) {
      let attempt = 0;
      let disableJsonModeFallback = false;

      while (attempt <= this.maxRetries) {
        const startedAt = Date.now();
        try {
          const response = await this.fetchImpl(
            `${this.baseUrl}/models/${encodeURIComponent(candidateModel)}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": this.apiKey,
              },
              body: JSON.stringify(
                params.buildBody({ disableJsonModeFallback }),
              ),
              signal: AbortSignal.timeout(params.timeoutMs),
            },
          );

          const latencyMs = Date.now() - startedAt;

          if (!response.ok) {
            if (
              response.status === 400 &&
              params.allowJsonModeFallback &&
              !disableJsonModeFallback
            ) {
              disableJsonModeFallback = true;
              continue;
            }

            const mappedError = mapProviderHttpError(
              response.status,
              params.contextErrorMessage,
            );
            if (response.status === 401 || response.status === 403) {
              throw mappedError;
            }

            lastError = mappedError;
            if (response.status === 400 || response.status === 404) {
              break;
            }

            if (
              RETRYABLE_STATUS_CODES.has(response.status) &&
              attempt < this.maxRetries
            ) {
              attempt += 1;
              await this.sleepImpl(300 * attempt);
              continue;
            }

            break;
          }

          const data = (await response.json()) as GeminiGenerateContentResponse;
          const parsed = params.parseResponse(data, candidateModel, latencyMs);
          if (parsed === null) {
            lastError = new AppError({
              code: "SERVICE_UNAVAILABLE",
              message: params.emptyErrorMessage,
              status: 503,
            });
            if (attempt < this.maxRetries) {
              attempt += 1;
              await this.sleepImpl(300 * attempt);
              continue;
            }
            break;
          }

          return parsed;
        } catch (error) {
          if (error instanceof AppError) {
            throw error;
          }

          lastError = new AppError({
            code: "SERVICE_UNAVAILABLE",
            message:
              "Waktu tunggu layanan AI Gemini habis atau koneksi gagal. Silakan coba lagi.",
            status: 503,
          });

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
        message: params.contextErrorMessage,
        status: 503,
      })
    );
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

    const maxTokens = clampMaxTokens(
      request.maxOutputTokens,
      1_000,
      this.maxOutputTokensCap,
    );
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;

    return this.runWithModelFallback({
      timeoutMs,
      contextErrorMessage:
        "Layanan analisis AI Gemini sementara tidak tersedia. Silakan coba lagi.",
      emptyErrorMessage: "Model Gemini mengembalikan respons kosong.",
      allowJsonModeFallback: Boolean(request.jsonMode),
      buildBody: ({ disableJsonModeFallback }) => ({
        systemInstruction: { parts: [{ text: request.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: request.userPrompt }] }],
        generationConfig: {
          temperature: request.temperature ?? 0,
          maxOutputTokens: maxTokens,
          ...(request.jsonMode && !disableJsonModeFallback
            ? { responseMimeType: "application/json" }
            : {}),
        },
      }),
      parseResponse: (data, candidateModel, latencyMs) => {
        const parts = data.candidates?.[0]?.content?.parts ?? [];
        const content = extractGeminiTextParts(parts);
        if (!content) return null;
        return {
          content,
          provider: this.providerName,
          model: data.modelVersion ?? candidateModel,
          latencyMs,
          usage: mapGeminiUsage(data.usageMetadata),
        };
      },
    });
  }

  async completeWithTools(
    request: AiToolCompletionRequest,
  ): Promise<AiToolCompletionResponse> {
    const totalInputChars = measureMessagesLength(request.messages);
    if (totalInputChars > this.maxInputChars) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message:
          "Panjang percakapan agen melebihi batas maksimum pemrosesan AI.",
        status: 400,
      });
    }

    const maxTokens = clampMaxTokens(
      request.maxOutputTokens,
      1_200,
      this.maxOutputTokensCap,
    );
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;

    return this.runWithModelFallback({
      timeoutMs,
      contextErrorMessage:
        "Layanan agen AI Gemini sementara tidak tersedia. Silakan coba lagi.",
      emptyErrorMessage:
        "Model Gemini tidak mengembalikan konten maupun pemanggilan tool.",
      buildBody: () => buildGeminiToolRequestPayload(request, maxTokens),
      parseResponse: (data, candidateModel, latencyMs) => {
        const candidate = data.candidates?.[0];
        const parts = candidate?.content?.parts ?? [];
        const content = extractGeminiTextParts(parts);
        const toolCalls = extractGeminiToolCalls(parts);
        if (!content && toolCalls.length === 0) return null;
        return {
          content,
          toolCalls,
          finishReason: candidate?.finishReason ?? null,
          provider: this.providerName,
          model: data.modelVersion ?? candidateModel,
          latencyMs,
          usage: mapGeminiUsage(data.usageMetadata),
        };
      },
    });
  }
}

export function createConfiguredAiProvider(): AiProvider {
  const serverEnv = parseServerEnv();
  const publicEnv = parsePublicEnv();

  if (serverEnv.AI_PROVIDER === "gemini") {
    let geminiApiKey: string;
    try {
      geminiApiKey = requireServerEnvVar("GEMINI_API_KEY");
    } catch {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message:
          "Konfigurasi penyedia AI (GEMINI_API_KEY) belum diatur di server.",
        status: 503,
      });
    }

    return new GeminiDirectAiProvider({
      apiKey: geminiApiKey,
      model: serverEnv.GEMINI_MODEL,
      fallbackModels: getGeminiFallbackModels(),
    });
  }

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
