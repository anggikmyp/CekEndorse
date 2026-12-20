import { NextResponse, type NextRequest } from "next/server";
import { parseAllowedOrigins, resolveCorsHeaders } from "@/server/security/cors";

const REQUEST_ID_HEADER = "x-request-id";
const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{8,128}$/;

export function middleware(request: NextRequest) {
  const incomingId = request.headers.get(REQUEST_ID_HEADER);
  const requestId =
    incomingId && SAFE_REQUEST_ID_PATTERN.test(incomingId)
      ? incomingId
      : crypto.randomUUID();

  const allowedOrigins = parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS);
  const origin = request.headers.get("origin");
  const corsHeaders = resolveCorsHeaders(origin, allowedOrigins);

  if (request.method === "OPTIONS") {
    const isAllowed = Boolean(corsHeaders["Access-Control-Allow-Origin"]);
    const preflightResponse = new NextResponse(null, {
      status: isAllowed ? 204 : 403,
      headers: {
        ...corsHeaders,
        [REQUEST_ID_HEADER]: requestId,
      },
    });
    return preflightResponse;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(REQUEST_ID_HEADER, requestId);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set(REQUEST_ID_HEADER, requestId);
  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }

  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
