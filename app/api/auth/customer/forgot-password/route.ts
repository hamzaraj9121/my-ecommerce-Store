import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import {
  createPasswordResetToken,
  getPasswordResetRateLimitKeys,
  getPasswordResetUrl,
} from "@/lib/auth/passwordReset";
import { sendPasswordResetEmail } from "@/lib/email";
import PasswordResetToken from "@/models/passwordResetToken";
import User from "@/models/user";

const noStoreHeaders = { "Cache-Control": "no-store" };
const genericMessage =
  "If an account exists for this email, a password reset link has been sent.";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStoreHeaders });
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function POST(request: Request) {
  try {
    validateRequestOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ message: "Invalid request body." }, 400);
    }

    if (!isRecord(body)) {
      return json({ message: "Invalid request body." }, 400);
    }

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !emailPattern.test(email)) {
      return json({ message: "Please provide a valid email address." }, 400);
    }

    const rateLimitKeys = getPasswordResetRateLimitKeys(request, email);
    const [ipLimit, emailLimit] = await Promise.all([
      checkAuthRateLimit(`password-reset-ip:${rateLimitKeys.ip}`, {
        limit: 10,
      }),
      checkAuthRateLimit(`password-reset-email:${rateLimitKeys.email}`, {
        limit: 3,
      }),
    ]);
    if (!ipLimit.allowed || !emailLimit.allowed) {
      const retryAfter = Math.max(
        1,
        Math.ceil(
          (Math.min(ipLimit.resetAt.getTime(), emailLimit.resetAt.getTime()) -
            Date.now()) /
            1000
        )
      );
      return NextResponse.json(
        { message: "Too many attempts. Try again later." },
        {
          status: 429,
          headers: {
            ...noStoreHeaders,
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    await connectDB();
    const user = await User.findOne({ email, role: "customer" })
      .select("_id")
      .lean()
      .exec();
    if (!user) {
      return json({ message: genericMessage });
    }

    const resetToken = createPasswordResetToken();
    const tokenUpdate = {
      $set: {
        tokenHash: resetToken.tokenHash,
        expiresAt: resetToken.expiresAt,
        usedAt: null,
      },
    };

    try {
      await PasswordResetToken.findOneAndUpdate(
        { userId: user._id },
        tokenUpdate,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).exec();
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }

      const updateResult = await PasswordResetToken.updateOne(
        { userId: user._id },
        tokenUpdate
      ).exec();
      if (updateResult.matchedCount !== 1) {
        throw new Error("Unable to replace the password reset token");
      }
    }

    try {
      await sendPasswordResetEmail(
        email,
        getPasswordResetUrl(resetToken.token)
      );
    } catch (error) {
      console.error(
        "Password reset email delivery failed:",
        error instanceof Error ? error.name : "UnknownError"
      );
    }

    return json({ message: genericMessage });
  } catch (error) {
    if (error instanceof OriginValidationError) {
      return json({ message: "Request origin is not allowed." }, 403);
    }

    console.error(
      "POST /api/auth/customer/forgot-password failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
    return json({ message: "Unable to process the request right now." }, 500);
  }
}
