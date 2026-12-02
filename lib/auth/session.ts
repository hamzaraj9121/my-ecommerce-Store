import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/lib/mongoDB";
import { clearSessionCookie, SESSION_COOKIE_NAME, setSessionCookie } from "@/lib/auth/cookies";
import { SESSION_TTL_MS, default as Session } from "@/models/session";
import User, { type UserRole } from "@/models/user";

export interface AuthenticatedUser {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
}

export interface AuthenticatedSession {
    id: string;
    expiresAt: Date;
    user: AuthenticatedUser;
}

export interface AuthDiagnosticContext {
    correlationId: string;
    caller: string;
}

export function createAuthDiagnosticContext(
    caller: string,
    request?: Request
): AuthDiagnosticContext {
    const requestContext = request
        ? ` (${request.method} ${new URL(request.url).pathname})`
        : "";

    return {
        correlationId: randomUUID(),
        caller: `${caller}${requestContext}`,
    };
}

export function logAuthDiagnostic(
    context: AuthDiagnosticContext,
    step: string,
    result: string | boolean
): void {
    if (process.env.NODE_ENV === "development") {
        console.info(
            `[AUTH][${context.correlationId}][${context.caller}] ${step}:`,
            result
        );
    }
}

function hashSessionToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

function readCookieHeader(cookieHeader: string | null): string | null {
    if (!cookieHeader) {
        return null;
    }

    for (const cookie of cookieHeader.split(";")) {
        const separatorIndex = cookie.indexOf("=");
        if (separatorIndex < 0) {
            continue;
        }

        const name = cookie.slice(0, separatorIndex).trim();
        if (name === SESSION_COOKIE_NAME) {
            return cookie.slice(separatorIndex + 1).trim() || null;
        }
    }

    return null;
}

interface SessionTokenRead {
    token: string | null;
    cookiePresent: boolean;
    formatValid: boolean;
}

async function readSessionToken(request?: Request): Promise<SessionTokenRead> {
    const rawToken = request
        ? readCookieHeader(request.headers.get("cookie"))
        : (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? null;
    const cookiePresent = rawToken !== null;
    const formatValid =
        cookiePresent && /^[A-Za-z0-9_-]{43}$/.test(rawToken);

    return {
        token: formatValid ? rawToken : null,
        cookiePresent,
        formatValid,
    };
}

export async function createSession(userId: string | Types.ObjectId): Promise<void> {
    if (!mongoose.isValidObjectId(userId)) {
        throw new TypeError("Invalid user id");
    }

    await connectDB();

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
        throw new Error("Cannot create a session for a user that does not exist");
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await Session.create({
        userId,
        tokenHash,
        expiresAt,
    });

    await setSessionCookie(token);
}

export async function getSession(
    request?: Request,
    diagnosticContext?: AuthDiagnosticContext
): Promise<AuthenticatedSession | null> {
    const context =
        diagnosticContext ??
        createAuthDiagnosticContext("getSession", request);
    logAuthDiagnostic(context, "getSession invoked", true);

    try {
        const tokenRead = await readSessionToken(request);
        logAuthDiagnostic(context, "Cookie present", tokenRead.cookiePresent);
        logAuthDiagnostic(context, "Token format valid", tokenRead.formatValid);

        if (!tokenRead.token) {
            logAuthDiagnostic(context, "Session hash matched", "not checked");
            logAuthDiagnostic(context, "Session unexpired", "not checked");
            logAuthDiagnostic(context, "User found", "not checked");
            logAuthDiagnostic(context, "User role", "not checked");
            logAuthDiagnostic(context, "getSession returned", "null");
            return null;
        }

        await connectDB();

        const session = await Session.findOne({
            tokenHash: hashSessionToken(tokenRead.token),
        })
            .select("userId expiresAt")
            .lean()
            .exec();

        logAuthDiagnostic(context, "Session hash matched", Boolean(session));
        const sessionUnexpired = Boolean(
            session && session.expiresAt > new Date()
        );
        logAuthDiagnostic(context, "Session unexpired", sessionUnexpired);

        if (!session || !sessionUnexpired) {
            logAuthDiagnostic(context, "User found", "not checked");
            logAuthDiagnostic(context, "User role", "not checked");
            logAuthDiagnostic(context, "getSession returned", "null");
            return null;
        }

        const user = await User.findById(String(session.userId))
            .select("fullName email role")
            .lean()
            .exec();

        logAuthDiagnostic(context, "User found", Boolean(user));
        logAuthDiagnostic(context, "User role", user?.role ?? "missing");

        if (
            !user ||
            (user.role !== "customer" && user.role !== "admin") ||
            typeof user.fullName !== "string" ||
            typeof user.email !== "string"
        ) {
            logAuthDiagnostic(context, "getSession returned", "null");
            return null;
        }

        const authenticatedSession: AuthenticatedSession = {
            id: String(session._id),
            expiresAt: session.expiresAt,
            user: {
                id: String(user._id),
                fullName: user.fullName,
                email: user.email,
                role: user.role,
            },
        };
        logAuthDiagnostic(context, "getSession returned", "valid session");
        return authenticatedSession;
    } catch (error) {
        logAuthDiagnostic(
            context,
            "getSession threw",
            error instanceof Error ? error.name : "UnknownError"
        );
        throw error;
    }
}

export async function revokeSession(request?: Request): Promise<void> {
    const { token } = await readSessionToken(request);

    try {
        if (token) {
            await connectDB();
            await Session.deleteOne({ tokenHash: hashSessionToken(token) }).exec();
        }
    } finally {
        await clearSessionCookie();
    }
}
