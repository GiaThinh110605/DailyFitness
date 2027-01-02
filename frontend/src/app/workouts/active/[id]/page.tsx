"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, CheckCircle2, Clock, Flag, Timer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CameraPoseCoach } from "@/components/CameraPoseCoach";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import { estimateExerciseKcal } from "@/lib/calories";
import type { ExerciseDetail, WorkoutSession, WorkoutSummary } from "@/lib/types";

type Stage = "prepare" | "setup_cam" | "live_cam" | "log_sets";

export default function ActiveWorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [stage, setStage] = useState<Stage>("prepare");
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [exerciseDetail, setExerciseDetail] = useState<ExerciseDetail | null>(null);
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restSec, setRestSec] = useState(0);
  const [cameraSessionId, setCameraSessionId] = useState<string | null>(null);
  const [cameraReps, setCameraReps] = useState(0);
  const [exerciseRepsAccum, setExerciseRepsAccum] = useState(0);
  const [feedbackEvents, setFeedbackEvents] = useState<{ message: string; confidence: number }[]>([]);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const completingSetRef = useRef(false);

  const loadSession = useCallback(async (): Promise<WorkoutSession | null> => {
    setError(null);
    try {
      const data = await apiFetch<WorkoutSession>(`/workout-sessions/${id}`);
      setSession(data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải buổi tập");
      return null;
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // Determine the current active exercise (first exercise with uncompleted sets)
  const exercises = session?.exercises || [];
  const activeIdx = Math.max(
    0,
    exercises.findIndex((ex) => ex.sets.some((s) => !s.completed))
  );
  const activeExercise = exercises[activeIdx];
  const allExercisesDone = exercises.length > 0 && exercises.every((ex) => ex.sets.every((s) => s.completed));

  // Fetch reference media whenever activeExercise changes
  useEffect(() => {
    if (!activeExercise?.exercise_id) return;
    apiFetch<ExerciseDetail>(`/exercises/${activeExercise.exercise_id}`)
      .then(setExerciseDetail)
      .catch(() => {});
  }, [activeExercise?.exercise_id]);

  useEffect(() => {
    if (!session || session.status === "COMPLETED") return;
    const t = setInterval(() => {
      setElapsedSec((s) => s + 1);
      setRestSec((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [session]);

  async function saveSet(setId: string, reps: number, weight: number) {
    try {
      await apiFetch(`/workout-sessions/${id}/sets/${setId}`, {
        method: "PATCH",
        body: JSON.stringify({ actual_reps: reps, actual_weight_kg: weight, completed: true }),
      });
      setRestSec(activeExercise?.rest_seconds_snapshot ?? 60);
      await loadSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu hiệp tập");
    }
  }

  async function startCameraForExercise(exId: string, sessExId: string): Promise<string | null> {
    try {
      const cam = await apiFetch<{ id: string }>(`/workout-sessions/${id}/camera-sessions`, {
        method: "POST",
        body: JSON.stringify({
          exercise_id: exId,
          session_exercise_id: sessExId,
          camera_angle: "SIDE",
        }),
      });
      setCameraSessionId(cam.id);
      return cam.id;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể khởi tạo Camera Coach");
      return null;
    }
  }

  async function startCameraSession() {
    if (!activeExercise) return;
    setCameraNotice(null);
    const camId = await startCameraForExercise(activeExercise.exercise_id, activeExercise.id);
    if (camId) {
      setCameraReps(0);
      setExerciseRepsAccum(0);
      setStage("live_cam");
    }
  }

  async function completeSession() {
    try {
      if (cameraSessionId && (exerciseRepsAccum > 0 || cameraReps > 0)) {
        await apiFetch(`/camera-sessions/${cameraSessionId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            total_reps: exerciseRepsAccum + cameraReps,
            confidence: 0.9,
            feedback_events: feedbackEvents,
          }),
        });
      }
      const res = await apiFetch<WorkoutSummary>(`/workout-sessions/${id}/complete`, {
        method: "POST",
      });
      setSummary(res);
      await loadSession();
      setStage("log_sets");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể kết thúc buổi tập");
    }
  }

  const uncompletedSets = activeExercise?.sets.filter((s) => !s.completed) || [];
  const currentSet = uncompletedSets[0];
  const completedCount = (activeExercise?.sets.length || 0) - uncompletedSets.length;
  const targetRepsForSet = activeExercise?.target_reps_snapshot || 10;
  const configuredRestSec = activeExercise?.rest_seconds_snapshot ?? 60;

  // Auto-complete set -> rest overlay -> next set OR next exercise -> summary
  useEffect(() => {
    if (
      stage !== "live_cam" ||
      !activeExercise ||
      !currentSet ||
      restSec > 0 ||
      cameraReps < targetRepsForSet ||
      completingSetRef.current
    ) {
      return;
    }

    completingSetRef.current = true;
    const repsDone = cameraReps;
    const isLastSetOfExercise = uncompletedSets.length <= 1;
    const nextExercise = exercises[activeIdx + 1];

    (async () => {
      try {
        await apiFetch(`/workout-sessions/${id}/sets/${currentSet.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            actual_reps: repsDone,
            actual_weight_kg: currentSet.actual_weight_kg ?? 0,
            completed: true,
          }),
        });

        const updatedAccum = exerciseRepsAccum + repsDone;
        setCameraReps(0);

        if (isLastSetOfExercise) {
          if (cameraSessionId) {
            await apiFetch(`/camera-sessions/${cameraSessionId}/complete`, {
              method: "POST",
              body: JSON.stringify({
                total_reps: updatedAccum,
                confidence: 0.9,
                feedback_events: feedbackEvents,
              }),
            });
          }
          setExerciseRepsAccum(0);
          setFeedbackEvents([]);

          if (nextExercise) {
            setRestSec(configuredRestSec);
            await loadSession();
            await startCameraForExercise(nextExercise.exercise_id, nextExercise.id);
            setCameraNotice(
              `Xong bài ${activeExercise.exercise_name_snapshot}! Chuẩn bị sang bài ${nextExercise.exercise_name_snapshot}.`
            );
          } else {
            const summaryRes = await apiFetch<WorkoutSummary>(`/workout-sessions/${id}/complete`, {
              method: "POST",
            });
            setSummary(summaryRes);
            await loadSession();
            setCameraNotice("Đã hoàn thành toàn bộ buổi tập!");
            setStage("log_sets");
          }
        } else {
          setExerciseRepsAccum(updatedAccum);
          setRestSec(configuredRestSec);
          await loadSession();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Không thể tự động lưu hiệp");
      } finally {
        completingSetRef.current = false;
      }
    })();
  }, [
    stage,
    cameraReps,
    targetRepsForSet,
    activeExercise,
    currentSet,
    uncompletedSets.length,
    restSec,
    id,
    exerciseRepsAccum,
    cameraSessionId,
    feedbackEvents,
    exercises,
    activeIdx,
    configuredRestSec,
    loadSession,
  ]);

  const formatTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  const nextRestLabel = activeExercise
    ? allExercisesDone
      ? "Hoàn thành"
      : uncompletedSets.length === 0 && exercises[activeIdx + 1]
        ? `Tiếp theo: ${exercises[activeIdx + 1].exercise_name_snapshot}`
        : `Chuẩn bị Hiệp ${Math.min(completedCount + 1, activeExercise.sets.length)}/${activeExercise.sets.length}`
    : undefined;

  return (
    <AppShell
      title={
        activeExercise
          ? `Bài ${activeIdx + 1}/${exercises.length} • ${activeExercise.exercise_name_snapshot}`
          : "Buổi tập & HLV Camera"
      }
      backHref="/workouts"
      hideBottomNav
      rightSlot={
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--surface-low)] text-xs font-bold font-mono-num">
          <Clock className="w-3.5 h-3.5 text-[var(--forest-green)]" /> {formatTime(elapsedSec)}
        </span>
      }
    >
      {/* 4-step segmented tabs matching Stitch 08 */}
      <div className="grid grid-cols-4 bg-[var(--surface-low)] p-1 rounded-full mb-4 text-[11px] font-semibold">
        {(
          [
            { key: "prepare", label: "Chuẩn bị" },
            { key: "setup_cam", label: "Đặt Camera" },
            { key: "live_cam", label: "HLV Camera" },
            { key: "log_sets", label: "Nghỉ/Tổng" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStage(t.key)}
            className={`py-1.5 rounded-full truncate px-1 ${
              stage === t.key ? "bg-[var(--surface-lowest)] shadow-xs" : "text-[var(--on-surface-variant)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadSession} />}

      {cameraNotice && stage !== "live_cam" && (
        <div className="mb-3 rounded-xl bg-[var(--primary-container)] text-[var(--on-primary-container)] p-3 text-xs font-medium">
          {cameraNotice}
        </div>
      )}

      {restSec > 0 && stage !== "live_cam" && (
        <div className="mb-4 rounded-2xl bg-[var(--fresh-lime)] text-[var(--on-lime-container)] px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-bold inline-flex items-center gap-1.5">
            <Timer className="w-4 h-4" /> Nghỉ giữa hiệp
          </span>
          <div className="flex items-center gap-3">
            <span className="font-mono-num font-bold text-base">{formatTime(restSec)}</span>
            <button type="button" onClick={() => setRestSec(0)} className="text-xs font-bold underline">
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      {!loading && session && stage === "prepare" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#115239] to-[var(--forest-green)] text-white p-5 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-[11px] font-bold">
              Chuẩn bị buổi tập
            </span>
            <h2 className="text-xl font-bold">{session.notes || "Buổi tập"}</h2>
            <p className="text-xs text-white/85">{session.exercises.length} bài tập</p>
          </div>

          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Danh sách bài tập</h3>
              <span className="text-xs font-semibold text-[var(--primary)]">Sẵn sàng</span>
            </div>
            {session.exercises.map((ex, idx) => (
              <div
                key={ex.id}
                className="rounded-xl bg-[var(--surface-low)] p-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-xs">
                    {idx + 1}. {ex.exercise_name_snapshot}
                  </p>
                  <p className="text-[11px] text-[var(--on-surface-variant)]">
                    {ex.target_sets_snapshot} hiệp × {ex.target_reps_snapshot} lần • Nghỉ{" "}
                    {ex.rest_seconds_snapshot ?? 60}s
                  </p>
                </div>
                <Camera className="w-4 h-4 text-[var(--forest-green)]" />
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => setStage("setup_cam")}
              className="w-full py-3.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" /> Thiết lập Camera AI
            </button>
            <button
              type="button"
              onClick={() => setStage("log_sets")}
              className="w-full py-3 rounded-full bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[var(--forest-green)]" /> Tập không dùng Camera
            </button>
          </div>
        </div>
      )}

      {!loading && session && (stage === "setup_cam" || stage === "live_cam") && (
        <div className="space-y-4">
          <CameraPoseCoach
            exerciseName={activeExercise?.exercise_name_snapshot || "Exercise"}
            exerciseMedia={exerciseDetail?.media || []}
            isLive={stage === "live_cam"}
            restSecondsLeft={restSec}
            nextLabel={nextRestLabel}
            onSkipRest={() => setRestSec(0)}
            reps={cameraReps}
            targetReps={targetRepsForSet}
            currentSetLabel={
              activeExercise
                ? `Hiệp ${Math.min(completedCount + 1, activeExercise.sets.length)}/${activeExercise.sets.length}`
                : undefined
            }
            onRepIncrement={() => setCameraReps((r) => r + 1)}
            onFeedbackEvent={(ev) => setFeedbackEvents((prev) => [...prev.slice(-19), ev])}
          />

          {stage === "setup_cam" && (
            <button
              type="button"
              onClick={startCameraSession}
              className="w-full py-3.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold"
            >
              Bắt đầu HLV Camera
            </button>
          )}
        </div>
      )}

      {!loading && session && stage === "log_sets" && (
        <div className="space-y-4">
          {summary && (() => {
            const totalBurnedKcal = Math.round(
              session.exercises.reduce((acc, ex) => {
                const completedSets = ex.sets.filter((s) => s.completed);
                if (completedSets.length === 0) return acc;
                const avgReps =
                  completedSets.reduce((sum, s) => sum + (s.actual_reps ?? ex.target_reps_snapshot), 0) /
                  completedSets.length;
                return (
                  acc +
                  estimateExerciseKcal(
                    completedSets.length,
                    avgReps,
                    65,
                    "STRENGTH",
                    ex.rest_seconds_snapshot ?? 60
                  )
                );
              }, 0)
            );
            return (
              <div className="rounded-2xl bg-gradient-to-br from-[#115239] to-[var(--forest-green)] text-white p-4 space-y-2">
                <h2 className="font-bold text-base">Tổng kết buổi tập</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="opacity-80">Hiệp xong</p>
                    <p className="font-bold text-base font-mono-num">{summary.total_sets_completed}</p>
                  </div>
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="opacity-80">Tổng Reps</p>
                    <p className="font-bold text-base font-mono-num">{summary.total_reps}</p>
                  </div>
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="opacity-80">Volume (kg)</p>
                    <p className="font-bold text-base font-mono-num">{summary.total_volume_kg}</p>
                  </div>
                  <div className="bg-white/15 rounded-xl p-2">
                    <p className="opacity-80">Kcal đốt</p>
                    <p className="font-bold text-base font-mono-num">~{totalBurnedKcal}</p>
                  </div>
                </div>
              </div>
            );
          })()}

          {session.exercises.map((ex) => (
            <div
              key={ex.id}
              className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3"
            >
              <div>
                <h3 className="font-bold text-sm">{ex.exercise_name_snapshot}</h3>
                <p className="text-xs text-[var(--on-surface-variant)]">
                  Mục tiêu: {ex.target_sets_snapshot} sets × {ex.target_reps_snapshot} reps
                </p>
              </div>
              <div className="space-y-2">
                {ex.sets.map((s) => (
                  <SetRow
                    key={s.id}
                    setNumber={s.set_number}
                    defaultReps={s.actual_reps ?? ex.target_reps_snapshot}
                    defaultWeight={s.actual_weight_kg ?? 0}
                    completed={s.completed}
                    onSave={(reps, weight) => saveSet(s.id, reps, weight)}
                  />
                ))}
              </div>
            </div>
          ))}

          {session.status !== "COMPLETED" && (
            <button
              type="button"
              onClick={completeSession}
              className="w-full py-3.5 rounded-full bg-[var(--primary)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <Flag className="w-4 h-4" /> Kết thúc &amp; Tổng kết buổi tập
            </button>
          )}
        </div>
      )}
    </AppShell>
  );
}

function SetRow({
  setNumber,
  defaultReps,
  defaultWeight,
  completed,
  onSave,
}: {
  setNumber: number;
  defaultReps: number;
  defaultWeight: number;
  completed: boolean;
  onSave: (reps: number, weight: number) => void;
}) {
  const [reps, setReps] = useState(defaultReps);
  const [weight, setWeight] = useState(defaultWeight);

  useEffect(() => {
    setReps(defaultReps);
    setWeight(defaultWeight);
  }, [defaultReps, defaultWeight]);

  return (
    <div className="grid grid-cols-[54px_minmax(0,1fr)_minmax(0,1fr)_36px] gap-2 items-center bg-[var(--surface-low)] px-3 py-2 rounded-xl text-xs">
      <span className="font-bold">Hiệp {setNumber}</span>
      <input
        type="number"
        min={0}
        value={reps}
        onChange={(e) => setReps(Number(e.target.value))}
        aria-label="Số reps"
        className="w-full min-w-0 bg-[var(--surface-lowest)] rounded-lg px-2 py-1.5 text-center font-mono-num"
      />
      <input
        type="number"
        min={0}
        step={0.5}
        value={weight}
        onChange={(e) => setWeight(Number(e.target.value))}
        aria-label="Mức tạ kg"
        className="w-full min-w-0 bg-[var(--surface-lowest)] rounded-lg px-2 py-1.5 text-center font-mono-num"
      />
      <button
        type="button"
        onClick={() => onSave(reps, weight)}
        aria-label="Hoàn thành hiệp"
        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
          completed
            ? "bg-[var(--forest-green)] text-white"
            : "bg-[var(--surface-lowest)] border border-[var(--outline-variant)]"
        }`}
      >
        <Check className="w-4 h-4" />
      </button>
    </div>
  );
}
