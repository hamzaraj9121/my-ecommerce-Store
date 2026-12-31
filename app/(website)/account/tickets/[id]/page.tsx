"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Header from "@/components/Header";

type Ticket = {
  id: string;
  ticketNumber: string;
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

export default function CustomerTicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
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
        const response = await fetch(`/api/account/tickets/${encodeURIComponent(id)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getResponseMessage(result) || "Unable to load this ticket."
          );
        }
        setTicket((result as { ticket: Ticket }).ticket);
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

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ticket || !reply.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch(`/api/account/tickets/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: reply }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          getResponseMessage(result) || "Unable to send your reply."
        );
      }
      setTicket((result as { ticket: Ticket }).ticket);
      setReply("");
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Unable to send your reply."
      );
    } finally {
      setSending(false);
    }
  }

  const canReply =
    ticket && ticket.status !== "resolved" && ticket.status !== "closed";

  return (
    <main className="min-h-screen bg-[#faf9f7]">
      <Header />
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Link
          href="/account/tickets"
          className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
        >
          ← Back to tickets
        </Link>
        {loading ? (
          <p className="mt-8 text-sm text-gray-500">Loading ticket...</p>
        ) : error && !ticket ? (
          <p role="alert" className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : ticket ? (
          <>
            <header className="mt-8 border-b border-gray-200 pb-6">
              <p className="font-mono text-xs font-semibold text-gray-500">
                {ticket.ticketNumber}
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-gray-900">
                {ticket.subject}
              </h1>
              <p className="mt-2 text-sm capitalize text-gray-500">
                {ticket.category.replaceAll("_", " ")} · {ticket.status.replaceAll("_", " ")}
              </p>
              {ticket.orderId ? (
                <p className="mt-2 text-sm text-gray-500">
                  Linked order: #{ticket.orderId.slice(-8).toUpperCase()}
                </p>
              ) : null}
            </header>

            {error ? (
              <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <section aria-label="Ticket conversation" className="mt-8 space-y-4">
              {ticket.messages.map((message, index) => (
                <article
                  key={`${message.createdAt}-${index}`}
                  className={`max-w-[90%] rounded-2xl border p-4 sm:max-w-[80%] ${
                    message.sender === "customer"
                      ? "ml-auto border-blue-100 bg-blue-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {message.sender === "customer" ? "You" : "CLOTHIX support"}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-800">
                    {message.text}
                  </p>
                  <time className="mt-3 block text-xs text-gray-400">
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                </article>
              ))}
            </section>

            {canReply ? (
              <form onSubmit={sendReply} className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <label htmlFor="ticket-reply" className="block text-sm font-semibold text-gray-900">
                  Reply to support
                </label>
                <textarea
                  id="ticket-reply"
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  maxLength={4000}
                  rows={4}
                  required
                  className="mt-3 w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  placeholder="Write your reply..."
                />
                <button
                  type="submit"
                  disabled={sending || !reply.trim()}
                  className="mt-3 min-h-11 rounded-lg bg-black px-5 py-2 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send reply"}
                </button>
              </form>
            ) : (
              <p className="mt-8 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600">
                This ticket is closed. Contact support chat if you need further help.
              </p>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
