"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Play, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmModal } from "@/components/ConfirmModal";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import type { WorkoutPlan, WorkoutScheduleResponse, WorkoutSession } from "@/lib/types";

const DAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getWeekRange(anchor: Date): { from: string; to: string; label: string; leadingEmpty: number } {
  const dayIdx = (anchor.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - dayIdx);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return {
    from: toIsoDate(start),
    to: toIsoDate(end),
    label: `${String(start.getDate()).padStart(2, "0")}/${String(start.getMonth() + 1).padStart(2, "0")} - ${String(end.getDate()).padStart(2, "0")}/${String(end.getMonth() + 1).padStart(2, "0")}`,
    leadingEmpty: 0,
  };
}

function getMonthRange(anchor: Date): { from: string; to: string; label: string; leadingEmpty: number } {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const leadingEmpty = (start.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
  return {
    from: toIsoDate(start),
    to: toIsoDate(end),
    label: `Tháng ${start.getMonth() + 1}/${start.getFullYear()}`,
    leadingEmpty,
  };
}

export default function WorkoutsHubPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"mine" | "templates" | "history">("mine");
  const [scheduleMode, setScheduleMode] = useState<"week" | "month">("week");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ type: "plan" | "session"; id: string; label: string } | null>(null);

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const scheduleRange = useMemo(
    () => (scheduleMode === "week" ? getWeekRange(anchorDate) : getMonthRange(anchorDate)),
    [scheduleMode, anchorDate]
  );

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
  const anchorYear = anchorDate.getFullYear();
  const { data: schedule = null, mutate: mutateSchedule } = useSWR<WorkoutScheduleResponse>(
    `/workout-schedule?from=${scheduleRange.from}&to=${scheduleRange.to}`
  );
  const { data: yearSchedule = null, mutate: mutateYearSchedule } = useSWR<WorkoutScheduleResponse>(
    `/workout-schedule?from=${anchorYear}-01-01&to=${anchorYear}-12-31`
  );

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
    void mutateYearSchedule();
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

  const completedCount = schedule?.days.filter((d) => d.status === "COMPLETED").length ?? 0;
  const totalDaysInView = schedule?.days.length ?? (scheduleMode === "week" ? 7 : 30);
  const completedThisYear = yearSchedule?.days.filter((d) => d.status === "COMPLETED").length ?? 0;

  function shiftSchedule(delta: number) {
    setAnchorDate((prev) =>
      scheduleMode === "week"
        ? new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta * 7)
        : new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  }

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
      {/* Weekly / Monthly Schedule Card */}
      <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--primary)]" />
            <span className="text-xs font-semibold text-[var(--on-surface)]">{scheduleRange.label}</span>
            <div className="inline-flex items-center gap-0.5 ml-1">
              <button
                type="button"
                onClick={() => shiftSchedule(-1)}
                aria-label={scheduleMode === "week" ? "Tuần trước" : "Tháng trước"}
                className="p-1 rounded-lg hover:bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(new Date())}
                className="px-2 py-0.5 rounded-lg hover:bg-[var(--surface-low)] text-[11px] font-semibold text-[var(--primary)]"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => shiftSchedule(1)}
                aria-label={scheduleMode === "week" ? "Tuần sau" : "Tháng sau"}
                className="p-1 rounded-lg hover:bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full bg-[var(--surface-low)] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setScheduleMode("week")}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  scheduleMode === "week"
                    ? "bg-[var(--surface-lowest)] text-[var(--on-surface)] shadow-sm"
                    : "text-[var(--on-surface-variant)]"
                }`}
              >
                Tuần
              </button>
              <button
                type="button"
                onClick={() => setScheduleMode("month")}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  scheduleMode === "month"
                    ? "bg-[var(--surface-lowest)] text-[var(--on-surface)] shadow-sm"
                    : "text-[var(--on-surface-variant)]"
                }`}
              >
                Tháng
              </button>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold font-mono-num">
              {completedCount}/{totalDaysInView} ngày
            </span>
            <button
              type="button"
              onClick={() => setTab("history")}
              title={`Tổng số ngày đã tập trong năm ${anchorYear}`}
              className="px-2.5 py-0.5 rounded-full bg-[var(--surface-low)] hover:bg-[var(--surface-high)] border border-[var(--outline-variant)] text-[var(--on-surface)] text-xs font-bold font-mono-num transition-colors"
            >
              Năm {anchorYear}: {completedThisYear} ngày
            </button>
          </div>
        </div>

        {scheduleMode === "week" ? (
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {(schedule?.days ?? []).map((d, idx) => {
              const isToday = d.date === todayIso;
              return (
                <div
                  key={d.date}
                  className={`flex flex-col items-center gap-1 py-1.5 rounded-xl ${
                    isToday ? "bg-[var(--primary)]/10 ring-1 ring-[var(--primary)]/40" : ""
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[var(--on-surface-variant)]">
                    {DAY_LABELS[idx]}
                  </span>
                  <span className={`text-xs font-bold font-mono-num ${isToday ? "text-[var(--primary)]" : ""}`}>
                    {d.date.slice(8)}
                  </span>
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
              );
            })}
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {DAY_LABELS.map((label) => (
                <span key={label} className="text-[11px] font-semibold text-[var(--on-surface-variant)] py-1">
                  {label}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: scheduleRange.leadingEmpty }).map((_, i) => (
                <div key={`empty-${i}`} className="h-11" />
              ))}
              {(schedule?.days ?? []).map((d) => {
                const isToday = d.date === todayIso;
                return (
                  <div
                    key={d.date}
                    className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 ${
                      isToday
                        ? "bg-[var(--primary)]/12 ring-1 ring-[var(--primary)]/50"
                        : "bg-[var(--surface-low)]/50"
                    }`}
                  >
                    <span className={`text-[11px] font-bold font-mono-num ${isToday ? "text-[var(--primary)]" : ""}`}>
                      {Number(d.date.slice(8))}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] ${
                        d.status === "COMPLETED"
                          ? "bg-[var(--forest-green)] text-white"
                          : d.status === "IN_PROGRESS"
                            ? "bg-[var(--fresh-lime)] text-[var(--on-lime-container)]"
                            : "bg-[var(--surface-low)] text-[var(--outline)]"
                      }`}
                    >
                      {d.status === "COMPLETED" ? <Check className="w-2.5 h-2.5" /> : "•"}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-3 pt-2 border-t border-[var(--outline-variant)]/50 text-[11px] text-[var(--on-surface-variant)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[var(--forest-green)] inline-flex items-center justify-center text-white">
                  <Check className="w-2 h-2" />
                </span>
                Hoàn thành
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[var(--fresh-lime)] inline-block" />
                Đang tập
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[var(--surface-low)] border border-[var(--outline-variant)] inline-block" />
                Chưa tập
              </span>
            </div>
          </div>
        )}
      </div>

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
