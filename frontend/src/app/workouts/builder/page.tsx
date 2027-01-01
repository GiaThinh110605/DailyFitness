"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { mutate } from "swr";
import { Clock, GripVertical, Minus, Play, Plus, Search, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAppSettings } from "@/components/AppSettingsProvider";
import { ExerciseAnimation } from "@/components/ExerciseAnimation";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import { estimateExerciseKcal } from "@/lib/calories";
import type { ExerciseListResponse, ExerciseSummary, WorkoutPlan, WorkoutSession } from "@/lib/types";

interface DraftExercise {
  exercise: ExerciseSummary;
  target_sets: number;
  target_reps: number;
  target_weight_kg: number;
  rest_seconds: number;
}

const GOAL_TAGS = ["Tăng cơ", "Sức mạnh", "Đốt mỡ"] as const;
const BAR_COLORS = ["bg-[var(--forest-green)]", "bg-[var(--fresh-lime)]", "bg-[#4d6b18]", "bg-emerald-300"];

export default function WorkoutBuilderPage() {
  const router = useRouter();
  const { lang, trTerm } = useAppSettings();
  const [name, setName] = useState("Buổi tập mới");
  const [goalTag, setGoalTag] = useState<string>("Tăng cơ");
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<DraftExercise[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializedAddRef = useRef(false);

  const catalogKey = search.trim()
    ? `/exercises?q=${encodeURIComponent(search.trim())}&limit=100`
    : "/exercises?limit=100";

  const {
    data: exData,
    error: fetchError,
    isLoading,
    isValidating,
  } = useSWR<ExerciseListResponse>(catalogKey);
  const catalog = exData?.items ?? [];
  const loading = isLoading && catalog.length === 0;
  useEffect(() => {
    if (fetchError instanceof Error) {
      setError(fetchError.message);
    }
  }, [fetchError]);

  useEffect(() => {
    if (initializedAddRef.current || catalog.length === 0) return;
    initializedAddRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const addId = params.get("add");
    if (addId) {
      const found = catalog.find((x) => x.id === addId);
      if (found) {
        setSelected([
          { exercise: found, target_sets: 3, target_reps: 10, target_weight_kg: 0, rest_seconds: 60 },
        ]);
      }
    }
  }, [catalog]);

  function addExercise(ex: ExerciseSummary) {
    setSelected((prev) => [
      ...prev,
      { exercise: ex, target_sets: 3, target_reps: 10, target_weight_kg: 0, rest_seconds: 60 },
    ]);
    setPickerOpen(false);
  }

  function updateDraft(idx: number, patch: Partial<DraftExercise>) {
    setSelected((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function removeExercise(idx: number) {
    setSelected((prev) => prev.filter((_, i) => i !== idx));
  }

  // Dynamic duration & kcal estimate from real sets & reps
  const estimatedMinutes = useMemo(() => {
    const totalSec = selected.reduce(
      (sum, item) => sum + item.target_sets * (40 + item.rest_seconds),
      0
    );
    return Math.max(0, Math.round(totalSec / 60));
  }, [selected]);

  const totalEstimatedKcal = useMemo(() => {
    const total = selected.reduce(
      (sum, item) =>
        sum +
        estimateExerciseKcal(
          item.target_sets,
          item.target_reps,
          65,
          item.exercise.exercise_type,
          item.rest_seconds
        ),
      0
    );
    return Math.round(total);
  }, [selected]);

  // Dynamic muscle breakdown from selected exercises
  const muscleBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    let total = 0;
    for (const item of selected) {
      const m = item.exercise.primary_muscles?.[0] || item.exercise.exercise_type;
      counts[m] = (counts[m] || 0) + 1;
      total += 1;
    }
    if (total === 0) return [];
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([muscle, cnt]) => ({
        muscle,
        pct: Math.round((cnt / total) * 100),
      }));
  }, [selected]);

  async function savePlanOnly() {
    if (selected.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<WorkoutPlan>("/workout-plans", {
        method: "POST",
        body: JSON.stringify({
          name,
          plan_type: "USER_PLAN",
          description: goalTag,
          days: [
            {
              day_number: 1,
              name: "Ngày 1",
              exercises: selected.map((s, idx) => ({
                exercise_id: s.exercise.id,
                sort_order: idx + 1,
                target_sets: s.target_sets,
                target_reps: s.target_reps,
                target_weight_kg: s.target_weight_kg || undefined,
                rest_seconds: s.rest_seconds,
              })),
            },
          ],
        }),
      });
      void mutate("/workout-plans?scope=mine");
      void mutate("/workout-plans?scope=mine&limit=1");
      router.push("/workouts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu kế hoạch");
    } finally {
      setSubmitting(false);
    }
  }

  async function startSessionNow() {
    if (selected.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const savedPlan = await apiFetch<WorkoutPlan>("/workout-plans", {
        method: "POST",
        body: JSON.stringify({
          name,
          plan_type: "USER_PLAN",
          description: goalTag,
          days: [
            {
              day_number: 1,
              name: "Ngày 1",
              exercises: selected.map((s, idx) => ({
                exercise_id: s.exercise.id,
                sort_order: idx + 1,
                target_sets: s.target_sets,
                target_reps: s.target_reps,
                target_weight_kg: s.target_weight_kg || undefined,
                rest_seconds: s.rest_seconds,
              })),
            },
          ],
        }),
      });
      const session = await apiFetch<WorkoutSession>("/workout-sessions", {
        method: "POST",
        body: JSON.stringify({
          plan_id: savedPlan.id,
          notes: name,
          exercises: selected.map((s, idx) => ({
            exercise_id: s.exercise.id,
            sort_order: idx + 1,
            target_sets: s.target_sets,
            target_reps: s.target_reps,
            rest_seconds: s.rest_seconds,
          })),
        }),
      });
      void mutate("/workout-plans?scope=mine");
      void mutate("/workout-plans?scope=mine&limit=1");
      void mutate("/workout-sessions?limit=20");
      router.push(`/workouts/active/${session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể bắt đầu buổi tập");
    } finally {
      setSubmitting(false);
    }
  }

  const filteredCatalog = catalog.filter((ex) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return ex.name.toLowerCase().includes(q) || (ex.name_vi || "").toLowerCase().includes(q);
  });

  return (
    <AppShell
      title="Tạo buổi tập"
      backHref="/workouts"
      hideBottomNav
      rightSlot={
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold font-mono-num">
          <Clock className="w-3.5 h-3.5" /> {estimatedMinutes}p
        </span>
      }
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}

      {!loading && (
        <div className="space-y-4 pb-20">
          {/* Workout name + goal pills */}
          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
            <label className="block text-xs font-semibold text-[var(--on-surface-variant)]">Tên buổi tập</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm font-bold"
            />
            <div className="flex gap-2">
              {GOAL_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setGoalTag(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                    goalTag === tag
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Muscle breakdown */}
          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-sm">Nhóm cơ tác động</span>
              <span className="text-[var(--on-surface-variant)] font-mono-num">
                {selected.length} bài tập • ~{totalEstimatedKcal} kcal
              </span>
            </div>
            {muscleBreakdown.length > 0 ? (
              <>
                <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--surface-low)]">
                  {muscleBreakdown.map((m, i) => (
                    <div
                      key={m.muscle}
                      style={{ width: `${m.pct}%` }}
                      className={BAR_COLORS[i % BAR_COLORS.length]}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                  {muscleBreakdown.map((m, i) => (
                    <span key={m.muscle} className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} />
                      {m.muscle} {m.pct}%
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-[var(--on-surface-variant)]">Thêm bài tập để xem phân bổ nhóm cơ.</p>
            )}
          </div>

          {/* Selected exercise cards with -/+ steppers */}
          {selected.map((item, idx) => (
            <div
              key={`${item.exercise.id}-${idx}`}
              className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <GripVertical className="w-4 h-4 text-[var(--outline)] shrink-0" />
                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                  <ExerciseAnimation media={item.exercise.media || []} alt={item.exercise.name} className="w-12 h-12" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm truncate">
                    {lang === "vi" ? item.exercise.name_vi || item.exercise.name : item.exercise.name}
                  </p>
                  <p className="text-xs text-[var(--on-surface-variant)] truncate">
                    {item.exercise.primary_muscles?.[0] || item.exercise.exercise_type}
                    {item.exercise.equipment_names?.[0] ? ` • ${item.exercise.equipment_names[0]}` : ""}
                    {" • "}
                    <span className="font-mono-num text-[var(--forest-green)] font-semibold">
                      ~{Math.round(estimateExerciseKcal(item.target_sets, item.target_reps, 65, item.exercise.exercise_type, item.rest_seconds))} kcal
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeExercise(idx)}
                  aria-label="Xóa bài"
                  className="p-1.5 rounded-full bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <StepperCell
                  label="Hiệp"
                  value={item.target_sets}
                  onDec={() => updateDraft(idx, { target_sets: Math.max(1, item.target_sets - 1) })}
                  onInc={() => updateDraft(idx, { target_sets: Math.min(20, item.target_sets + 1) })}
                />
                <StepperCell
                  label="Lần"
                  value={item.target_reps}
                  onDec={() => updateDraft(idx, { target_reps: Math.max(1, item.target_reps - 1) })}
                  onInc={() => updateDraft(idx, { target_reps: Math.min(100, item.target_reps + 1) })}
                />
                <StepperCell
                  label="Tạ"
                  suffix="kg"
                  highlight
                  value={item.target_weight_kg}
                  onDec={() => updateDraft(idx, { target_weight_kg: Math.max(0, item.target_weight_kg - 2.5) })}
                  onInc={() => updateDraft(idx, { target_weight_kg: item.target_weight_kg + 2.5 })}
                />
                <StepperCell
                  label="Nghỉ"
                  suffix="s"
                  value={item.rest_seconds}
                  onDec={() => updateDraft(idx, { rest_seconds: Math.max(0, item.rest_seconds - 15) })}
                  onInc={() => updateDraft(idx, { rest_seconds: Math.min(300, item.rest_seconds + 15) })}
                />
              </div>
            </div>
          ))}

          {/* Dashed Add Exercise button */}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="w-full py-3.5 rounded-2xl border-2 border-dashed border-[var(--forest-green)]/50 text-[var(--primary)] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[var(--primary-container)]/20"
          >
            <Plus className="w-4 h-4" /> Thêm bài tập
          </button>
        </div>
      )}

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-[var(--surface-lowest)] border-t border-[var(--outline-variant)] px-4 py-3 grid grid-cols-[100px_1fr] gap-2.5 z-20">
        <button
          type="button"
          disabled={submitting || selected.length === 0}
          onClick={savePlanOnly}
          className="py-3 rounded-full bg-[var(--surface-low)] text-sm font-semibold disabled:opacity-50"
        >
          Lưu
        </button>
        <button
          type="button"
          disabled={submitting || selected.length === 0}
          onClick={startSessionNow}
          className="py-3 rounded-full bg-[var(--primary)] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Play className="w-4 h-4" /> Bắt đầu tập
        </button>
      </div>

      {/* Exercise Picker Drawer */}
      {pickerOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 flex justify-center items-end">
          <div className="w-full max-w-[430px] bg-[var(--surface-lowest)] rounded-t-3xl p-4 max-h-[80vh] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Chọn bài tập từ thư viện</h3>
              <button type="button" onClick={() => setPickerOpen(false)} className="p-1.5 rounded-full bg-[var(--surface-low)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--outline)] absolute left-3 top-2.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm bài tập..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
              />
            </div>
            <div className="overflow-y-auto space-y-2 flex-1">
              {filteredCatalog.length === 0 ? (
                <p className="text-center text-xs text-[var(--on-surface-variant)] py-6">
                  {isValidating ? "Đang tìm bài tập..." : "Không tìm thấy bài tập phù hợp."}
                </p>
              ) : (
                filteredCatalog.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => addExercise(ex)}
                    className="w-full text-left rounded-xl bg-[var(--surface-low)] p-2.5 flex items-center gap-3 hover:bg-[var(--primary-container)]/40"
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                      <ExerciseAnimation media={ex.media || []} alt={ex.name} className="w-10 h-10" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs truncate">
                        {lang === "vi" ? ex.name_vi || ex.name : ex.name}
                      </p>
                      <p className="text-[11px] text-[var(--on-surface-variant)]">
                        {trTerm(ex.primary_muscles?.[0] || ex.exercise_type)} • {trTerm(ex.difficulty)}
                      </p>
                    </div>
                    <Plus className="w-4 h-4 text-[var(--primary)] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function StepperCell({
  label,
  value,
  suffix = "",
  highlight,
  onDec,
  onInc,
}: {
  label: string;
  value: number;
  suffix?: string;
  highlight?: boolean;
  onDec: () => void;
  onInc: () => void;
}) {
  return (
    <div className="rounded-xl bg-[var(--surface-low)] p-1.5 text-center">
      <p className="text-[10px] text-[var(--on-surface-variant)] mb-1">{label}</p>
      <div className="flex items-center justify-between gap-0.5">
        <button
          type="button"
          onClick={onDec}
          className="w-5 h-5 rounded-full bg-[var(--surface-lowest)] flex items-center justify-center"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className={`text-xs font-bold font-mono-num ${highlight ? "text-[var(--primary)]" : ""}`}>
          {value}
          {suffix}
        </span>
        <button
          type="button"
          onClick={onInc}
          className="w-5 h-5 rounded-full bg-[var(--surface-lowest)] flex items-center justify-center"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
