"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface LoginResponse {
    user?: {
        role?: string;
    };
    message?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseLoginResponse(value: unknown): LoginResponse | null {
    if (!isRecord(value)) {
        return null;
    }

    const user = isRecord(value.user) && typeof value.user.role === "string"
        ? { role: value.user.role }
        : undefined;

    return {
        user,
        message: typeof value.message === "string" ? value.message : undefined,
    };
}

export default function AdminLoginForm() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [redirectingCustomer, setRedirectingCustomer] = useState(false);

    useEffect(() => {
        if (!redirectingCustomer) {
            return;
        }

        const timer = window.setTimeout(() => router.replace("/"), 1500);
        return () => window.clearTimeout(timer);
    }, [redirectingCustomer, router]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setNotice("");
        setLoading(true);

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            const payload: unknown = await response.json().catch(() => null);
            const result = parseLoginResponse(payload);

            if (!response.ok) {
                setError(result?.message || "Unable to sign in. Check your details and try again.");
                return;
            }

            if (result?.user?.role === "admin") {
                router.replace("/admin/dashboard");
                router.refresh();
                return;
            }

            if (result?.user?.role === "customer") {
                setNotice("This is a customer account. Taking you to the store...");
                setRedirectingCustomer(true);
                return;
            }

            setError("Unable to verify this account. Please try again.");
        } catch {
            setError("Unable to sign in right now. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
            <div className="w-full max-w-md">
                <div className="mb-8 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300">
                        Store administration
                    </p>
                    <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
                        Admin sign in
                    </h1>
                    <p className="mt-2 text-sm text-slate-400">
                        Use your authorized account to continue.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-2xl border border-white/10 bg-white p-6 shadow-2xl shadow-black/20 sm:p-8"
                >
                    <div>
                        <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-700">
                            Email address
                        </label>
                        <input
                            id="admin-email"
                            type="email"
                            name="email"
                            autoComplete="username"
                            required
                            maxLength={254}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                            placeholder="admin@example.com"
                        />
                    </div>
                    

                    <div>
                        <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-slate-700">
                            Password
                        </label>
                        <input
                            id="admin-password"
                            type="password"
                            name="password"
                            autoComplete="current-password"
                            required
                            maxLength={1024}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                            placeholder="Enter your password"
                        />
                    </div>

                    {error ? (
                        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700" role="alert">
                            {error}
                        </p>
                    ) : null}
                    {notice ? (
                        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800" role="status">
                            {notice}
                        </p>
                    ) : null}

                    <button
                        type="submit"
                        disabled={loading || redirectingCustomer}
                        className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                </form>

                <p className="mt-6 text-center text-xs text-slate-500">
                    Access is restricted to accounts with the admin role.
                </p>
            </div>
        </main>
    );
}
