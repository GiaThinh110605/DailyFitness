"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Award, Camera, Check, FlipHorizontal2, Lock, Pencil, Plus, Ruler, ShieldCheck, SwitchCamera, Trash2, Upload, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfirmModal } from "@/components/ConfirmModal";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import type { BodyMeasurement, BodyPhoto, FitnessGoal, HomeSummary, MealPlan, WeightListResponse, WeightRecord } from "@/lib/types";

type ProgressTab = "overview" | "measurements" | "photos" | "achievements";

export default function ProgressPage() {
  const [tab, setTab] = useState<ProgressTab>("overview");
  const [records, setRecords] = useState<WeightRecord[]>([]);
  const [latest, setLatest] = useState<WeightRecord | null>(null);
  const [photos, setPhotos] = useState<BodyPhoto[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [waistInput, setWaistInput] = useState("");
  const [chestInput, setChestInput] = useState("");
  const [armInput, setArmInput] = useState("");
  const [thighInput, setThighInput] = useState("");
  const [hipInput, setHipInput] = useState("");
  const [measureNote, setMeasureNote] = useState("");
  const [savingMeasure, setSavingMeasure] = useState(false);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [activeGoal, setActiveGoal] = useState<FitnessGoal | null>(null);
  const [completedWorkouts, setCompletedWorkouts] = useState<number>(0);

  // Weight modal
  const [modalOpen, setModalOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<"scale" | "body" | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mirrored, setMirrored] = useState(true);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const [weightInput, setWeightInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [source, setSource] = useState<"MANUAL" | "OCR">("MANUAL");
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);

  // Locket-style body photo confirmation & viewer
  const [bodyPhotoDraft, setBodyPhotoDraft] = useState<string | null>(null);
  const [bodyViewType, setBodyViewType] = useState<"FRONT" | "SIDE" | "BACK">("FRONT");
  const [bodyCaption, setBodyCaption] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<BodyPhoto | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWeight, setEditWeight] = useState("");
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<{ type: "weight" | "photo" | "measurement"; id: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wRes, pRes, mRes, goalsRes, homeRes, mpRes] = await Promise.all([
        apiFetch<WeightListResponse>("/weight-records?limit=30"),
        apiFetch<BodyPhoto[]>("/body-progress-photos"),
        apiFetch<BodyMeasurement[]>("/body-measurements"),
        apiFetch<FitnessGoal[]>("/fitness-goals"),
        apiFetch<HomeSummary>("/home/summary"),
        apiFetch<MealPlan[]>("/meal-plans?limit=5"),
      ]);
      setRecords(wRes.items);
      setLatest(wRes.latest_weight);
      setPhotos(pRes);
      setMeasurements(mRes);
      setMealPlans(mpRes);
      setActiveGoal(goalsRes.find((g) => g.is_active) || null);
      setCompletedWorkouts(homeRes.workouts_completed_count);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu tiến trình");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!cameraMode) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Trình duyệt chặn Camera trên HTTP IP. Hãy dùng http://localhost:3000.");
      return;
    }
    let cancelled = false;
    let stream: MediaStream | null = null;
    setCameraError(null);
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode },
        audio: false,
      })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (camVideoRef.current) {
          camVideoRef.current.srcObject = s;
          camVideoRef.current.play().catch(() => {});
        }
      })
      .catch((err) => {
        setCameraError(err?.message || "Không truy cập được máy ảnh.");
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [cameraMode, facingMode]);

  function captureFromCamera() {
    const video = camVideoRef.current;
    if (!video) return;
    const size = cameraMode === "body" ? 640 : video.videoWidth || 640;
    const canvas = document.createElement("canvas");
    if (cameraMode === "body") {
      // Locket-style 1:1 square crop
      canvas.width = size;
      canvas.height = size;
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      const minSide = Math.min(vw, vh);
      const sx = (vw - minSide) / 2;
      const sy = (vh - minSide) / 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (mirrored) {
        ctx.translate(size, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setCameraMode(null);
      setBodyPhotoDraft(dataUrl);
      setBodyCaption("");
    } else {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setCameraMode(null);
      openAddModal("OCR", dataUrl);
    }
  }

  function openAddModal(src: "MANUAL" | "OCR", previewUrl: string | null = null) {
    setSource(src);
    setOcrPreviewUrl(previewUrl);
    setWeightInput(latest ? String(latest.weight_kg) : "");
    setNoteInput(src === "OCR" ? "Xác nhận từ ảnh cân" : "");
    setModalOpen(true);
  }

  function handleOcrFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    openAddModal("OCR", url);
  }

  async function handleSaveBodyPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!bodyPhotoDraft) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/body-progress-photos", {
        method: "POST",
        body: JSON.stringify({
          storage_path: bodyPhotoDraft,
          view_type: bodyViewType,
          caption: bodyCaption.trim() || undefined,
        }),
      });
      setBodyPhotoDraft(null);
      setTab("photos");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu ảnh tiến trình");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBodyPhoto(photoId: string) {
    try {
      await apiFetch(`/body-progress-photos/${photoId}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa ảnh");
    }
  }

  async function handleAddWeight(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(weightInput);
    if (!val || val <= 20 || val >= 300) {
      setError("Cân nặng phải nằm trong khoảng 20–300 kg.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/weight-records", {
        method: "POST",
        body: JSON.stringify({
          weight_kg: val,
          source,
          note: noteInput.trim() || undefined,
        }),
      });
      setModalOpen(false);
      setOcrPreviewUrl(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu cân nặng");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveTargetWeight(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(goalInput);
    if (!val || val <= 25 || val >= 250) {
      setError("Mục tiêu cân nặng phải nằm trong khoảng 25–250 kg.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (activeGoal) {
        await apiFetch(`/fitness-goals/${activeGoal.id}`, {
          method: "PATCH",
          body: JSON.stringify({ target_value: val }),
        });
      } else {
        const autoType = latest && val < latest.weight_kg ? "LOSE_FAT" : "GAIN_MUSCLE";
        await apiFetch("/fitness-goals", {
          method: "POST",
          body: JSON.stringify({
            goal_type: autoType,
            target_value: val,
            start_date: new Date().toISOString().slice(0, 10),
          }),
        });
      }
      setEditingGoal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu mục tiêu cân nặng");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(id: string) {
    const val = Number(editWeight);
    if (!val || val <= 20 || val >= 300) return;
    try {
      await apiFetch(`/weight-records/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ weight_kg: val }),
      });
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể sửa cân nặng");
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/weight-records/${id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa bản ghi");
    }
  }

  async function handleSaveMeasurement(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      waist_cm: waistInput ? Number(waistInput) : undefined,
      chest_cm: chestInput ? Number(chestInput) : undefined,
      arm_cm: armInput ? Number(armInput) : undefined,
      thigh_cm: thighInput ? Number(thighInput) : undefined,
      hip_cm: hipInput ? Number(hipInput) : undefined,
      note: measureNote.trim() || undefined,
    };
    if (
      payload.waist_cm === undefined &&
      payload.chest_cm === undefined &&
      payload.arm_cm === undefined &&
      payload.thigh_cm === undefined &&
      payload.hip_cm === undefined
    ) {
      setError("Vui lòng nhập ít nhất 1 chỉ số vòng đo");
      return;
    }
    setSavingMeasure(true);
    setError(null);
    try {
      await apiFetch("/body-measurements", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setWaistInput("");
      setChestInput("");
      setArmInput("");
      setThighInput("");
      setHipInput("");
      setMeasureNote("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu số đo cơ thể");
    } finally {
      setSavingMeasure(false);
    }
  }

  async function handleDeleteMeasurement(id: string) {
    try {
      await apiFetch(`/body-measurements/${id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa số đo");
    }
  }

  const firstRecord = records.length > 0 ? records[records.length - 1] : null;
  const deltaKg =
    latest && firstRecord && records.length > 1
      ? Number((latest.weight_kg - firstRecord.weight_kg).toFixed(1))
      : null;

  const targetKg = activeGoal?.target_value ?? null;
  const remainingKg =
    latest && targetKg !== null ? Number(Math.abs(latest.weight_kg - targetKg).toFixed(1)) : null;

  const progressPct = (() => {
    if (!latest || !firstRecord || targetKg === null) return null;
    const totalNeeded = Math.abs(firstRecord.weight_kg - targetKg);
    if (totalNeeded < 0.1) return 100;
    const done = Math.abs(firstRecord.weight_kg - latest.weight_kg);
    return Math.min(100, Math.max(0, Math.round((done / totalNeeded) * 100)));
  })();

  // Compute real daily kcal map from meal_plans
  const dailyKcalMap = new Map<string, number>();
  for (const plan of mealPlans) {
    for (const meal of plan.meals) {
      const mealKcal = meal.items.reduce((s, it) => s + it.calories_snapshot, 0);
      dailyKcalMap.set(meal.meal_date, (dailyKcalMap.get(meal.meal_date) || 0) + mealKcal);
    }
  }
  const kcalEntries = Array.from(dailyKcalMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8);
  const latestKcal = kcalEntries.length > 0 ? Math.round(kcalEntries[kcalEntries.length - 1][1]) : null;

  const chartPoints = [...records].reverse().slice(-8);
  const weightMin = chartPoints.length > 0 ? Math.min(...chartPoints.map((r) => r.weight_kg)) - 1 : 0;
  const weightMax = chartPoints.length > 0 ? Math.max(...chartPoints.map((r) => r.weight_kg)) + 1 : 100;
  const coords = (() => {
    if (chartPoints.length === 0) return [];
    const span = Math.max(1, weightMax - weightMin);
    return chartPoints.map((r, i) => {
      const x = chartPoints.length === 1 ? 150 : (i / (chartPoints.length - 1)) * 250 + 25;
      const y = 72 - ((r.weight_kg - weightMin) / span) * 52;
      const dt = new Date(r.measured_at);
      const label = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
      return { x, y, label, weight: r.weight_kg };
    });
  })();

  const kcalMin = kcalEntries.length > 0 ? Math.min(...kcalEntries.map((k) => k[1])) - 150 : 1200;
  const kcalMax = kcalEntries.length > 0 ? Math.max(...kcalEntries.map((k) => k[1])) + 150 : 2500;
  const kcalCoords = (() => {
    if (kcalEntries.length === 0) return [];
    const span = Math.max(100, kcalMax - kcalMin);
    return kcalEntries.map(([, cal], i) => {
      const x = kcalEntries.length === 1 ? 150 : (i / (kcalEntries.length - 1)) * 250 + 25;
      const y = 72 - ((cal - kcalMin) / span) * 52;
      return { x, y, cal };
    });
  })();

  return (
    <AppShell
      title="Tiến trình"
      rightSlot={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMirrored(false);
              setFacingMode("environment");
              setCameraMode("scale");
            }}
            aria-label="Chụp ảnh cân OCR"
            className="p-1.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)]"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openAddModal("MANUAL")}
            className="px-3 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Cân
          </button>
        </div>
      }
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadData} />}

      {!loading && (
        <div className="space-y-4">
          {/* Hero Weight & Goal Progress Ring */}
          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[var(--on-surface-variant)]">Cân nặng hiện tại</p>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-bold font-mono-num">
                  {latest ? `${latest.weight_kg} kg` : "-- kg"}
                </span>
                {deltaKg !== null && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] text-xs font-bold font-mono-num">
                    {deltaKg > 0 ? `+${deltaKg}` : deltaKg} kg
                  </span>
                )}
              </div>
              {editingGoal ? (
                <form onSubmit={handleSaveTargetWeight} className="flex items-center gap-1.5 pt-1">
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    placeholder="VD: 62 (kg)"
                    className="w-24 px-2.5 py-1 rounded-lg bg-[var(--surface-low)] text-xs font-mono-num font-bold"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-2.5 py-1 rounded-lg bg-[var(--primary)] text-white text-xs font-semibold"
                  >
                    Lưu
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingGoal(false)}
                    className="px-2 py-1 rounded-lg bg-[var(--surface-low)] text-xs"
                  >
                    Hủy
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 text-xs text-[var(--on-surface-variant)]">
                  <span>
                    {targetKg !== null
                      ? `Mục tiêu: ${targetKg} kg • Còn ${remainingKg} kg`
                      : "Chưa đặt mục tiêu cân nặng"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGoalInput(targetKg !== null ? String(targetKg) : "");
                      setEditingGoal(true);
                    }}
                    className="text-[var(--primary)] font-semibold hover:underline"
                  >
                    {targetKg !== null ? "Sửa" : "Đặt mục tiêu"}
                  </button>
                </div>
              )}
            </div>

            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="26" fill="none" stroke="var(--surface-low)" strokeWidth="6" />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="var(--forest-green)"
                  strokeWidth="6"
                  strokeDasharray="163"
                  strokeDashoffset={progressPct !== null ? 163 - (163 * progressPct) / 100 : 163}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xs font-bold font-mono-num text-[var(--primary)]">
                {progressPct !== null ? `${progressPct}%` : "--"}
              </span>
            </div>
          </div>

          {/* 4-tab segmented pill bar */}
          <div className="grid grid-cols-4 bg-[var(--surface-low)] p-1 rounded-full text-xs font-semibold">
            {(
              [
                { key: "overview", label: "Tổng quan" },
                { key: "measurements", label: "Số đo" },
                { key: "photos", label: `Ảnh (${photos.length})` },
                { key: "achievements", label: "Thành tích" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`py-1.5 rounded-full truncate px-1 ${
                  tab === t.key ? "bg-[var(--surface-lowest)] shadow-xs" : "text-[var(--on-surface-variant)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <>
              {/* Dual-line Weight & Daily Kcal Chart */}
              <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm">Cân nặng &amp; Kcal hằng ngày</h2>
                  <span className="text-xs font-semibold text-[var(--primary)]">{records.length} lần ghi</span>
                </div>

                <div className="flex items-center gap-4 text-[11px] font-semibold text-[var(--on-surface-variant)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-1 rounded-full bg-[var(--forest-green)]" /> Cân nặng (kg)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-1 rounded-full bg-orange-500" /> Kcal hằng ngày
                  </span>
                </div>

                {coords.length > 0 || kcalCoords.length > 0 ? (
                  <div>
                    <div className="relative">
                      <svg viewBox="0 0 300 90" className="w-full h-28 overflow-visible">
                        {[20, 45, 70].map((yLine) => (
                          <line
                            key={yLine}
                            x1="20"
                            x2="280"
                            y1={yLine}
                            y2={yLine}
                            stroke="var(--surface-low)"
                            strokeWidth="1"
                          />
                        ))}
                        {/* Weight Axis Labels (Left) */}
                        {coords.length > 0 && (
                          <>
                            <text x="0" y="22" fontSize="9" fill="var(--forest-green)">
                              {weightMax.toFixed(0)}k
                            </text>
                            <text x="0" y="74" fontSize="9" fill="var(--forest-green)">
                              {weightMin.toFixed(0)}k
                            </text>
                          </>
                        )}
                        {/* Kcal Axis Labels (Right) */}
                        {kcalCoords.length > 0 && (
                          <>
                            <text x="278" y="22" fontSize="9" fill="#ea580c">
                              {(kcalMax / 1000).toFixed(1)}k
                            </text>
                            <text x="278" y="74" fontSize="9" fill="#ea580c">
                              {(kcalMin / 1000).toFixed(1)}k
                            </text>
                          </>
                        )}

                        {/* Kcal dashed orange line */}
                        {kcalCoords.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#ea580c"
                            strokeWidth="2"
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={kcalCoords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")}
                          />
                        )}
                        {kcalCoords.map((c, idx) => (
                          <circle
                            key={`k-${idx}`}
                            cx={c.x}
                            cy={c.y}
                            r="3.5"
                            fill="var(--surface-lowest)"
                            stroke="#ea580c"
                            strokeWidth="2"
                          />
                        ))}

                        {/* Weight solid green line */}
                        {coords.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="var(--forest-green)"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")}
                          />
                        )}
                        {coords.map((c, idx) => (
                          <circle
                            key={`w-${idx}`}
                            cx={c.x}
                            cy={c.y}
                            r={idx === coords.length - 1 ? 5 : 4}
                            fill={idx === coords.length - 1 ? "var(--fresh-lime)" : "var(--surface-lowest)"}
                            stroke="var(--forest-green)"
                            strokeWidth="2.5"
                          />
                        ))}
                      </svg>
                    </div>
                    {coords.length > 0 && (
                      <div className="flex justify-between text-[11px] font-mono-num text-[var(--on-surface-variant)] px-4">
                        {coords.map((c, i) => (
                          <span key={i}>{c.label}</span>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <div className="rounded-xl bg-[var(--surface-low)] px-3 py-2 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
                          <span className="w-2 h-2 rounded-full bg-[var(--forest-green)]" /> Cân nặng
                        </span>
                        <strong className="font-mono-num text-[var(--primary)]">
                          {latest ? `${latest.weight_kg} kg` : "--"}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-[var(--surface-low)] px-3 py-2 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
                          <span className="w-2 h-2 rounded-full bg-orange-500" /> Kcal/ngày
                        </span>
                        <strong className="font-mono-num text-orange-600">
                          {latestKcal !== null ? latestKcal.toLocaleString("vi-VN") : "--"}
                        </strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--on-surface-variant)] py-6 text-center">
                    Chưa có đủ dữ liệu cân nặng hoặc thực đơn để vẽ biểu đồ.
                  </p>
                )}
              </div>

              {/* 2 OCR / Upload Action Cards */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMirrored(false);
                    setCameraMode("scale");
                  }}
                  className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 flex items-center gap-3 text-left hover:border-[var(--forest-green)]"
                >
                  <span className="w-10 h-10 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-xs">Chụp ảnh cân</p>
                    <p className="text-[11px] text-[var(--on-surface-variant)]">Quét số OCR</p>
                  </div>
                </button>

                <label className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 flex items-center gap-3 cursor-pointer hover:border-[var(--forest-green)]">
                  <span className="w-10 h-10 rounded-full bg-[var(--lime-container)] text-[var(--on-lime-container)] flex items-center justify-center shrink-0">
                    <Upload className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-xs">Tải ảnh lên</p>
                    <p className="text-[11px] text-[var(--on-surface-variant)]">Từ thư viện</p>
                  </div>
                  <input type="file" accept="image/*" onChange={handleOcrFile} className="hidden" />
                </label>
              </div>

              {/* Locket-style Solo Body Photo Card matching Stitch */}
              <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[var(--primary)] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-bold text-sm">Chụp ảnh bản thân</p>
                    <p className="text-xs text-[var(--on-surface-variant)]">
                      Riêng tư • Lưu lại vóc dáng theo ngày
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMirrored(true);
                    setFacingMode("user");
                    setCameraMode("body");
                  }}
                  className="px-4 py-2 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold shrink-0"
                >
                  Chụp ngay
                </button>
              </div>

              {/* History List */}
              <div className="space-y-2 pt-1">
                <h2 className="text-sm font-bold text-[var(--on-surface-variant)]">Lịch sử cân nặng</h2>
                {records.length === 0 ? (
                  <EmptyState
                    title="Chưa có lịch sử cân nặng"
                    description="Bấm nút + Cân ở góc trên hoặc quét ảnh cân để thêm bản ghi."
                  />
                ) : (
                  records.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] px-4 py-3 flex items-center justify-between gap-2"
                    >
                      {editingId === r.id ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="number"
                            step="0.1"
                            value={editWeight}
                            onChange={(e) => setEditWeight(e.target.value)}
                            className="w-24 px-2.5 py-1.5 rounded-lg bg-[var(--surface-low)] font-mono-num text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(r.id)}
                            className="p-1.5 rounded-lg bg-[var(--primary)] text-white"
                            aria-label="Lưu"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg bg-[var(--surface-low)]"
                            aria-label="Hủy"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <p className="font-bold font-mono-num text-sm">{r.weight_kg} kg</p>
                            <p className="text-xs text-[var(--on-surface-variant)]">
                              {new Date(r.measured_at).toLocaleString("vi-VN")} • {r.source}
                              {r.note ? ` • ${r.note}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(r.id);
                                setEditWeight(String(r.weight_kg));
                              }}
                              className="p-2 rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-low)]"
                              aria-label="Sửa bản ghi"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: "weight", id: r.id })}
                              className="p-2 rounded-full text-[var(--error)] hover:bg-[var(--error-container)]/40"
                              aria-label="Xóa bản ghi"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === "measurements" && (
            <div className="space-y-4">
              {/* Latest summary */}
              {measurements.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(
                    [
                      { key: "waist_cm", label: "Vòng eo" },
                      { key: "chest_cm", label: "Vòng ngực" },
                      { key: "arm_cm", label: "Bắp tay" },
                      { key: "thigh_cm", label: "Vòng đùi" },
                      { key: "hip_cm", label: "Vòng mông" },
                    ] as const
                  ).map((m) => {
                    const latestVal = measurements[0]?.[m.key] ?? null;
                    const prevVal = measurements[1]?.[m.key] ?? null;
                    const diff =
                      latestVal != null && prevVal != null
                        ? Math.round((latestVal - prevVal) * 10) / 10
                        : null;
                    return (
                      <div
                        key={m.key}
                        className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3"
                      >
                        <p className="text-[11px] text-[var(--on-surface-variant)]">{m.label}</p>
                        <p className="text-lg font-extrabold font-mono-num mt-0.5">
                          {latestVal != null ? `${latestVal} cm` : "--"}
                        </p>
                        {diff !== null && (
                          <p
                            className={`text-[11px] font-mono-num ${
                              diff === 0
                                ? "text-[var(--outline)]"
                                : diff < 0
                                  ? "text-[var(--forest-green)]"
                                  : "text-[var(--amber-600)]"
                            }`}
                          >
                            {diff > 0 ? `+${diff}` : diff} cm
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Log measurement form */}
              <form
                onSubmit={handleSaveMeasurement}
                className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-[var(--primary)]" />
                  <h3 className="font-bold text-sm">Ghi số đo cơ thể (cm)</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="300"
                    value={waistInput}
                    onChange={(e) => setWaistInput(e.target.value)}
                    placeholder="Eo (cm)"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="300"
                    value={chestInput}
                    onChange={(e) => setChestInput(e.target.value)}
                    placeholder="Ngực (cm)"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="10"
                    max="150"
                    value={armInput}
                    onChange={(e) => setArmInput(e.target.value)}
                    placeholder="Bắp tay (cm)"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="15"
                    max="200"
                    value={thighInput}
                    onChange={(e) => setThighInput(e.target.value)}
                    placeholder="Đùi (cm)"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="300"
                    value={hipInput}
                    onChange={(e) => setHipInput(e.target.value)}
                    placeholder="Mông (cm)"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={measureNote}
                    onChange={(e) => setMeasureNote(e.target.value)}
                    placeholder="Ghi chú (vd: đo buổi sáng lúc đói)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingMeasure}
                    className="px-5 py-2 rounded-full bg-[var(--primary)] text-white text-sm font-semibold disabled:opacity-50"
                  >
                    {savingMeasure ? "Đang lưu..." : "Lưu số đo"}
                  </button>
                </div>
              </form>

              {/* History list */}
              <div className="space-y-2">
                {measurements.length === 0 ? (
                  <EmptyState
                    title="Chưa có số đo nào"
                    description="Nhập vòng eo, ngực, bắp tay, đùi hoặc mông ở trên để bắt đầu theo dõi."
                  />
                ) : (
                  measurements.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-[var(--outline)] font-mono-num">
                          {new Date(item.measured_at).toLocaleString("vi-VN")}
                        </p>
                        <div className="flex flex-wrap gap-2 text-xs font-semibold font-mono-num">
                          {item.waist_cm != null && <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-low)]">Eo: {item.waist_cm}cm</span>}
                          {item.chest_cm != null && <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-low)]">Ngực: {item.chest_cm}cm</span>}
                          {item.arm_cm != null && <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-low)]">Tay: {item.arm_cm}cm</span>}
                          {item.thigh_cm != null && <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-low)]">Đùi: {item.thigh_cm}cm</span>}
                          {item.hip_cm != null && <span className="px-2 py-0.5 rounded-lg bg-[var(--surface-low)]">Mông: {item.hip_cm}cm</span>}
                        </div>
                        {item.note && <p className="text-xs text-[var(--on-surface-variant)] truncate">{item.note}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ type: "measurement", id: item.id })}
                        className="p-2 rounded-full text-[var(--error)] hover:bg-[var(--error-container)]/40 shrink-0"
                        aria-label="Xóa số đo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === "photos" && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--on-surface-variant)]">
                  <Lock className="w-3.5 h-3.5 text-[var(--forest-green)]" /> Chỉ mình bạn xem được
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMirrored(true);
                    setFacingMode("user");
                    setCameraMode("body");
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Camera className="w-3.5 h-3.5" /> Chụp hôm nay
                </button>
              </div>

              {photos.length === 0 ? (
                <EmptyState
                  title="Chưa có ảnh vóc dáng nào"
                  description="Chụp 1 tấm ảnh mỗi ngày (kiểu Locket riêng tư) để nhìn lại hành trình thay đổi của chính mình."
                />
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((p) => {
                    const dt = new Date(p.captured_at);
                    const shortDate = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPhoto(p)}
                        className="relative aspect-square rounded-2xl overflow-hidden bg-black border border-[var(--outline-variant)] hover:ring-2 hover:ring-[var(--forest-green)] transition"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.storage_path}
                          alt={p.caption || "Ảnh tiến trình"}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-bold font-mono-num">
                          {shortDate}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "achievements" && (
            <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Award className="w-5 h-5 text-[var(--forest-green)]" /> Thành tích thực tế của bạn
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-[var(--surface-low)] p-3">
                  <p className="text-xl font-bold font-mono-num text-[var(--primary)]">{completedWorkouts}</p>
                  <p className="text-xs text-[var(--on-surface-variant)]">Buổi tập hoàn thành</p>
                </div>
                <div className="rounded-xl bg-[var(--surface-low)] p-3">
                  <p className="text-xl font-bold font-mono-num text-[var(--primary)]">{records.length}</p>
                  <p className="text-xs text-[var(--on-surface-variant)]">Lần ghi cân nặng</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Locket-style Selected Photo Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-30 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="w-full max-w-[400px] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <span className="text-xs font-semibold">
                {new Date(selectedPhoto.captured_at).toLocaleString("vi-VN")} •{" "}
                {selectedPhoto.view_type === "FRONT"
                  ? "Chính diện"
                  : selectedPhoto.view_type === "SIDE"
                    ? "Góc nghiêng"
                    : "Sau lưng"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ type: "photo", id: selectedPhoto.id })}
                  aria-label="Xóa ảnh"
                  className="p-2 rounded-full bg-white/15 hover:bg-red-500/70"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(null)}
                  aria-label="Đóng"
                  className="p-2 rounded-full bg-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative aspect-square rounded-3xl overflow-hidden bg-black border-2 border-white/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedPhoto.storage_path}
                alt={selectedPhoto.caption || "Ảnh tiến trình"}
                className="w-full h-full object-cover"
              />
              {selectedPhoto.caption && (
                <div className="absolute bottom-3 left-3 right-3 text-center">
                  <span className="inline-block px-4 py-1.5 rounded-full bg-black/70 text-white text-xs font-medium">
                    {selectedPhoto.caption}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Locket-style / Scale Live Camera Modal */}
      {cameraMode && (
        <div className="fixed inset-0 z-30 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-[400px] bg-[var(--surface-lowest)] rounded-3xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                {cameraMode === "body" ? (
                  <>
                    <Lock className="w-4 h-4 text-[var(--forest-green)]" /> Chụp ảnh bản thân (Riêng tư)
                  </>
                ) : (
                  "Chụp ảnh màn hình cân"
                )}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === "user" ? "environment" : "user";
                    setFacingMode(next);
                    setMirrored(next === "user");
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--surface-low)] text-xs font-semibold"
                  aria-label="Đổi camera trước/sau"
                  title="Đổi camera trước/sau"
                >
                  <SwitchCamera className="w-4 h-4" />
                  <span>{facingMode === "user" ? "Trước" : "Sau"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMirrored((m) => !m)}
                  className="p-1.5 rounded-full bg-[var(--surface-low)]"
                  aria-label="Lật gương"
                >
                  <FlipHorizontal2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode(null)}
                  className="p-1.5 rounded-full bg-[var(--surface-low)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {cameraError ? (
              <p className="text-xs text-[var(--error)] bg-[var(--error-container)]/50 p-3 rounded-xl">
                {cameraError}
              </p>
            ) : (
              <div
                className={`overflow-hidden bg-black ${
                  cameraMode === "body" ? "aspect-square rounded-3xl border-4 border-[var(--forest-green)]" : "aspect-[4/3] rounded-2xl"
                }`}
              >
                <video
                  ref={camVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${mirrored ? "scale-x-[-1]" : ""}`}
                />
              </div>
            )}

            <div className="flex justify-center">
              <button
                type="button"
                disabled={!!cameraError}
                onClick={captureFromCamera}
                aria-label="Chụp ảnh"
                className="w-16 h-16 rounded-full border-4 border-[var(--forest-green)] p-1 flex items-center justify-center disabled:opacity-50"
              >
                <span className="w-full h-full rounded-full bg-[var(--primary)] block" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm & Caption Body Photo Modal (Locket-style) */}
      {bodyPhotoDraft && (
        <div className="fixed inset-0 z-30 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBodyPhoto}
            className="w-full max-w-[400px] bg-[var(--surface-lowest)] rounded-3xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Lưu ảnh tiến trình riêng tư</h3>
              <button
                type="button"
                onClick={() => setBodyPhotoDraft(null)}
                className="p-1.5 rounded-full bg-[var(--surface-low)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-square rounded-2xl overflow-hidden bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bodyPhotoDraft} alt="Preview" className="w-full h-full object-cover" />
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
              {(
                [
                  { v: "FRONT", label: "Chính diện" },
                  { v: "SIDE", label: "Góc nghiêng" },
                  { v: "BACK", label: "Sau lưng" },
                ] as const
              ).map((item) => (
                <button
                  key={item.v}
                  type="button"
                  onClick={() => setBodyViewType(item.v)}
                  className={`py-2 rounded-xl ${
                    bodyViewType === item.v ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-low)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={bodyCaption}
              onChange={(e) => setBodyCaption(e.target.value)}
              placeholder="Ghi chú ngắn cho bản thân (tùy chọn)..."
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[var(--primary)] text-white text-sm font-semibold"
            >
              {submitting ? "Đang lưu..." : "Lưu vào nhật ký riêng tư"}
            </button>
          </form>
        </div>
      )}

      {/* Modal Add / Confirm OCR Weight */}
      {modalOpen && (
        <div className="fixed inset-0 z-30 bg-black/45 flex items-end justify-center">
          <form
            onSubmit={handleAddWeight}
            className="w-full max-w-[430px] bg-[var(--surface-lowest)] rounded-t-3xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                {source === "OCR" ? "Xác nhận cân nặng từ ảnh" : "Ghi nhận cân nặng mới"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full bg-[var(--surface-low)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {ocrPreviewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ocrPreviewUrl} alt="Ảnh cân" className="w-full h-36 object-cover rounded-xl" />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="VD: 68.4 (kg)"
                className="px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm font-mono-num font-bold"
              />
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as "MANUAL" | "OCR")}
                className="px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm"
              >
                <option value="MANUAL">Thủ công</option>
                <option value="OCR">OCR</option>
              </select>
            </div>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Ghi chú (tùy chọn)..."
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[var(--primary)] text-white text-sm font-semibold"
            >
              {submitting ? "Đang lưu..." : "Xác nhận & Lưu"}
            </button>
          </form>
        </div>
      )}
      <ConfirmModal
        open={!!confirmDelete}
        description={
          confirmDelete?.type === "photo"
            ? "Bạn có chắc muốn xóa ảnh tiến trình này?"
            : confirmDelete?.type === "measurement"
              ? "Bạn có chắc muốn xóa bản ghi số đo này?"
              : "Bạn có chắc muốn xóa bản ghi cân nặng này?"
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target.type === "photo") {
            setSelectedPhoto(null);
            await handleDeleteBodyPhoto(target.id);
          } else if (target.type === "measurement") {
            await handleDeleteMeasurement(target.id);
          } else {
            await handleDelete(target.id);
          }
        }}
      />
    </AppShell>
  );
}
