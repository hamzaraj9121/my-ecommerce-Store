"use client";

import Link from "next/link";
import { useEffect } from "react";
import Header from "@/components/Header";

export default function CustomerOrdersError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("Customer orders route error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-6 pb-16 pt-32 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
          Customer account
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-900">
          Unable to load your orders
        </h1>
        <p className="mt-3 max-w-md text-sm text-gray-500">
          Something went wrong while loading your order history. Please try
          again.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={unstable_retry}
            className="rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-gray-800"
          >
            Try again
          </button>
          <Link
            href="/account"
            className="rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:border-gray-500"
          >
            Back to account
          </Link>
        </div>
      </div>
    </main>
  );
}
