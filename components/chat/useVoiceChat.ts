"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const VOICE_LANGUAGE = "en-US";

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult extends ArrayLike<RecognitionAlternative> {
  isFinal: boolean;
}

interface RecognitionResultEvent extends Event {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface RecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface VoiceMessage {
  id: string;
  role: string;
  parts: readonly { type: string; text?: string }[];
}

interface UseVoiceChatOptions {
  input: string;
  setInput: (input: string) => void;
  messages: readonly VoiceMessage[];
  status: string;
  isOpen: boolean;
}

export function cleanSpeechText(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "")
    .replace(/^```[^\n]*\n?|```$/gm, "")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/^[ \t]{0,3}>[ \t]?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_`~>|]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getRecognitionConstructor():
  | SpeechRecognitionConstructor
  | undefined {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as SpeechRecognitionWindow;
  return (
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
  );
}

export function useVoiceChat({
  input,
  setInput,
  messages,
  status,
  isOpen,
}: UseVoiceChatOptions) {
  const [isRecognitionSupported, setIsRecognitionSupported] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [readRepliesAloud, setReadRepliesAloud] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputPrefixRef = useRef("");
  const finalTranscriptRef = useRef("");
  const previousStatusRef = useRef(status);
  const lastSpokenMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsRecognitionSupported(Boolean(getRecognitionConstructor()));
      setIsSpeechSupported(
        "speechSynthesis" in window &&
          typeof SpeechSynthesisUtterance !== "undefined"
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopRecognition = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.stop();
    } catch {
      recognitionRef.current = null;
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (recognitionRef.current) {
      stopRecognition();
      setIsListening(false);
      return;
    }

    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      setIsRecognitionSupported(false);
      return;
    }

    stopSpeech();
    setVoiceError("");
    inputPrefixRef.current = input.trim() ? `${input.trim()} ` : "";
    finalTranscriptRef.current = "";

    const recognition = new Recognition();
    recognition.lang = VOICE_LANGUAGE;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let interimTranscript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalTranscriptRef.current += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      setInput(
        `${inputPrefixRef.current}${finalTranscriptRef.current}${interimTranscript}`
      );
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      setVoiceError(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission was denied. Allow microphone access in your browser settings and try again."
          : "Voice input failed. Check your microphone and try again."
      );
    };
    recognition.onend = () => {
      setIsListening(false);
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceError("Voice input could not start. Try again.");
    }
  }, [input, setInput, stopRecognition, stopSpeech]);

  useEffect(() => {
    if (!isOpen) {
      stopRecognition();
      stopSpeech();
    }
  }, [isOpen, stopRecognition, stopSpeech]);

  useEffect(
    () => () => {
      stopRecognition();
      stopSpeech();
    },
    [stopRecognition, stopSpeech]
  );

  useEffect(() => {
    const previousStatus = previousStatusRef.current;
    previousStatusRef.current = status;
    if (
      !isOpen ||
      !isSpeechSupported ||
      !readRepliesAloud ||
      status !== "ready" ||
      (previousStatus !== "streaming" && previousStatus !== "submitted")
    ) {
      if (!readRepliesAloud || !isOpen) stopSpeech();
      return;
    }

    const latestMessage = messages[messages.length - 1];
    if (
      !latestMessage ||
      latestMessage.role !== "assistant" ||
      latestMessage.id === lastSpokenMessageIdRef.current
    ) {
      return;
    }

    const reply = cleanSpeechText(
      latestMessage.parts
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text)
        .join("\n")
    );
    if (!reply) return;

    lastSpokenMessageIdRef.current = latestMessage.id;
    const utterance = new SpeechSynthesisUtterance(reply);
    utterance.lang = VOICE_LANGUAGE;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [isOpen, isSpeechSupported, messages, readRepliesAloud, status, stopSpeech]);

  return {
    isListening,
    isRecognitionSupported,
    isSpeechSupported,
    readRepliesAloud,
    setReadRepliesAloud,
    voiceError,
    toggleListening,
  };
}
