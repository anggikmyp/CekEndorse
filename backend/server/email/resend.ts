import "server-only";
import { AppError } from "@/lib/api/response";
import {
  getAllowedTestRecipients,
  parseServerEnv,
  requireServerEnvVar,
} from "@/lib/env";

export interface SendEmailRequest {
  to: string;
  subject: string;
  text: string;
  idempotencyKey: string;
}

export interface SendEmailResponse {
  provider: string;
  providerMessageId: string;
  recipient: string;
  submittedAt: string;
}

export interface EmailProvider {
  readonly providerName: string;
  sendEmail(request: SendEmailRequest): Promise<SendEmailResponse>;
}

export interface ResendAdapterConfig {
  apiKey: string;
  from: string;
  allowedRecipients: readonly string[];
  enforceAllowlist: boolean;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_RESEND_BASE_URL = "https://api.resend.com";
const DEFAULT_EMAIL_TIMEOUT_MS = 12_000;

/**
 * Checks whether the target email is allowed under EMAIL_TEST_RECIPIENTS policy (FR-10, Phase B8.3).
 */
export function assertRecipientAllowed(
  recipientEmail: string,
  allowedRecipients: readonly string[],
  enforceAllowlist: boolean,
): string {
  const normalized = recipientEmail.trim().toLowerCase();
  if (!enforceAllowlist && allowedRecipients.length === 0) {
    return normalized;
  }

  if (allowedRecipients.length === 0) {
    throw new AppError({
      code: "FORBIDDEN",
      message:
        "Daftar penerima email uji (EMAIL_TEST_RECIPIENTS) belum dikonfigurasi. Pengiriman email eksternal ditolak demi keamanan.",
      status: 403,
    });
  }

  const normalizedSet = new Set(
    allowedRecipients.map((email) => email.trim().toLowerCase()),
  );
  if (!normalizedSet.has(normalized)) {
    throw new AppError({
      code: "FORBIDDEN",
      message:
        "Alamat penerima email tidak termasuk dalam daftar penerima yang diizinkan (EMAIL_TEST_RECIPIENTS).",
      status: 403,
    });
  }

  return normalized;
}

export class ResendEmailProvider implements EmailProvider {
  public readonly providerName = "resend";

  private readonly apiKey: string;
  private readonly from: string;
  private readonly allowedRecipients: readonly string[];
  private readonly enforceAllowlist: boolean;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: ResendAdapterConfig) {
    this.apiKey = config.apiKey;
    this.from = config.from;
    this.allowedRecipients = config.allowedRecipients;
    this.enforceAllowlist = config.enforceAllowlist;
    this.baseUrl = (config.baseUrl ?? DEFAULT_RESEND_BASE_URL).replace(
      /\/+$/,
      "",
    );
    this.timeoutMs = config.timeoutMs ?? DEFAULT_EMAIL_TIMEOUT_MS;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async sendEmail(request: SendEmailRequest): Promise<SendEmailResponse> {
    const allowedRecipient = assertRecipientAllowed(
      request.to,
      this.allowedRecipients,
      this.enforceAllowlist,
    );

    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/emails`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": request.idempotencyKey,
        },
        body: JSON.stringify({
          from: this.from,
          to: [allowedRecipient],
          subject: request.subject,
          text: request.text,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message:
          "Gagal menghubungi layanan pengiriman email (Resend). Status email belum ditandai terkirim.",
        status: 503,
      });
    }

    if (!response.ok) {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message:
          "Layanan email menolak permintaan pengiriman. Silakan periksa konfigurasi sender atau coba lagi.",
        status: 503,
        details: { upstreamStatus: response.status },
      });
    }

    const payload = (await response.json()) as { id?: string };
    const providerMessageId = payload.id?.trim();
    if (!providerMessageId) {
      throw new AppError({
        code: "SERVICE_UNAVAILABLE",
        message:
          "Layanan email tidak mengembalikan ID pesan konfirmasi. Pengiriman tidak ditandai sukses.",
        status: 503,
      });
    }

    return {
      provider: this.providerName,
      providerMessageId,
      recipient: allowedRecipient,
      submittedAt: new Date().toISOString(),
    };
  }
}

export function createConfiguredEmailProvider(): EmailProvider {
  const env = parseServerEnv();
  const allowedRecipients = getAllowedTestRecipients();

  let apiKey: string;
  try {
    apiKey = requireServerEnvVar("RESEND_API_KEY");
  } catch {
    throw new AppError({
      code: "SERVICE_UNAVAILABLE",
      message:
        "Konfigurasi penyedia email (RESEND_API_KEY) belum diatur di server.",
      status: 503,
    });
  }

  return new ResendEmailProvider({
    apiKey,
    from: env.EMAIL_FROM,
    allowedRecipients,
    // Always enforce allowlist whenever configured, and always enforce outside production
    enforceAllowlist:
      env.APP_ENV !== "production" || allowedRecipients.length > 0,
  });
}
