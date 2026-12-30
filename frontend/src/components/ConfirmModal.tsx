"use client";

import { AlertTriangle } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  title?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title = "Xác nhận xóa",
  description,
  confirmLabel = "Xóa",
  cancelLabel = "Hủy",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/55 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[340px] rounded-3xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-5 space-y-4 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-full bg-[var(--error-container)] text-[var(--error)] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-bold text-base text-[var(--on-surface)]">{title}</h3>
            <p className="text-xs text-[var(--on-surface-variant)] mt-1">{description}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 rounded-full bg-[var(--surface-low)] text-sm font-semibold text-[var(--on-surface)]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="py-2.5 rounded-full bg-[var(--error)] text-white text-sm font-semibold"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
