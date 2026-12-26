"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

type ReturnRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "received"
  | "completed";

interface ReturnRequestSummary {
  id: string;
  orderId: string;
  type: "return" | "exchange";
  status: ReturnRequestStatus;
  createdAt: string | null;
  items: Array<{ quantity: number }>;
}

interface ReturnRequestsResponse {
  requests: ReturnRequestSummary[];
  pagination: {
    page: number;
    total: number;
    totalPages: number;
  };
}

const statusClasses: Record<ReturnRequestStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-sky-50 text-sky-700",
  rejected: "bg-rose-50 text-rose-700",
  received: "bg-violet-50 text-violet-700",
  completed: "bg-emerald-50 text-emerald-700",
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

export default function AdminReturnRequestsPage() {
  const [requests, setRequests] = useState<ReturnRequestSummary[]>([]);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (status) params.set("status", status);
      if (type) params.set("type", type);
      const response = await fetch(
        `/api/admin/return-requests?${params.toString()}`,
        { cache: "no-store" }
      );
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) || "Unable to load return requests."
        );
      }
      const data = result as ReturnRequestsResponse;
      setRequests(data.requests);
      setTotal(data.pagination.total);
      setTotalPages(Math.max(1, data.pagination.totalPages));
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Unable to load return requests."
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, type]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchRequests();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchRequests]);

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-4 py-8 text-slate-950 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">
              Admin workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Return & Exchange Requests
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Review customer requests and manage stock decisions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchRequests()}
            className="inline-flex items-center gap-2 self-start border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:border-slate-950 sm:self-auto"
          >
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            Refresh
          </button>
        </header>

        <section className="mt-8 border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
            <label className="text-sm font-medium text-slate-600">
              Status
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="ml-2 border border-slate-300 bg-white px-3 py-2"
              >
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="received">Received</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-600">
              Type
              <select
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setPage(1);
                }}
                className="ml-2 border border-slate-300 bg-white px-3 py-2"
              >
                <option value="">All</option>
                <option value="return">Return</option>
                <option value="exchange">Exchange</option>
              </select>
            </label>
            <p className="text-sm text-slate-500 sm:ml-auto">
              {total} request{total === 1 ? "" : "s"}
            </p>
          </div>

          {error ? (
            <p className="m-5 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}

          {loading ? (
            <div className="p-16 text-center text-sm text-slate-500">
              Loading requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="p-16 text-center text-sm text-slate-500">
              No return requests found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Request</th>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Items</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((request) => (
                    <tr key={request.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-mono text-xs">
                        #{request.id.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        #{request.orderId.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-5 py-4 capitalize">{request.type}</td>
                      <td className="px-5 py-4">
                        {request.items.reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-1 text-xs font-semibold capitalize ${statusClasses[request.status]}`}
                        >
                          {request.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {request.createdAt
                          ? new Date(request.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/returns/${request.id}`}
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
              className="border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
