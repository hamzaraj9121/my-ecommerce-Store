"use client";

import Link from "next/link";
import Header from "@/components/Header";

export default function CustomerReturnError({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-6 pb-16 pt-32 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
          CLOTHIX
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-900">
          Unable to load return options
        </h1>
        <p className="mt-3 text-sm text-gray-500">
          Please try again or return to your order.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={unstable_retry}
            className="rounded-lg bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wider text-white"
          >
            Try again
          </button>
          <Link
            href="/account/orders"
            className="rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700"
          >
            Back to orders
          </Link>
        </div>
      </div>
    </main>
  );
}
