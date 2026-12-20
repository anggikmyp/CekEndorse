import "server-only";
import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32; // 256 bits of cryptographic entropy

/**
 * Generates a high-entropy URL-safe offer link token.
 * Raw token is returned ONCE to the creator and NEVER stored in PostgreSQL.
 */
export function generateOfferLinkToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/**
 * Computes the SHA-256 hex digest of an offer link token for DB storage and lookup.
 */
export function hashOfferLinkToken(rawToken: string): string {
  return createHash("sha256").update(rawToken.trim()).digest("hex");
}
