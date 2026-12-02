import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
    AuthenticationError,
    AuthorizationError,
    requireAdmin,
} from "@/lib/auth/authorization";
import AdminLogoutButton from "@/components/admin/AdminLogoutButton";

export default async function ProtectedAdminLayout({
    children,
}: {
    children: ReactNode;
}) {
    try {
        await requireAdmin();
    } catch (error) {
        if (error instanceof AuthenticationError) {
            redirect("/admin/login");
        }
        if (error instanceof AuthorizationError) {
            redirect("/");
        }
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
