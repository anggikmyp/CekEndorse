import { NextResponse } from "next/server";
import type { PaginationMeta } from "@/lib/validations/pagination";

export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "PRECONDITION_FAILED",
  "IDEMPOTENCY_CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
  meta?: {
    requestId: string;
    pagination?: PaginationMeta;
  };
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
    requestId: string;
  };
}

export class AppError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;
  public readonly details?: Record<string, unknown>;

  constructor(params: {
    code: ApiErrorCode;
    message: string;
    status: number;
    details?: Record<string, unknown>;
  }) {
    super(params.message);
    this.name = "AppError";
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
  }
}

export function apiSuccess<T>(
  data: T,
  options: {
    status?: number;
    requestId: string;
    pagination?: PaginationMeta;
    headers?: HeadersInit;
  },
): NextResponse<ApiSuccessBody<T>> {
  const body: ApiSuccessBody<T> = {
    ok: true,
    data,
    meta: {
      requestId: options.requestId,
      ...(options.pagination ? { pagination: options.pagination } : {}),
    },
  };

  const response = NextResponse.json(body, {
    status: options.status ?? 200,
    headers: options.headers,
  });
  response.headers.set("x-request-id", options.requestId);
  return response;
}

export function apiError(options: {
  code: ApiErrorCode;
  message: string;
  status: number;
  requestId: string;
  details?: Record<string, unknown>;
  headers?: HeadersInit;
}): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody = {
    ok: false,
    error: {
      code: options.code,
      message: options.message,
      ...(options.details ? { details: options.details } : {}),
      requestId: options.requestId,
    },
  };

  const response = NextResponse.json(body, {
    status: options.status,
    headers: options.headers,
  });
  response.headers.set("x-request-id", options.requestId);
  return response;
}

export function handleRouteError(
  error: unknown,
  requestId: string,
): NextResponse<ApiErrorBody> {
  if (error instanceof AppError) {
    return apiError({
      code: error.code,
      message: error.message,
      status: error.status,
      requestId,
      details: error.details,
    });
  }

  return apiError({
    code: "INTERNAL_ERROR",
    message: "Terjadi kesalahan pada server.",
    status: 500,
    requestId,
  });
}
