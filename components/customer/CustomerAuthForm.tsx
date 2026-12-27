"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type AuthMode = "login" | "signup";

interface AuthResponse {
  user?: {
    role?: string;
  };
  message?: string;
}

function parseAuthResponse(value: unknown): AuthResponse | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const user =
    typeof record.user === "object" &&
    record.user !== null &&
    !Array.isArray(record.user)
      ? record.user as Record<string, unknown>
      : null;

  return {
    user:
      user && typeof user.role === "string"
        ? { role: user.role }
        : undefined,
    message:
      typeof record.message === "string" ? record.message : undefined,
  };
}

export default function CustomerAuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const endpoint =
        mode === "signup"
          ? "/api/auth/customer/signup"
          : "/api/auth/customer/login";
      const body =
        mode === "signup"
          ? { fullName, email, password }
          : { email, password };
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload: unknown = await response.json().catch(() => null);
      const result = parseAuthResponse(payload);

      if (!response.ok) {
        setError(result?.message || "Unable to continue. Please try again.");
        return;
      }

      if (result?.user?.role !== "customer") {
        setError("Unable to verify this customer account.");
        return;
      }

      router.replace("/account");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="grid grid-cols-2 rounded-lg bg-gray-100 p-1">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
            mode === "login"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500"
          }`}
        >
          Log in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError("");
          }}
          className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
            mode === "signup"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500"
          }`}
        >
          Sign up
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        {mode === "signup" ? (
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-gray-700">
              Full name
            </span>
            <input
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-3 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
            />
          </label>
        ) : null}

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-700">
            Email address
          </span>
          <input
            type="email"
            autoComplete="username"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3.5 py-3 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-700">
            Password
          </span>
          <input
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={12}
            maxLength={1024}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3.5 py-3 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
          />
          {mode === "signup" ? (
            <span className="mt-2 block text-xs text-gray-500">
              Use at least 12 characters.
            </span>
          ) : null}
        </label>

        {mode === "login" ? (
          <div className="-mt-2 text-right">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-gray-600 underline underline-offset-4 transition hover:text-gray-900"
            >
              Forgot password?
            </Link>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {isSubmitting
            ? "Please wait..."
            : mode === "signup"
              ? "Create account"
              : "Log in"}
        </button>
      </form>
    </section>
  );
}
