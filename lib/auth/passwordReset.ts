import { createHash, randomBytes } from "node:crypto";

export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createPasswordResetToken(): {
  token: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashPasswordResetToken(token),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  };
}

export function getPasswordResetUrl(token: string): string {
  const configuredOrigin = process.env.APP_ORIGIN?.trim();
  if (!configuredOrigin) {
    throw new Error("APP_ORIGIN must be configured to send password reset email");
  }

  const origin = new URL(configuredOrigin);
  if (
    (origin.protocol !== "http:" && origin.protocol !== "https:") ||
    origin.username ||
    origin.password
  ) {
    throw new Error("APP_ORIGIN must be a valid HTTP or HTTPS origin");
  }

  const resetUrl = new URL("/reset-password", origin.origin);
  resetUrl.searchParams.set("token", token);
  return resetUrl.toString();
}

export function getPasswordResetRateLimitKeys(
  request: Request,
  email: string
): { ip: string; email: string } {
  const forwardedFor = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const clientIp =
    forwardedFor || request.headers.get("x-real-ip")?.trim() || "unknown";

  return {
    ip: createHash("sha256").update(clientIp).digest("hex"),
    email: createHash("sha256").update(email).digest("hex"),
  };
}
