"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Calculator, Camera, Check, Flame, Loader2, Plus, Save, Trash2, Upload, Utensils, Wallet, X } from "lucide-react";
import { mutate } from "swr";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch, getToken } from "@/lib/api";
import type {
  MealLogItem,
  MealPhotoAnalysis,
  MealPlan,
  NutritionCalculation,
  NutritionProfile,
  NutritionSummary,
} from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

async function compressImageToJpeg(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", 0.85);
  });
}

export default function NutritionHubPage() {
  const [summary, setSummary] = useState<NutritionSummary | null>(null);
  const [todayPlan, setTodayPlan] = useState<MealPlan | null>(null);
  const [calcResult, setCalcResult] = useState<NutritionCalculation | null>(null);
  const [budget, setBudget] = useState("80000");
  const [customKcal, setCustomKcal] = useState("2000");
  const [burnGoalKcal, setBurnGoalKcal] = useState("300");
  const [savingGoals, setSavingGoals] = useState(false);
  const [age, setAge] = useState(25);
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(65);
  const [activityLevel, setActivityLevel] = useState("MODERATE");
  const [goal, setGoal] = useState("MAINTAIN");
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [savingBudget, setSavingBudget] = useState(false);
  const [mealLogs, setMealLogs] = useState<MealLogItem[]>([]);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [savingLog, setSavingLog] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [analysisDraft, setAnalysisDraft] = useState<MealPhotoAnalysis | null>(null);
  const [draftCalories, setDraftCalories] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, np, mp, logs] = await Promise.all([
        apiFetch<NutritionSummary>("/nutrition/summary"),
        apiFetch<NutritionProfile>("/nutrition-profile"),
        apiFetch<MealPlan[]>("/meal-plans?limit=1"),
        apiFetch<MealLogItem[]>("/nutrition/meal-logs/today"),
      ]);
      setSummary(s);
      setTodayPlan(mp[0] || null);
      setMealLogs(logs);
      if (np.daily_budget_vnd) setBudget(String(np.daily_budget_vnd));
      if (np.custom_target_calories) setCustomKcal(String(Math.round(np.custom_target_calories)));
      else if (s.target_calories) setCustomKcal(String(Math.round(s.target_calories)));
      if (np.daily_burn_goal_kcal) setBurnGoalKcal(String(Math.round(np.daily_burn_goal_kcal)));
      if (s.latest_calculation) {
        setCalcResult(s.latest_calculation);
        if (s.latest_calculation.age_years_snapshot) setAge(s.latest_calculation.age_years_snapshot);
        if (s.latest_calculation.height_cm_snapshot) setHeightCm(s.latest_calculation.height_cm_snapshot);
        if (s.latest_calculation.weight_kg_snapshot) setWeightKg(s.latest_calculation.weight_kg_snapshot);
        if (s.latest_calculation.activity_level_snapshot) {
          setActivityLevel(s.latest_calculation.activity_level_snapshot);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu dinh dưỡng");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    setCalculating(true);
    setError(null);
    try {
      const res = await apiFetch<NutritionCalculation>("/nutrition/calculations", {
        method: "POST",
        body: JSON.stringify({
          age,
          gender,
          height_cm: heightCm,
          weight_kg: weightKg,
          activity_level: activityLevel,
          goal,
        }),
      });
      setCalcResult(res);
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tính toán dinh dưỡng");
    } finally {
      setCalculating(false);
    }
  }

  async function handleSaveBudget(e: React.FormEvent) {
    e.preventDefault();
    const budgetNum = Number(budget);
    if (!budgetNum || budgetNum < 10000) {
      setError("Ngân sách tối thiểu 10.000đ");
      return;
    }
    setSavingBudget(true);
    setError(null);
    try {
      await apiFetch("/nutrition-profile", {
        method: "PATCH",
        body: JSON.stringify({ daily_budget_vnd: budgetNum }),
      });
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu ngân sách");
    } finally {
      setSavingBudget(false);
    }
  }

  async function handleSaveKcalGoals(e: React.FormEvent) {
    e.preventDefault();
    const intakeNum = Number(customKcal);
    const burnNum = Number(burnGoalKcal);
    if (!intakeNum || intakeNum < 800 || intakeNum > 10000) {
      setError("Mục tiêu ăn uống cần từ 800 đến 10.000 kcal");
      return;
    }
    if (!burnNum || burnNum < 50 || burnNum > 5000) {
      setError("Mục tiêu tập đốt cần từ 50 đến 5.000 kcal");
      return;
    }
    setSavingGoals(true);
    setError(null);
    try {
      await apiFetch("/nutrition-profile", {
        method: "PATCH",
        body: JSON.stringify({
          custom_target_calories: intakeNum,
          daily_burn_goal_kcal: burnNum,
        }),
      });
      void mutate("/home/summary");
      void mutate("/nutrition/summary");
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu mục tiêu kcal");
    } finally {
      setSavingGoals(false);
    }
  }

  async function handleToggleConsumed(itemId: string) {
    setError(null);
    try {
      const updated = await apiFetch<{ id: string; is_consumed: boolean }>(
        `/meal-plan-items/${itemId}/consume`,
        { method: "POST" }
      );
      setTodayPlan((prev) =>
        prev
          ? {
            ...prev,
            meals: prev.meals.map((m) => ({
              ...m,
              items: m.items.map((it) =>
                it.id === itemId ? { ...it, is_consumed: updated.is_consumed } : it
              ),
            })),
          }
          : prev
      );
      void mutate("/home/summary");
      void mutate("/nutrition/summary");
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật trạng thái đã ăn");
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function openCamera() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setError("Không thể mở camera. Bạn có thể bấm Chọn ảnh từ máy.");
    }
  }

  async function analyzeBlob(blob: Blob) {
    setAnalyzingPhoto(true);
    setError(null);
    try {
      const compressed = await compressImageToJpeg(blob);
      const preview = URL.createObjectURL(compressed);
      setPhotoPreviewUrl(preview);

      const formData = new FormData();
      formData.append("file", compressed, "meal.jpg");
      const token = getToken();
      const res = await fetch(`${API_URL}/nutrition/analyze-meal-photo`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || `Lỗi phân tích ảnh (${res.status})`);
      }
      const data = (await res.json()) as MealPhotoAnalysis;
      setAnalysisDraft(data);
      setDraftCalories(String(Math.round(data.calories)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể ước tính kcal từ ảnh");
    } finally {
      setAnalyzingPhoto(false);
    }
  }

  async function captureFromCamera() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();
    canvas.toBlob(
      (blob) => {
        if (blob) void analyzeBlob(blob);
      },
      "image/jpeg",
      0.85
    );
  }

  async function handleSaveMealLog(e: React.FormEvent) {
    e.preventDefault();
    if (!analysisDraft) return;
    const kcalNum = Number(draftCalories);
    if (!kcalNum || kcalNum < 0) {
      setError("Vui lòng nhập số kcal hợp lệ");
      return;
    }
    setSavingLog(true);
    setError(null);
    try {
      await apiFetch("/nutrition/meal-logs", {
        method: "POST",
        body: JSON.stringify({
          meal_name: analysisDraft.meal_name,
          estimated_grams: analysisDraft.estimated_grams,
          calories: kcalNum,
          protein_g: analysisDraft.protein_g,
          carbs_g: analysisDraft.carbs_g,
          fat_g: analysisDraft.fat_g,
          notes: analysisDraft.notes,
        }),
      });
      setAnalysisDraft(null);
      setPhotoPreviewUrl(null);
      void mutate("/home/summary");
      void mutate("/nutrition/summary");
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu bữa ăn");
    } finally {
      setSavingLog(false);
    }
  }

  async function handleDeleteMealLog(logId: string) {
    if (!window.confirm("Bạn có chắc muốn xóa bữa ăn đã ghi này?")) return;
    try {
      await apiFetch(`/nutrition/meal-logs/${logId}`, { method: "DELETE" });
      void mutate("/home/summary");
      void mutate("/nutrition/summary");
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa bữa ăn");
    }
  }

  const pCal = (summary?.protein_g || 0) * 4;
  const cCal = (summary?.carbs_g || 0) * 4;
  const fCal = (summary?.fat_g || 0) * 9;
  const totalMacroCal = Math.max(1, pCal + cCal + fCal);

  return (
    <AppShell
      title="Trung tâm dinh dưỡng"
      rightSlot={
        <Link
          href="/meal-planner"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold"
        >
          <Utensils className="w-3.5 h-3.5" /> Thực đơn
        </Link>
      }
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadSummary} />}

      {!loading && (
        <div className="space-y-4">
          {summary?.target_calories && (
            <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--on-surface-variant)]">Mục tiêu hiện tại</p>
              <p className="text-2xl font-bold font-mono-num text-[var(--primary)]">
                {Math.round(summary.target_calories)} kcal / ngày
              </p>
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--surface-low)]">
                <div style={{ width: `${(pCal / totalMacroCal) * 100}%` }} className="bg-[var(--forest-green)]" />
                <div style={{ width: `${(cCal / totalMacroCal) * 100}%` }} className="bg-[var(--fresh-lime)]" />
                <div style={{ width: `${(fCal / totalMacroCal) * 100}%` }} className="bg-amber-400" />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-[var(--surface-low)] rounded-xl p-2">
                  Protein: <strong className="font-mono-num">{Math.round(summary.protein_g || 0)}g</strong>
                </div>
                <div className="bg-[var(--surface-low)] rounded-xl p-2">
                  Carbs: <strong className="font-mono-num">{Math.round(summary.carbs_g || 0)}g</strong>
                </div>
                <div className="bg-[var(--surface-low)] rounded-xl p-2">
                  Fat: <strong className="font-mono-num">{Math.round(summary.fat_g || 0)}g</strong>
                </div>
              </div>
            </div>
          )}

          {/* Today's Kcal Tracking (Intake vs Burned) */}
          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
            <p className="text-sm font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[var(--forest-green)]" /> Theo dõi Kcal hôm nay (ước tính)
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-[var(--surface-low)] rounded-xl p-2.5">
                <p className="text-[var(--on-surface-variant)]">Ăn uống</p>
                <p className="font-bold text-sm font-mono-num mt-0.5">
                  {Math.round(summary?.today_intake_kcal || 0)}
                </p>
                <p className="text-[10px] text-[var(--on-surface-variant)]">
                  / {Math.round(summary?.target_calories || Number(customKcal) || 0)} kcal
                </p>
              </div>
              <div className="bg-[var(--surface-low)] rounded-xl p-2.5">
                <p className="text-[var(--on-surface-variant)]">Đã tập đốt</p>
                <p className="font-bold text-sm font-mono-num text-[var(--forest-green)] mt-0.5">
                  -{Math.round(summary?.today_burned_kcal || 0)}
                </p>
                <p className="text-[10px] text-[var(--on-surface-variant)]">
                  / {Math.round(summary?.daily_burn_goal_kcal || Number(burnGoalKcal) || 0)} kcal
                </p>
              </div>
              <div className="bg-[var(--surface-low)] rounded-xl p-2.5">
                <p className="text-[var(--on-surface-variant)]">Số kcal đã tiêu thụ</p>
                <p className="font-bold text-sm font-mono-num mt-0.5">
                  {Math.round((summary?.today_intake_kcal || 0) - (summary?.today_burned_kcal || 0))}
                </p>
                <p className="text-[10px] text-[var(--on-surface-variant)]">kcal</p>
              </div>
            </div>
          </div>

          {/* Custom Daily Kcal Goals Form */}
          <form
            onSubmit={handleSaveKcalGoals}
            className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-[var(--on-surface-variant)]">
              Tự nhập mục tiêu Kcal hàng ngày
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs space-y-1">
                <span className="font-semibold">Ăn uống (kcal/ngày)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={customKcal}
                  onChange={(e) => setCustomKcal(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="2000"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num text-sm"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="font-semibold">Tập đốt (kcal/ngày)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={burnGoalKcal}
                  onChange={(e) => setBurnGoalKcal(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="300"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num text-sm"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={savingGoals}
              className="w-full py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Lưu mục tiêu Kcal
            </button>
          </form>

          <form
            onSubmit={handleSaveBudget}
            className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 flex items-end gap-2"
          >
            <label className="flex-1 text-xs space-y-1">
              <span className="font-semibold flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-[var(--forest-green)]" /> Ngân sách ăn uống / ngày (VND)
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={budget}
                onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="100000"
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={savingBudget}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center gap-1 h-[38px]"
            >
              <Save className="w-3.5 h-3.5" /> Lưu
            </button>
          </form>

          {todayPlan && todayPlan.meals.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">Thực đơn hôm nay</h2>
                <Link href="/meal-planner" className="text-xs font-semibold text-[var(--primary)]">
                  Xem &amp; Đổi món →
                </Link>
              </div>
              {todayPlan.meals.slice(0, 3).map((m) =>
                m.items.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl bg-[var(--surface-lowest)] border p-3 flex items-center gap-3 transition-colors ${item.is_consumed
                      ? "border-[var(--forest-green)] bg-[var(--forest-green)]/5"
                      : "border-[var(--outline-variant)]"
                      }`}
                  >
                    <Link
                      href="/meal-planner"
                      className="w-14 h-14 rounded-xl overflow-hidden bg-[var(--surface-low)] shrink-0"
                    >
                      {item.image_url_snapshot && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url_snapshot}
                          alt={item.food_name_snapshot}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </Link>
                    <Link href="/meal-planner" className="min-w-0 flex-1">
                      <p className="font-bold text-sm truncate">{item.food_name_snapshot}</p>
                      <p className="text-xs text-[var(--on-surface-variant)]">
                        {Math.round(item.protein_snapshot)}g Đạm • {Math.round(item.carbs_snapshot)}g Tinh bột
                      </p>
                    </Link>
                    <div className="text-right shrink-0 space-y-1">
                      <div>
                        <p className="font-bold font-mono-num text-sm text-[var(--primary)] leading-none">
                          {Math.round(item.calories_snapshot)}
                        </p>
                        <p className="text-[10px] text-[var(--on-surface-variant)]">kcal</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleConsumed(item.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${item.is_consumed
                          ? "bg-[var(--forest-green)] text-white"
                          : "bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                          }`}
                      >
                        <Check className="w-3 h-3" />
                        {item.is_consumed ? "Đã ăn" : "Đã ăn?"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Meal Photo Calorie Estimator (below Today's Menu) */}
          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
            <div className="space-y-0.5">
              <p className="text-sm font-bold flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[var(--forest-green)]" /> Chụp ảnh bữa ăn
              </p>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Ăn ngoài thực đơn? Chụp ảnh để AI ước tính kcal.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={openCamera}
                disabled={analyzingPhoto}
                className="py-2.5 px-3 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5" /> Chụp ảnh
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={analyzingPhoto}
                className="py-2.5 px-3 rounded-xl bg-[var(--surface-low)] border border-[var(--outline-variant)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" /> Chọn ảnh
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void analyzeBlob(file);
                  e.target.value = "";
                }}
              />
            </div>

            {cameraOpen && (
              <div className="rounded-xl overflow-hidden bg-black space-y-2 p-2">
                <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg max-h-64 object-cover" />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="flex-1 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold"
                  >
                    Chụp &amp; Phân tích
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 rounded-xl bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Đóng
                  </button>
                </div>
              </div>
            )}

            {analyzingPhoto && (
              <div className="rounded-xl p-3 bg-[var(--surface-low)] flex items-center gap-2 text-xs text-[var(--on-surface-variant)]">
                <Loader2 className="w-4 h-4 animate-spin" /> Đang nhận diện món ăn &amp; ước tính kcal...
              </div>
            )}

            {analysisDraft && (
              <form
                onSubmit={handleSaveMealLog}
                className="rounded-xl bg-[var(--surface-low)] p-3 space-y-2.5 border border-[var(--outline-variant)]"
              >
                <div className="flex items-start gap-3">
                  {photoPreviewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoPreviewUrl}
                      alt={analysisDraft.meal_name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <input
                      type="text"
                      value={analysisDraft.meal_name}
                      onChange={(e) =>
                        setAnalysisDraft({ ...analysisDraft, meal_name: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--surface-lowest)] text-sm font-bold"
                    />
                    <p className="text-[11px] text-[var(--on-surface-variant)]">
                      ~{Math.round(analysisDraft.estimated_grams)}g • Đạm {Math.round(analysisDraft.protein_g)}g • Tinh bột {Math.round(analysisDraft.carbs_g)}g • Béo {Math.round(analysisDraft.fat_g)}g
                    </p>
                  </div>
                </div>
                {analysisDraft.notes && (
                  <p className="text-xs text-[var(--on-surface-variant)]">{analysisDraft.notes}</p>
                )}
                <div className="flex items-center gap-2">
                  <label className="flex-1 text-xs space-y-1">
                    <span className="font-semibold">Kcal ước tính (có thể sửa):</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftCalories}
                      onChange={(e) => setDraftCalories(e.target.value.replace(/[^\d]/g, ""))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--surface-lowest)] font-mono-num text-sm"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingLog}
                    className="self-end px-3.5 py-2 rounded-xl bg-[var(--forest-green)] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Cộng vào hôm nay
                  </button>
                </div>
              </form>
            )}

            {mealLogs.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-semibold text-[var(--on-surface-variant)]">
                  Bữa ăn đã chụp hôm nay ({mealLogs.length})
                </p>
                {mealLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-low)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{log.meal_name}</p>
                      <p className="text-[11px] text-[var(--on-surface-variant)]">
                        {Math.round(log.protein_g)}g Đạm • {Math.round(log.carbs_g)}g Tinh bột
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold font-mono-num text-[var(--primary)]">
                        +{Math.round(log.calories)} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteMealLog(log.id)}
                        aria-label="Xóa bữa ăn"
                        className="p-1 rounded-lg text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleCalculate}
            className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3"
          >
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[var(--forest-green)]" /> Tính BMI / BMR / TDEE &amp; Macros
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Tuổi</span>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Giới tính</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)]"
                >
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                  <option value="OTHER">Khác</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Chiều cao (cm)</span>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Cân nặng (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Vận động</span>
                <select
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)]"
                >
                  <option value="SEDENTARY">Ít vận động</option>
                  <option value="LIGHT">Nhẹ</option>
                  <option value="MODERATE">Trung bình</option>
                  <option value="ACTIVE">Năng động</option>
                  <option value="VERY_ACTIVE">Rất năng động</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Mục tiêu</span>
                <select
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)]"
                >
                  <option value="LOSE_FAT">Giảm mỡ</option>
                  <option value="MAINTAIN">Giữ dáng</option>
                  <option value="GAIN_MUSCLE">Tăng cơ</option>
                </select>
              </label>
            </div>
            <button
              type="submit"
              disabled={calculating}
              className="w-full py-2.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold"
            >
              {calculating ? "Đang tính..." : "Tính & Lưu chỉ số"}
            </button>

            {calcResult && (
              <div className="pt-2 border-t border-[var(--outline-variant)] grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-[var(--primary-container)]/50 p-2 rounded-xl">
                  BMI: <strong className="font-mono-num">{calcResult.bmi}</strong>
                </div>
                <div className="bg-[var(--primary-container)]/50 p-2 rounded-xl">
                  BMR: <strong className="font-mono-num">{Math.round(calcResult.bmr)}</strong>
                </div>
                <div className="bg-[var(--primary-container)]/50 p-2 rounded-xl">
                  TDEE: <strong className="font-mono-num">{Math.round(calcResult.tdee)}</strong>
                </div>
              </div>
            )}
          </form>
        </div>
      )}
    </AppShell>
  );
}
