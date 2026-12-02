import { NextResponse } from "next/server";
import { revokeSession } from "@/lib/auth/session";
import { OriginValidationError, validateRequestOrigin } from "@/lib/auth/origin";

export async function POST(request: Request) {
    try {
        validateRequestOrigin(request);
        await revokeSession(request);

        return NextResponse.json(
            { message: "Signed out." },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (error) {
        if (error instanceof OriginValidationError) {
            return NextResponse.json(
                { message: "Request origin is not allowed." },
                { status: 403 }
            );
        }

        console.error("POST /api/auth/logout failed:", error);
        return NextResponse.json(
            { message: "Unable to sign out right now." },
            { status: 500 }
        );
    }
}
