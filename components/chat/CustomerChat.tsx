"use client";

import { MessageCircle, Mic, MicOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { usePathname } from "next/navigation";
import { useVoiceChat } from "@/components/chat/useVoiceChat";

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
  const [isOpen, setIsOpen] = useState(false);
  const isProductPage = usePathname().startsWith("/products/");
  const { messages, sendMessage, status, error, regenerate } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat/customer" }),
  });
  const voice = useVoiceChat({
    input,
    setInput,
    messages,
    status,
    isOpen,
  });
  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages[messages.length - 1];
  const showError = Boolean(error) || (status === "ready" && lastMessage?.role === "user");

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      {isOpen && (
        <section
          id="customer-chat-panel"
          aria-label="Customer support chat"
          className={`fixed right-4 z-50 flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl ${
            isProductPage ? "bottom-40 lg:bottom-20" : "bottom-20"
          }`}
          style={{
            width: "min(24rem, calc(100vw - 2rem))",
            height: isProductPage
              ? "min(30rem, calc(100dvh - 11rem))"
              : "min(30rem, calc(100dvh - 7rem))",
          }}
        >
          <div className="flex items-center justify-between border-b p-3 font-semibold">
            <span>CLOTHIX Support</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close customer support chat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {messages.length === 0 && (
              <p className="text-gray-500">
                Hi! Ask me about products, sizes or prices.
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "text-right" : ""}>
                <span
                  className={`inline-block whitespace-pre-wrap rounded-lg px-3 py-2 ${
                    m.role === "user" ? "bg-black text-white" : "bg-gray-100"
                  }`}
                >
                  {m.parts.map((p, i) =>
                    p.type === "text" ? <span key={i}>{p.text}</span> : null
                  )}
                </span>
              </div>
            ))}
            {status === "submitted" && (
              <p className="text-gray-400">Typing…</p>
            )}
            {showError && (
              <div
                role="alert"
                className="rounded bg-red-50 p-2 text-sm text-red-700"
              >
                {getErrorMessage(error)}
                <button
                  type="button"
                  onClick={() => regenerate()}
                  className="ml-2 underline"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          <form
            className="flex gap-2 border-t p-2"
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
              placeholder="Type a message…"
              maxLength={500}
              className="min-w-0 flex-1 rounded border px-2 py-2 text-sm"
            />
            {voice.isRecognitionSupported && (
              <button
                type="button"
                onClick={voice.toggleListening}
                aria-label={
                  voice.isListening ? "Stop voice input" : "Start voice input"
                }
                aria-pressed={voice.isListening}
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded ${
                  voice.isListening
                    ? "bg-red-100 text-red-700"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {voice.isListening ? (
                  <MicOff aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <Mic aria-hidden="true" className="h-5 w-5" />
                )}
              </button>
            )}
            <button
              disabled={busy}
              className="rounded bg-black px-3 text-sm text-white disabled:opacity-50"
            >
              Send
            </button>
          </form>
          {voice.isListening && (
            <p role="status" className="px-3 pt-2 text-xs text-indigo-700">
              Listening…
            </p>
          )}
          {voice.voiceError && (
            <p
              role="alert"
              className="mx-3 mt-2 rounded bg-red-50 p-2 text-xs text-red-700"
            >
              {voice.voiceError}
            </p>
          )}
          <label className="flex items-center gap-2 border-t px-3 py-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={voice.readRepliesAloud}
              disabled={!voice.isSpeechSupported}
              onChange={(event) =>
                voice.setReadRepliesAloud(event.target.checked)
              }
            />
            Read replies aloud
            {!voice.isSpeechSupported && " (not supported)"}
          </label>
        </section>
      )}

      <button
        type="button"
        aria-label={isOpen ? "Close customer support chat" : "Open customer support chat"}
        aria-expanded={isOpen}
        aria-controls={isOpen ? "customer-chat-panel" : undefined}
        onClick={() => setIsOpen((open) => !open)}
        className={`fixed right-4 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-xl transition hover:scale-105 hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
          isProductPage ? "bottom-24 lg:bottom-4" : "bottom-4"
        }`}
      >
        {isOpen ? (
          <X aria-hidden="true" className="h-6 w-6" />
        ) : (
          <MessageCircle aria-hidden="true" className="h-6 w-6" />
        )}
      </button>
    </>
  );
}