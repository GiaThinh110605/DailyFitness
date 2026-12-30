"use client";

import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";

export function LoadingState({ label = "Đang tải dữ liệu..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-[var(--on-surface-variant)] gap-2">
      <Loader2 className="w-6 h-6 animate-spin text-[var(--forest-green)]" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const isAuth =
    message.toLowerCase().includes("đăng nhập") || message.toLowerCase().includes("token");
  if (isAuth) {
    return null;
  }
  return (
    <div className="rounded-2xl bg-[var(--error-container)]/50 border border-[var(--error)]/20 p-4 flex flex-col gap-3">
      <div className="flex items-start gap-2.5 text-[var(--error)]">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="text-sm font-medium">{message}</p>
      </div>
      {onRetry && (
        <div className="flex gap-2">
          <button
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold"
          >
            Thử lại
          </button>
        </div>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-5 text-center space-y-2">
      <p className="text-sm font-semibold text-[var(--on-surface)]">{title}</p>
      <p className="text-xs text-[var(--on-surface-variant)]">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-block mt-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
