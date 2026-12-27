"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/customer/reset-password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password }),
      });
      const payload: unknown = await response.json().catch(() => null);
      const result =
        typeof payload === "object" && payload !== null
          ? (payload as Record<string, unknown>)
          : null;

      if (!response.ok) {
        setError(
          typeof result?.message === "string"
            ? result.message
            : "Unable to reset your password. Please try again."
        );
        return;
      }

      setMessage("Your password has been reset. Redirecting to log in...");
      window.setTimeout(() => router.replace("/login"), 700);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="w-full rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-700">
            Email address
          </span>
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3.5 py-3 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-gray-700">
            New password
          </span>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={1024}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3.5 py-3 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10"
          />
          <span className="mt-2 block text-xs text-gray-500">
            Use at least 12 characters; passwords are limited to 72 UTF-8 bytes.
          </span>
        </label>

        {message ? (
          <p role="status" className="rounded-lg bg-green-50 px-3.5 py-3 text-sm text-green-800">
            {message}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting || !token}
          className="w-full rounded-lg bg-black px-4 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {isSubmitting ? "Please wait..." : "Reset password"}
        </button>
      </form>
    </section>
  );
}
