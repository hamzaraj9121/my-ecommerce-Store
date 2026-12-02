import { createHash, randomBytes } from "node:crypto";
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

async function readSessionToken(request?: Request): Promise<string | null> {
    const token = request
        ? readCookieHeader(request.headers.get("cookie"))
        : (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? null;

    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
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

export async function getSession(request?: Request): Promise<AuthenticatedSession | null> {
    const token = await readSessionToken(request);
    if (!token) {
        return null;
    }

    await connectDB();

    const session = await Session.findOne({
        tokenHash: hashSessionToken(token),
        expiresAt: { $gt: new Date() },
    })
        .select("userId expiresAt")
        .lean()
        .exec();

    if (!session || session.expiresAt <= new Date()) {
        return null;
    }

    const user = await User.findById(String(session.userId))
        .select("fullName email role")
        .lean()
        .exec();

    if (
        !user ||
        (user.role !== "customer" && user.role !== "admin") ||
        typeof user.fullName !== "string" ||
        typeof user.email !== "string"
    ) {
        return null;
    }

    return {
        id: String(session._id),
        expiresAt: session.expiresAt,
        user: {
            id: String(user._id),
            fullName: user.fullName,
            email: user.email,
            role: user.role,
        },
    };
}

export async function revokeSession(request?: Request): Promise<void> {
    const token = await readSessionToken(request);

    try {
        if (token) {
            await connectDB();
            await Session.deleteOne({ tokenHash: hashSessionToken(token) }).exec();
        }
    } finally {
        await clearSessionCookie();
    }
}
