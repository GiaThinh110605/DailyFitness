"use client";

import { Crown } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function PremiumPage() {
  return (
    <AppShell title="Gói Premium" backHref="/profile">
      <div className="rounded-2xl bg-gradient-to-br from-[#115239] to-[var(--forest-green)] text-white p-5 space-y-2 mb-4">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold">
          <Crown className="w-3.5 h-3.5" /> Giai đoạn P2
        </span>
        <h2 className="text-xl font-bold">Tập luyện thông minh hơn</h2>
        <p className="text-xs text-white/90">
          Danh sách gói và cổng thanh toán sẽ được nạp trực tiếp từ <code>GET /api/v1/subscription/plans</code> và{" "}
          <code>POST /api/v1/subscriptions/checkout</code> khi triển khai P2.
        </p>
      </div>
    </AppShell>
  );
}
