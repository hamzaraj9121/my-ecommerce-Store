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
import AdminLogoutButton from "@/components/admin/AdminLogoutButton";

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
        <>
            <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
                <span className="text-sm font-semibold text-slate-700">Admin workspace</span>
                <AdminLogoutButton />
            </header>
            {children}
        </>
    );
}
