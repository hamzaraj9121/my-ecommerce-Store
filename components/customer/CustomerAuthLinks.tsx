"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { User } from "lucide-react";

type AuthStatus = "loading" | "guest" | "customer";

interface AuthResponse {
  user?: {
    role?: string;
  };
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
  };
}

export default function CustomerAuthLinks() {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
          credentials: "same-origin",
        });
        const payload: unknown = await response.json().catch(() => null);
        const result = parseAuthResponse(payload);
        if (!cancelled) {
          setStatus(
            response.ok && result?.user?.role === "customer"
              ? "customer"
              : "guest"
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Unable to check customer authentication:", error);
          setStatus("guest");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const response = await fetch("/api/auth/customer/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) {
        throw new Error("Unable to log out.");
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Customer logout failed:", error);
      setIsLoggingOut(false);
    }
  }

  if (status === "loading") {
    return (
      <span aria-label="Checking account" className="text-gray-800">
        <User size={21} strokeWidth={1.7} />
      </span>
    );
  }

  if (status === "guest") {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-800 transition hover:text-gray-500"
      >
        <User size={21} strokeWidth={1.7} />
        <span>Log in</span>
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm font-medium text-gray-800">
      <Link href="/account" className="transition hover:text-gray-500">
        My account
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="transition hover:text-gray-500 disabled:cursor-not-allowed disabled:text-gray-400"
      >
        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>
    </div>
  );
}
