import "server-only";
import { randomUUID } from "node:crypto";

export const REQUEST_ID_HEADER = "x-request-id";
const CORRELATION_ID_HEADER = "x-correlation-id";
const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{8,128}$/;

export function resolveRequestId(headers?: Headers): string {
  const incoming =
    headers?.get(REQUEST_ID_HEADER) ?? headers?.get(CORRELATION_ID_HEADER);

  if (incoming && SAFE_REQUEST_ID_PATTERN.test(incoming)) {
    return incoming;
  }

  return randomUUID();
}

export interface RequestContext {
  requestId: string;
  method?: string;
  path?: string;
  actorId?: string;
  actorRole?: string;
}

export function createRequestContext(
  request?: Request,
  extra?: Partial<Omit<RequestContext, "requestId">>,
): RequestContext {
  const requestId = resolveRequestId(request?.headers);
  const url = request ? new URL(request.url) : undefined;

  return {
    requestId,
    method: request?.method ?? extra?.method,
    path: url?.pathname ?? extra?.path,
    actorId: extra?.actorId,
    actorRole: extra?.actorRole,
  };
}
