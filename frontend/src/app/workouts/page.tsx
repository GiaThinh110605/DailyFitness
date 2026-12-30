"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { BookOpen, Check, Play, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmModal } from "@/components/ConfirmModal";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import type { WorkoutPlan, WorkoutScheduleResponse, WorkoutSession } from "@/lib/types";

const DAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function WorkoutsHubPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"mine" | "templates" | "history">("mine");
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ type: "plan" | "session"; id: string; label: string } | null>(null);

  const scope = tab === "templates" ? "templates" : "mine";
  const {
    data: plans = [],
    error: plansErr,
    isLoading: plansLoading,
    mutate: mutatePlans,
  } = useSWR<WorkoutPlan[]>(`/workout-plans?scope=${scope}`);
  const {
    data: sessions = [],
    error: sessionsErr,
    isLoading: sessionsLoading,
    mutate: mutateSessions,
  } = useSWR<WorkoutSession[]>("/workout-sessions?limit=20");
  const { data: schedule = null, mutate: mutateSchedule } = useSWR<WorkoutScheduleResponse>("/workout-schedule");

  const loading = (plansLoading && plans.length === 0) || (sessionsLoading && sessions.length === 0);
  const error =
    actionError ||
    (plansErr instanceof Error ? plansErr.message : null) ||
    (sessionsErr instanceof Error ? sessionsErr.message : null);

  function loadData() {
    setActionError(null);
    void mutatePlans();
    void mutateSessions();
    void mutateSchedule();
  }

  async function handleDeletePlan(id: string) {
    try {
      await apiFetch(`/workout-plans/${id}`, { method: "DELETE" });
      await mutatePlans(
        plans.filter((p) => p.id !== id),
        { revalidate: false }
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể xóa kế hoạch");
    }
  }

  async function handleDeleteSession(id: string) {
    try {
      await apiFetch(`/workout-sessions/${id}`, { method: "DELETE" });
      await mutateSessions(
        sessions.filter((s) => s.id !== id),
        { revalidate: false }
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể xóa buổi tập");
    }
  }

  async function handleStartPlan(plan: WorkoutPlan) {
    const firstDay = plan.days[0];
    if (!firstDay || firstDay.exercises.length === 0) {
      router.push("/workouts/builder");
      return;
    }
    try {
      const session = await apiFetch<WorkoutSession>("/workout-sessions", {
        method: "POST",
        body: JSON.stringify({
          plan_id: plan.id,
          notes: plan.name,
          exercises: firstDay.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            target_sets: e.target_sets,
            target_reps: e.target_reps,
            sort_order: e.sort_order,
          })),
        }),
      });
      router.push(`/workouts/active/${session.id}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể bắt đầu buổi tập");
    }
  }

  const completedThisWeek = schedule?.days.filter((d) => d.status === "COMPLETED").length ?? 0;

  return (
    <AppShell
      title="Tập luyện"
      rightSlot={
        <Link
          href="/exercises"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--surface-low)] text-xs font-semibold"
        >
          <BookOpen className="w-3.5 h-3.5" /> Thư viện
        </Link>
      }
    >
      {/* Weekly Schedule Strip */}
      {schedule && (
        <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[var(--on-surface-variant)]">Lịch tuần này</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold font-mono-num">
              {completedThisWeek}/7 ngày
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {schedule.days.map((d, idx) => (
              <div key={d.date} className="flex flex-col items-center gap-1">
                <span className="text-[11px] font-semibold text-[var(--on-surface-variant)]">
                  {DAY_LABELS[idx]}
                </span>
                <span className="text-xs font-bold font-mono-num">{d.date.slice(8)}</span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                    d.status === "COMPLETED"
                      ? "bg-[var(--forest-green)] text-white"
                      : d.status === "IN_PROGRESS"
                        ? "bg-[var(--fresh-lime)] text-[var(--on-lime-container)]"
                        : "bg-[var(--surface-low)] text-[var(--outline)]"
                  }`}
                >
                  {d.status === "COMPLETED" ? <Check className="w-3.5 h-3.5" /> : "•"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-3 bg-[var(--surface-low)] p-1 rounded-full mb-4 text-xs font-semibold">
        {(
          [
            { key: "mine", label: "Kế hoạch" },
            { key: "templates", label: "Mẫu gợi ý" },
            { key: "history", label: "Lịch sử" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`py-2 rounded-full ${
              tab === t.key ? "bg-[var(--surface-lowest)] shadow-xs" : "text-[var(--on-surface-variant)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadData} />}

      {!loading && !error && tab !== "history" && (
        <div className="space-y-3">
          {plans.length === 0 ? (
            <EmptyState
              title="Chưa có kế hoạch nào"
              description="Hãy tạo kế hoạch hoặc buổi tập đầu tiên từ Thư viện bài tập."
              actionLabel="Tạo buổi tập"
              actionHref="/workouts/builder"
            />
          ) : (
            plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-base">{plan.name}</p>
                    {plan.description && (
                      <p className="text-xs text-[var(--forest-green)] mt-0.5">{plan.description}</p>
                    )}
                    <p className="text-xs text-[var(--on-surface-variant)] mt-0.5">
                      {plan.days.length} ngày • {plan.days.reduce((acc, d) => acc + d.exercises.length, 0)} bài tập
                    </p>
                  </div>
                  {tab === "mine" && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: "plan", id: plan.id, label: plan.name })}
                      className="p-2 rounded-full text-[var(--error)] hover:bg-[var(--error-container)]/40"
                      aria-label="Xóa kế hoạch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleStartPlan(plan)}
                  className="w-full py-2.5 rounded-full bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Tập ngay
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {!loading && !error && tab === "history" && (
        <div className="space-y-2.5">
          {sessions.length === 0 ? (
            <EmptyState
              title="Chưa có lịch sử buổi tập"
              description="Bắt đầu một buổi tập để theo dõi hiệp, mức tạ và Camera Coach."
            />
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 flex items-center justify-between gap-2"
              >
                <Link href={`/workouts/active/${s.id}`} className="min-w-0 flex-1">
                  <p className="font-bold text-sm truncate">{s.notes || "Buổi tập"}</p>
                  <p className="text-xs text-[var(--on-surface-variant)] mt-0.5">
                    {new Date(s.started_at).toLocaleDateString("vi-VN")} • {s.exercises.length} bài
                  </p>
                </Link>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] text-xs font-semibold">
                    {s.status}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({ type: "session", id: s.id, label: s.notes || "Buổi tập" })
                    }
                    aria-label="Xóa buổi tập"
                    className="p-2 rounded-full text-[var(--error)] hover:bg-[var(--error-container)]/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Link
        href="/workouts/builder"
        className="mt-5 w-full py-3 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
      >
        <Plus className="w-4 h-4" /> Tạo buổi tập mới
      </Link>

      <ConfirmModal
        open={!!confirmDelete}
        description={`Bạn có chắc muốn xóa "${confirmDelete?.label || ""}"? Hành động này không thể hoàn tác.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target.type === "plan") {
            await handleDeletePlan(target.id);
          } else {
            await handleDeleteSession(target.id);
          }
        }}
      />
    </AppShell>
  );
}
