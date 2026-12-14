"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

const genericErrorMessage = "The admin assistant couldn't complete that request. Please try again.";

function getErrorMessage(error: Error | undefined) {
  if (!error) return genericErrorMessage;

  const responseBody =
    "responseBody" in error && typeof error.responseBody === "string"
      ? error.responseBody
      : error.message;

  try {
    const body: unknown = JSON.parse(responseBody);
    if (
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
    ) {
      return body.message;
    }
  } catch {
    return genericErrorMessage;
  }

  return genericErrorMessage;
}

export default function AdminChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error, regenerate } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat/admin" }),
  });
  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages[messages.length - 1];
  const showError = Boolean(error) || (status === "ready" && lastMessage?.role === "user");

  return (
    <div className="fixed bottom-4 right-4 z-[60]">
      {isOpen ? (
        <section className="mb-3 flex h-[32rem] max-h-[calc(100vh-7rem)] w-80 max-w-[calc(100vw-2rem)] flex-col rounded-xl border border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center justify-between border-b border-slate-200 p-3">
            <h2 className="font-semibold text-slate-900">Admin assistant</h2>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
              aria-label="Close admin assistant"
            >
              Close
            </button>
          </header>

          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {messages.length === 0 && (
              <p className="text-slate-500">
                Ask about orders, sales, inventory, products, or top sellers.
              </p>
            )}
            {messages.map((message) => (
              <div key={message.id} className={message.role === "user" ? "text-right" : ""}>
                <span
                  className={`inline-block whitespace-pre-wrap rounded-lg px-3 py-2 ${
                    message.role === "user"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-900"
                  }`}
                >
                  {message.parts.map((part, index) =>
                    part.type === "text" ? <span key={index}>{part.text}</span> : null
                  )}
                </span>
              </div>
            ))}
            {status === "submitted" && <p className="text-slate-400">Working…</p>}
            {showError && (
              <div role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">
                {getErrorMessage(error)}
                <button
                  type="button"
                  onClick={() => void regenerate()}
                  className="ml-2 underline"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          <form
            className="flex gap-2 border-t border-slate-200 p-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!input.trim() || busy) return;
              sendMessage({ text: input });
              setInput("");
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask an admin question…"
              maxLength={500}
              className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded bg-slate-900 px-3 text-sm text-white disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      ) : null}
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close admin assistant" : "Open admin assistant"}
        className="ml-auto flex h-12 items-center justify-center rounded-full bg-slate-900 px-5 text-sm font-semibold text-white shadow-lg hover:bg-slate-700"
      >
        {isOpen ? "Close assistant" : "Admin assistant"}
      </button>
    </div>
  );
}
