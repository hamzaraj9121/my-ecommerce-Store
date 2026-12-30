"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  SUPPORT_TICKET_PRIORITIES,
  SUPPORT_TICKET_STATUSES,
} from "@/lib/supportTicketConstants";

type Ticket = {
  id: string;
  ticketNumber: string;
  userId: string | null;
  name: string;
  email: string;
  orderId: string | null;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  messages: Array<{
    sender: "customer" | "admin";
    text: string;
    createdAt: string;
  }>;
  createdAt: string | null;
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

export default function AdminTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void params.then((value) => setId(value.id));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    async function loadTicket() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/admin/tickets/${encodeURIComponent(id)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getResponseMessage(result) || "Unable to load this ticket."
          );
        }
        const loaded = (result as { ticket: Ticket }).ticket;
        setTicket(loaded);
        setStatus(loaded.status);
        setPriority(loaded.priority);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load this ticket."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadTicket();
    return () => controller.abort();
  }, [id]);

  async function saveUpdates() {
    if (!ticket || saving) return;
    const message = reply.trim();
    if (
      !message &&
      status === ticket.status &&
      priority === ticket.priority
    ) {
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(message ? { message } : {}),
          status,
          priority,
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) || "Unable to update this ticket."
        );
      }
      const updated = (result as { ticket: Ticket }).ticket;
      setTicket(updated);
      setStatus(updated.status);
      setPriority(updated.priority);
      setReply("");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update this ticket."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f7f9] px-4 py-8 text-slate-950 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin/tickets"
          className="text-sm font-semibold text-indigo-600"
        >
          ← Back to tickets
        </Link>
        {loading ? (
          <p className="mt-8 text-sm text-slate-500">Loading ticket...</p>
        ) : !ticket ? (
          <p role="alert" className="mt-6 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error || "Ticket not found."}
          </p>
        ) : (
          <>
            <header className="mt-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">
                  Support ticket
                </p>
                <h1 className="mt-2 font-mono text-2xl font-semibold">
                  {ticket.ticketNumber}
                </h1>
                <p className="mt-2 text-sm text-slate-500">{ticket.subject}</p>
              </div>
              <span className="inline-flex self-start rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold capitalize">
                {ticket.status.replaceAll("_", " ")}
              </span>
            </header>

            {error ? (
              <p role="alert" className="mt-5 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </p>
            ) : null}

            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-6">
                <section className="border border-slate-200 bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-semibold">Conversation</h2>
                  <div className="mt-5 space-y-4">
                    {ticket.messages.map((message, index) => (
                      <article
                        key={`${message.createdAt}-${index}`}
                        className={`rounded-xl border p-4 ${
                          message.sender === "admin"
                            ? "border-indigo-100 bg-indigo-50"
                            : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            {message.sender === "admin"
                              ? "Admin reply"
                              : "Customer"}
                          </p>
                          <time className="text-xs text-slate-400">
                            {new Date(message.createdAt).toLocaleString()}
                          </time>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">
                          {message.text}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="border border-slate-200 bg-white p-5 sm:p-6">
                  <h2 className="text-lg font-semibold">Reply to customer</h2>
                  <label htmlFor="admin-ticket-reply" className="sr-only">
                    Reply message
                  </label>
                  <textarea
                    id="admin-ticket-reply"
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    maxLength={4000}
                    rows={4}
                    className="mt-4 w-full resize-y border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-600"
                    placeholder="Write a reply..."
                  />
                </section>
              </div>

              <aside className="space-y-6">
                <section className="border border-slate-200 bg-white p-5">
                  <h2 className="text-lg font-semibold">Customer</h2>
                  <p className="mt-4 font-medium">{ticket.name}</p>
                  <p className="mt-1 break-all text-sm text-slate-600">
                    {ticket.email}
                  </p>
                  <p className="mt-4 text-sm capitalize text-slate-500">
                    Category: {ticket.category.replaceAll("_", " ")}
                  </p>
                  {ticket.orderId ? (
                    <p className="mt-2 font-mono text-xs text-slate-500">
                      Order #{ticket.orderId.slice(-8).toUpperCase()}
                    </p>
                  ) : null}
                </section>

                <section className="space-y-4 border border-slate-200 bg-white p-5">
                  <h2 className="text-lg font-semibold">Ticket settings</h2>
                  <label className="block text-sm font-medium text-slate-600">
                    Status
                    <select
                      value={status}
                      onChange={(event) => setStatus(event.target.value)}
                      className="mt-2 min-h-11 w-full border border-slate-300 bg-white px-3"
                    >
                      {SUPPORT_TICKET_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {value.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-600">
                    Priority
                    <select
                      value={priority}
                      onChange={(event) => setPriority(event.target.value)}
                      className="mt-2 min-h-11 w-full border border-slate-300 bg-white px-3"
                    >
                      {SUPPORT_TICKET_PRIORITIES.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => void saveUpdates()}
                    disabled={
                      saving ||
                      (!reply.trim() &&
                        status === ticket.status &&
                        priority === ticket.priority)
                    }
                    className="min-h-11 w-full bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save ticket"}
                  </button>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
