import type { ReactNode } from "react";
import Link from "next/link";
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
            <header className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex flex-wrap items-center gap-5">
                    <span className="text-sm font-semibold text-slate-700">Admin workspace</span>
                    <nav aria-label="Admin menu" className="flex flex-wrap gap-4 text-sm">
                        <Link className="text-slate-600 hover:text-indigo-600" href="/admin/dashboard">Dashboard</Link>
                        <Link className="text-slate-600 hover:text-indigo-600" href="/admin/orders">Orders</Link>
                        <Link className="text-slate-600 hover:text-indigo-600" href="/admin/products">Products</Link>
                        <Link className="font-semibold text-indigo-600" href="/admin/returns">Returns</Link>
                    </nav>
                </div>
                <AdminLogoutButton />
            </header>
            {children}
        </>
    );
}
