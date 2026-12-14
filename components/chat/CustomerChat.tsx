"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

const genericErrorMessage = "The assistant is busy right now. Please try again in a moment.";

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

export default function CustomerChat() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error, regenerate } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat/customer" }),
  });
  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages[messages.length - 1];
  const showError = Boolean(error) || (status === "ready" && lastMessage?.role === "user");

  return (
    <div className="flex h-[480px] w-80 flex-col rounded-xl border bg-white shadow-lg">
      <div className="border-b p-3 font-semibold">CLOTHIX Support</div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
        {messages.length === 0 && (
          <p className="text-gray-500">Hi! Ask me about products, sizes or prices.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "text-right" : ""}>
            <span
              className={`inline-block whitespace-pre-wrap rounded-lg px-3 py-2 ${
                m.role === "user" ? "bg-black text-white" : "bg-gray-100"
              }`}
            >
              {m.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null))}
            </span>
          </div>
        ))}
        {status === "submitted" && <p className="text-gray-400">Typing…</p>}
        {showError && (
          <div role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">
            {getErrorMessage(error)}
            <button type="button" onClick={() => regenerate()} className="ml-2 underline">
              Retry
            </button>
          </div>
        )}
      </div>

      <form
        className="flex gap-2 border-t p-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || busy) return;
          sendMessage({ text: input });
          setInput("");
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message…"
          maxLength={500}
          className="flex-1 rounded border px-2 py-1 text-sm"
        />
        <button disabled={busy} className="rounded bg-black px-3 text-sm text-white disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}