"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleLogout() {
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin",
            });

            if (!response.ok) {
                throw new Error("Unable to sign out. Please try again.");
            }

            router.replace("/admin/login");
            router.refresh();
        } catch {
            setError("Unable to sign out. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex items-center gap-3">
            {error ? (
                <span className="text-xs text-rose-700" role="status">
                    {error}
                </span>
            ) : null}
            <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {loading ? "Signing out..." : "Sign out"}
            </button>
        </div>
    );
}
