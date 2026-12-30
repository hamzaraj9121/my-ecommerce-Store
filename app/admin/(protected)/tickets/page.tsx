"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
} from "@/lib/supportTicketConstants";

type TicketSummary = {
  id: string;
  ticketNumber: string;
  name?: string;
  email?: string;
  category: string;
  subject: string;
  priority: string;
  status: string;
  createdAt: string | null;
};

type TicketListResponse = {
  tickets: TicketSummary[];
  pagination: {
    page: number;
    total: number;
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

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (status) params.set("status", status);
      if (category) params.set("category", category);
      if (priority) params.set("priority", priority);
      const response = await fetch(`/api/admin/tickets?${params.toString()}`, {
        cache: "no-store",
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) || "Unable to load support tickets."
        );
      }
      const data = result as TicketListResponse;
      setTickets(data.tickets);
      setTotal(data.pagination.total);
      setTotalPages(Math.max(1, data.pagination.totalPages));
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to load support tickets."
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, category, priority]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchTickets(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchTickets]);

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-4 py-8 text-slate-950 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">
              Admin workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Support tickets
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Review customer requests, reply, and manage ticket status.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchTickets()}
            className="inline-flex min-h-11 items-center gap-2 self-start border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:border-slate-950 sm:self-auto"
          >
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            Refresh
          </button>
        </header>

        <section className="mt-8 border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:flex-wrap sm:items-center">
            <label className="text-sm font-medium text-slate-600">
              Status
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="ml-2 min-h-10 border border-slate-300 bg-white px-3"
              >
                <option value="">All statuses</option>
                {SUPPORT_TICKET_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-600">
              Category
              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
                className="ml-2 min-h-10 border border-slate-300 bg-white px-3"
              >
                <option value="">All categories</option>
                {SUPPORT_TICKET_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-600">
              Priority
              <select
                value={priority}
                onChange={(event) => {
                  setPriority(event.target.value);
                  setPage(1);
                }}
                className="ml-2 min-h-10 border border-slate-300 bg-white px-3"
              >
                <option value="">All priorities</option>
                {SUPPORT_TICKET_PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm text-slate-500 sm:ml-auto">
              {total} ticket{total === 1 ? "" : "s"}
            </p>
          </div>

          {error ? (
            <p role="alert" className="m-5 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
          {loading ? (
            <div className="p-16 text-center text-sm text-slate-500">
              Loading tickets...
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-16 text-center text-sm text-slate-500">
              No support tickets found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Ticket</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-mono text-xs">
                        {ticket.ticketNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{ticket.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{ticket.email}</p>
                      </td>
                      <td className="max-w-64 px-5 py-4 font-medium">
                        <span className="line-clamp-2">{ticket.subject}</span>
                      </td>
                      <td className="px-5 py-4 capitalize">
                        {ticket.category.replaceAll("_", " ")}
                      </td>
                      <td className="px-5 py-4 capitalize">{ticket.priority}</td>
                      <td className="px-5 py-4 capitalize">
                        {ticket.status.replaceAll("_", " ")}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/tickets/${ticket.id}`}
                          className="font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Details →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="min-h-10 border border-slate-300 bg-white px-3 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="min-h-10 border border-slate-300 bg-white px-3 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
