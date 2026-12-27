import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import { hashPassword, validatePassword } from "@/lib/auth/password";
import {
  getPasswordResetRateLimitKeys,
  hashPasswordResetToken,
} from "@/lib/auth/passwordReset";
import { completeCustomerPasswordReset } from "@/lib/auth/passwordResetFlow";
import PasswordResetToken from "@/models/passwordResetToken";
import Session from "@/models/session";
import User from "@/models/user";

const noStoreHeaders = { "Cache-Control": "no-store" };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const invalidTokenMessage =
  "This password reset link is invalid or has expired. Request a new one.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStoreHeaders });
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
    const token = typeof body.token === "string" ? body.token : "";
    const password = body.password;
    if (
      !email ||
      email.length > 254 ||
      !emailPattern.test(email) ||
      !/^[A-Za-z0-9_-]{43}$/.test(token) ||
      typeof password !== "string"
    ) {
      return json({ message: invalidTokenMessage }, 400);
    }

    try {
      validatePassword(password);
    } catch (error) {
      if (error instanceof TypeError || error instanceof RangeError) {
        return json(
          {
            message:
              "Password must be at least 12 characters and no more than 72 UTF-8 bytes.",
          },
          400
        );
      }
      throw error;
    }

    const rateLimitKeys = getPasswordResetRateLimitKeys(request, email);
    const [ipLimit, emailLimit] = await Promise.all([
      checkAuthRateLimit(`password-reset-ip:${rateLimitKeys.ip}`, {
        limit: 10,
      }),
      checkAuthRateLimit(`password-reset-email:${rateLimitKeys.email}`, {
        limit: 5,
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
    const passwordHash = await hashPassword(password);
    const reset = await completeCustomerPasswordReset(
      {
        email,
        tokenHash: hashPasswordResetToken(token),
        passwordHash,
        now: new Date(),
      },
      {
        async findCustomerId(customerEmail) {
          const user = await User.findOne({
            email: customerEmail,
            role: "customer",
          })
            .select("_id")
            .lean()
            .exec();
          return user ? String(user._id) : null;
        },
        async consumeToken(userId, tokenHash, now) {
          const consumedToken = await PasswordResetToken.findOneAndUpdate(
            {
              userId,
              tokenHash,
              expiresAt: { $gt: now },
              usedAt: null,
            },
            { $set: { usedAt: now } }
          )
            .select("_id")
            .lean()
            .exec();
          return consumedToken !== null;
        },
        async updatePassword(userId, newPasswordHash) {
          const result = await User.updateOne(
            { _id: userId, role: "customer" },
            { $set: { passwordHash: newPasswordHash } }
          ).exec();
          return result.matchedCount === 1;
        },
        async deleteSessions(userId) {
          await Session.deleteMany({ userId }).exec();
        },
      }
    );
    if (!reset) {
      return json({ message: invalidTokenMessage }, 400);
    }

    return json({ message: "Password reset successfully." });
  } catch (error) {
    if (error instanceof OriginValidationError) {
      return json({ message: "Request origin is not allowed." }, 403);
    }

    console.error(
      "POST /api/auth/customer/reset-password failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
    return json({ message: "Unable to reset the password right now." }, 500);
  }
}
