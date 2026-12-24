import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongoDB";
import { createSession } from "@/lib/auth/session";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";
import { checkAuthRateLimit } from "@/lib/auth/rateLimit";
import { verifyPassword } from "@/lib/auth/password";
import User from "@/models/user";
import {
    clearGuestCartCookie,
    getGuestCartTokenHash,
} from "@/lib/cart/serverCart";
import { mergeGuestCartIntoCustomer } from "@/lib/cart/mergeCart";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
    try {
        validateRequestOrigin(request);

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
        }

        if (!isRecord(body)) {
            return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
        }

        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const password = body.password;
        if (
            !email ||
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string" ||
            Buffer.byteLength(password, "utf8") > 1024
        ) {
            return NextResponse.json(
                { message: "Email or password is invalid." },
                { status: 400 }
            );
        }

        const rateLimitKey = createHash("sha256").update(email).digest("hex");
        const rateLimit = await checkAuthRateLimit(`login:${rateLimitKey}`);
        if (!rateLimit.allowed) {
            const retryAfter = Math.max(
                1,
                Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
            );
            return NextResponse.json(
                { message: "Too many sign-in attempts. Try again later." },
                { status: 429, headers: { "Retry-After": String(retryAfter) } }
            );
        }

        await connectDB();
        const user = await User.findOne({ email }).select("+passwordHash").exec();
        const passwordIsValid =
            user !== null && (await verifyPassword(password, user.passwordHash));
        const profileIsValid =
            user !== null &&
            typeof user.fullName === "string" &&
            user.fullName.trim().length > 0 &&
            user.fullName.trim().length <= 100 &&
            typeof user.email === "string" &&
            user.email.trim().length > 0 &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email.trim());

        if (
            !user ||
            (user.role !== "customer" && user.role !== "admin") ||
            !passwordIsValid ||
            !profileIsValid
        ) {
            return NextResponse.json(
                { message: "Invalid email or password." },
                { status: 401 }
            );
        }

        const guestTokenHash = await getGuestCartTokenHash();
        await createSession(user._id);

        let cartWarnings: string[] = [];
        if (user.role === "customer" && guestTokenHash) {
            const mergeResult = await mergeGuestCartIntoCustomer(
                String(user._id),
                guestTokenHash
            );
            cartWarnings = mergeResult.warnings;
            await clearGuestCartCookie();
        }

        return NextResponse.json({
            user: {
                id: String(user._id),
                fullName: user.fullName,
                email: user.email,
                role: user.role,
            },
            cartWarnings,
        }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        if (error instanceof OriginValidationError) {
            return NextResponse.json(
                { message: "Request origin is not allowed." },
                { status: 403 }
            );
        }
        console.error(
            "POST /api/auth/login failed:",
            error instanceof Error ? error.name : "UnknownError"
        );
        return NextResponse.json(
            { message: "Unable to sign in right now." },
            { status: 500 }
        );
    }
}
