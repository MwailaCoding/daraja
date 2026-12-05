import "server-only";
import crypto from "crypto";
import { prisma } from "./prisma";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  maxRequests?: number;
  windowMinutes?: number;
}

function getPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown-client";
}

export function hashClientKey(identifier: string): string {
  const salt = process.env.RATE_LIMIT_SALT || "daraja-event-registration-v1";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${identifier}`)
    .digest("hex");
}

export async function checkRateLimit(
  clientIdentifier: string,
  options?: RateLimitOptions
): Promise<RateLimitResult> {
  const maxRequests =
    options?.maxRequests ?? getPositiveIntEnv("RATE_LIMIT_MAX_REQUESTS", 30);
  const windowMinutes =
    options?.windowMinutes ??
    getPositiveIntEnv("RATE_LIMIT_WINDOW_MINUTES", 10);
  const windowMs = windowMinutes * 60 * 1000;

  const key = hashClientKey(clientIdentifier);

  const rows = await prisma.$queryRaw<Array<{ count: number; expires_at: Date }>>`
    INSERT INTO rate_limit_entries (key, count, window_start, expires_at)
    VALUES (${key}, 1, NOW(), NOW() + (${windowMs} * INTERVAL '1 millisecond'))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN rate_limit_entries.expires_at <= NOW() THEN 1
        ELSE rate_limit_entries.count + 1
      END,
      window_start = CASE
        WHEN rate_limit_entries.expires_at <= NOW() THEN NOW()
        ELSE rate_limit_entries.window_start
      END,
      expires_at = CASE
        WHEN rate_limit_entries.expires_at <= NOW() THEN NOW() + (${windowMs} * INTERVAL '1 millisecond')
        ELSE rate_limit_entries.expires_at
      END
    RETURNING count, expires_at
  `;

  // Opportunistically clean up expired buckets (~5% of requests)
  if (Math.random() < 0.05) {
    prisma.$executeRaw`DELETE FROM rate_limit_entries WHERE expires_at <= NOW()`.catch(
      () => {}
    );
  }

  const current = rows[0];
  const count = current?.count ?? 1;
  const expiresAt = current?.expires_at
    ? new Date(current.expires_at)
    : new Date(Date.now() + windowMs);

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((expiresAt.getTime() - Date.now()) / 1000)
  );
  const allowed = count <= maxRequests;
  const remaining = Math.max(0, maxRequests - count);

  return {
    allowed,
    remaining,
    retryAfterSeconds,
  };
}
