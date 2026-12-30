"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";

type TicketSummary = {
  id: string;
  ticketNumber: string;
  category: string;
  subject: string;
  priority: string;
  status: string;
  latestReply: {
    sender: string;
    text: string;
    createdAt: string;
  } | null;
  createdAt: string | null;
  updatedAt: string | null;
};

type TicketListResponse = {
  tickets: TicketSummary[];
  pagination: {
    page: number;
    totalPages: number;
  };
};

function getResponseMessage(value: unknown): string | null {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }
  return null;
}

function statusClass(status: string): string {
  if (status === "resolved" || status === "closed") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (status === "waiting_customer") return "bg-amber-50 text-amber-700";
  if (status === "in_progress") return "bg-blue-50 text-blue-700";
  return "bg-slate-100 text-slate-700";
}

export default function CustomerTicketsPage() {
  const [data, setData] = useState<TicketListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadTickets() {
      try {
        const response = await fetch(
          `/api/account/tickets?page=${page}&limit=20`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getResponseMessage(result) || "Unable to load your tickets."
          );
        }
        setData(result as TicketListResponse);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load your tickets."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadTickets();
    return () => controller.abort();
  }, [page]);

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Link
          href="/account"
          className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
        >
          ← Back to account
        </Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-gray-500">
          Customer account
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-gray-900">
          Support tickets
        </h1>
        <p className="mt-3 text-sm text-gray-500">
          Follow up on your support requests and read the latest replies.
        </p>

        {error ? (
          <p role="alert" className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {loading ? (
          <p className="mt-8 text-sm text-gray-500">Loading tickets...</p>
        ) : data?.tickets.length ? (
          <div className="mt-8 space-y-4">
            {data.tickets.map((ticket) => (
              <article
                key={ticket.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-gray-500">
                      {ticket.ticketNumber}
                    </p>
                    <h2 className="mt-2 text-lg font-semibold text-gray-900">
                      {ticket.subject}
                    </h2>
                    <p className="mt-2 text-sm capitalize text-gray-500">
                      {ticket.category.replaceAll("_", " ")} · {ticket.priority} priority
                    </p>
                  </div>
                  <span
                    className={`inline-flex self-start rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(ticket.status)}`}
                  >
                    {ticket.status.replaceAll("_", " ")}
                  </span>
                </div>
                {ticket.latestReply ? (
                  <p className="mt-4 line-clamp-2 text-sm text-gray-600">
                    Latest {ticket.latestReply.sender} reply: {ticket.latestReply.text}
                  </p>
                ) : null}
                <Link
                  href={`/account/tickets/${ticket.id}`}
                  className="mt-5 inline-flex min-h-11 items-center font-semibold text-blue-600 hover:text-blue-800"
                >
                  View conversation →
                </Link>
              </article>
            ))}
          </div>
        ) : !error ? (
          <section className="mt-8 rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              No support tickets yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Contact us through the support chat if you need help.
            </p>
          </section>
        ) : null}
        {data && data.pagination.totalPages > 1 ? (
          <nav
            aria-label="Support ticket pagination"
            className="mt-8 flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3"
          >
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="min-h-11 px-2 text-sm font-semibold text-gray-700 disabled:text-gray-300"
            >
              ← Previous
            </button>
            <span className="text-sm text-gray-500">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= data.pagination.totalPages || loading}
              onClick={() =>
                setPage((current) =>
                  Math.min(data.pagination.totalPages, current + 1)
                )
              }
              className="min-h-11 px-2 text-sm font-semibold text-gray-700 disabled:text-gray-300"
            >
              Next →
            </button>
          </nav>
        ) : null}
      </div>
    </main>
  );
}
