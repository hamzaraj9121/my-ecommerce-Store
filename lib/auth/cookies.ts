import { cookies } from "next/headers";
import { SESSION_TTL_MS } from "@/models/session";

export const SESSION_COOKIE_NAME = "auth_session";

function getCookieOptions() {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
        path: "/",
        maxAge: SESSION_TTL_MS / 1000,
    };
}

export async function setSessionCookie(token: string): Promise<void> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
        throw new TypeError("Invalid session token");
    }

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, getCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, "", {
        ...getCookieOptions(),
        maxAge: 0,
    });
}
