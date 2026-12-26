import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
    AuthenticationError,
    AuthorizationError,
    requireAdmin,
} from "@/lib/auth/authorization";
import {
    createAuthDiagnosticContext,
    logAuthDiagnostic,
} from "@/lib/auth/session";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default async function ProtectedAdminLayout({
    children,
}: {
    children: ReactNode;
}) {
    const authContext = createAuthDiagnosticContext(
        "app/admin/(protected)/layout"
    );

    try {
        await requireAdmin(undefined, authContext);
    } catch (error) {
        if (error instanceof AuthenticationError) {
            logAuthDiagnostic(
                authContext,
                "protected layout redirect",
                "/admin/login (AuthenticationError)"
            );
            redirect("/admin/login");
        }
        if (error instanceof AuthorizationError) {
            logAuthDiagnostic(
                authContext,
                "protected layout redirect",
                "/ (AuthorizationError)"
            );
            redirect("/");
        }
        logAuthDiagnostic(
            authContext,
            "protected layout propagated exception",
            error instanceof Error ? error.name : "UnknownError"
        );
        throw error;
    }

    return (
        <div className="min-h-screen bg-[#f5f6f8]">
            <AdminSidebar />
            <div className="min-w-0 lg:ml-64">{children}</div>
        </div>
    );
}
