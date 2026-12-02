import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { hashPassword, validatePassword } from "@/lib/auth/password";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import User from "@/models/user";

const noStoreHeaders = { "Cache-Control": "no-store" };

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDuplicateKeyError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    );
}

function json(
    body: unknown,
    status = 200
): NextResponse {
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

        const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const password = body.password;

        if (
            !fullName ||
            fullName.length > 100 ||
            !email ||
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string"
        ) {
            return json({ message: "Please provide a valid name, email, and password." }, 400);
        }

        try {
            validatePassword(password);
        } catch (error) {
            if (error instanceof TypeError || error instanceof RangeError) {
                return json(
                    { message: "Password must be at least 12 characters and no more than 72 UTF-8 bytes." },
                    400
                );
            }
            throw error;
        }

        const emailHash = createHash("sha256").update(email).digest("hex");
        const rateLimit = await checkAuthRateLimit(`register:${emailHash}`);
        if (!rateLimit.allowed) {
            const retryAfter = Math.max(
                1,
                Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
            );
            return NextResponse.json(
                { message: "Too many registration attempts. Try again later." },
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
        const user = await User.create({
            fullName,
            email,
            passwordHash,
            role: "customer",
        });

        return json(
            {
                user: {
                    id: String(user._id),
                    fullName: user.fullName,
                    email: user.email,
                    role: user.role,
                },
            },
            201
        );
    } catch (error) {
        if (error instanceof OriginValidationError) {
            return json({ message: "Request origin is not allowed." }, 403);
        }
        if (isDuplicateKeyError(error)) {
            return json({ message: "An account with this email already exists." }, 409);
        }

        console.error(
            "POST /api/auth/register failed:",
            error instanceof Error ? error.name : "UnknownError"
        );
        return json({ message: "Unable to create the account right now." }, 500);
    }
}
