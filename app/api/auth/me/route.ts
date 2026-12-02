import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

const noStoreHeaders = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
    try {
        const session = await getSession(request);
        if (!session) {
            return NextResponse.json(
                { message: "Authentication required." },
                { status: 401, headers: noStoreHeaders }
            );
        }

        return NextResponse.json(
            { user: session.user },
            { headers: noStoreHeaders }
        );
    } catch (error) {
        console.error(
            "GET /api/auth/me failed:",
            error instanceof Error ? error.name : "UnknownError"
        );
        return NextResponse.json(
            { message: "Unable to retrieve the current user." },
            { status: 500, headers: noStoreHeaders }
        );
    }
}
