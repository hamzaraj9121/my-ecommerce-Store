"use client";

import React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { ToastType } from "./types";

interface ToastNotificationProps {
  toast: ToastType | null;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ toast }) => {
  if (!toast) return null;

  return (
    <div
      className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl backdrop-blur-md border transition-all animate-bounce ${
        toast.type === "success"
          ? "bg-emerald-950/90 border-emerald-500/50 text-emerald-200"
          : "bg-rose-950/90 border-rose-500/50 text-rose-200"
      }`}
    >
      {toast.type === "success" ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
      ) : (
        <AlertCircle className="w-5 h-5 text-rose-400" />
      )}
      <span className="font-medium text-sm">{toast.message}</span>
    </div>
  );
};
