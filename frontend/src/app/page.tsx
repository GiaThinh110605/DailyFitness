"use client";

import Link from "next/link";
import useSWR from "swr";
import { Dumbbell, Flame, Play, Scale, Utensils, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, LoadingState } from "@/components/StateViews";
import type { HomeSummary, NutritionSummary, WorkoutPlan, WorkoutScheduleResponse } from "@/lib/types";

const DAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function HomePage() {
  const {
    data: home = null,
    error: homeErr,
    isLoading: homeLoading,
    mutate: mutateHome,
  } = useSWR<HomeSummary>("/home/summary");
  const { data: nutrition = null, mutate: mutateNutrition } = useSWR<NutritionSummary>("/nutrition/summary");
  const { data: schedule = null, mutate: mutateSchedule } = useSWR<WorkoutScheduleResponse>("/workout-schedule");
  const { data: plans = [], mutate: mutatePlans } = useSWR<WorkoutPlan[]>("/workout-plans?scope=mine&limit=1");

  const loading = homeLoading && !home;
  const error = homeErr instanceof Error ? homeErr.message : null;

  function loadData() {
    void mutateHome();
    void mutateNutrition();
    void mutateSchedule();
    void mutatePlans();
  }

  const targetCal = nutrition?.target_calories ? Math.round(nutrition.target_calories) : 0;

  return (
    <AppShell
      title="AI Fitness Companion"
      rightSlot={
        <Link
          href="/onboarding"
          className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
        >
          Thiết lập
        </Link>
      }
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadData} />}

      {!loading && !error && home && (
        <div className="space-y-4">
          {/* Greeting & Goal */}
          <section className="rounded-2xl bg-gradient-to-br from-[#115239] to-[var(--forest-green)] text-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-white/80">Xin chào,</p>
                <h2 className="text-xl font-bold mt-0.5">{home.profile.full_name || "Người dùng mới"}</h2>
              </div>
              {home.active_goal && (
                <span className="px-3 py-1 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold">
                  {home.active_goal.goal_type}
                </span>
              )}
            </div>

            {schedule && (
              <div className="grid grid-cols-7 gap-1.5 mt-4">
                {schedule.days.map((d, idx) => (
                  <div
                    key={d.date}
                    className={`rounded-xl py-1.5 text-center text-[11px] font-semibold ${
                      d.status === "COMPLETED"
                        ? "bg-[var(--fresh-lime)] text-[var(--on-lime-container)]"
                        : "bg-white/12 text-white/90"
                    }`}
                  >
                    <div>{DAY_LABELS[idx] || ""}</div>
                    <div className="font-mono-num text-[10px] opacity-80">{d.date.slice(8)}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="bg-white/12 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-white/80">
                  <Scale className="w-3.5 h-3.5" /> Cân nặng mới nhất
                </div>
                <p className="text-lg font-bold font-mono-num mt-1">
                  {home.latest_weight_kg ? `${home.latest_weight_kg} kg` : "Chưa ghi nhận"}
                </p>
              </div>
              <div className="bg-white/12 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-white/80">
                  <Dumbbell className="w-3.5 h-3.5" /> Buổi hoàn thành
                </div>
                <p className="text-lg font-bold font-mono-num mt-1">{home.workouts_completed_count}</p>
              </div>
            </div>
          </section>

          {/* Today's Workout Card */}
          <section className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[var(--forest-green)]">Buổi tập hôm nay</p>
              <h3 className="font-bold text-base mt-0.5">
                {plans[0]?.name || "Chưa có kế hoạch tập luyện"}
              </h3>
              <p className="text-xs text-[var(--on-surface-variant)]">
                {plans[0] ? `${plans[0].days.length} ngày trong kế hoạch` : "Tạo buổi tập đầu tiên từ thư viện"}
              </p>
            </div>
            <Link
              href={plans[0] ? "/workouts" : "/workouts/builder"}
              className="px-4 py-2.5 rounded-full bg-[var(--primary)] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <Play className="w-3.5 h-3.5" /> {plans[0] ? "Tập ngay" : "Tạo ngay"}
            </Link>
          </section>

          {/* Nutrition Ring & Macros */}
          <section className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Flame className="w-4 h-4 text-[var(--forest-green)]" /> Dinh dưỡng hôm nay
              </h3>
              <Link href="/nutrition" className="text-xs font-semibold text-[var(--primary)]">
                Chi tiết →
              </Link>
            </div>
            {targetCal > 0 ? (
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="var(--surface-low)" strokeWidth="8" />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="var(--forest-green)"
                      strokeWidth="8"
                      strokeDasharray="201"
                      strokeDashoffset="50"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-sm font-bold font-mono-num">{targetCal}</p>
                    <p className="text-[10px] text-[var(--on-surface-variant)]">kcal</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 flex-1 text-center">
                  <div className="bg-[var(--surface-low)] rounded-xl p-2">
                    <p className="text-[11px] text-[var(--on-surface-variant)]">Protein</p>
                    <p className="font-bold text-sm font-mono-num">{Math.round(nutrition?.protein_g || 0)}g</p>
                  </div>
                  <div className="bg-[var(--surface-low)] rounded-xl p-2">
                    <p className="text-[11px] text-[var(--on-surface-variant)]">Carbs</p>
                    <p className="font-bold text-sm font-mono-num">{Math.round(nutrition?.carbs_g || 0)}g</p>
                  </div>
                  <div className="bg-[var(--surface-low)] rounded-xl p-2">
                    <p className="text-[11px] text-[var(--on-surface-variant)]">Fat</p>
                    <p className="font-bold text-sm font-mono-num">{Math.round(nutrition?.fat_g || 0)}g</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--on-surface-variant)]">
                Chưa có tính toán calo. Hãy vào mục Dinh dưỡng để tính BMI/BMR/TDEE.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--outline-variant)] text-xs">
              <div className="bg-[var(--surface-low)] rounded-xl px-3 py-2">
                <span className="text-[var(--on-surface-variant)]">Đã ăn (ước tính): </span>
                <strong className="font-mono-num">{Math.round(home?.today_intake_kcal || 0)} kcal</strong>
              </div>
              <div className="bg-[var(--surface-low)] rounded-xl px-3 py-2">
                <span className="text-[var(--on-surface-variant)]">Đã đốt hôm nay: </span>
                <strong className="font-mono-num text-[var(--forest-green)]">
                  {Math.round(home?.today_burned_kcal || 0)} kcal
                </strong>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--outline-variant)] text-xs">
              <span className="flex items-center gap-1.5 text-[var(--on-surface-variant)]">
                <Wallet className="w-3.5 h-3.5" /> Ngân sách ăn uống/ngày
              </span>
              <span className="font-bold font-mono-num text-[var(--primary)]">
                {home.daily_budget_vnd ? `${home.daily_budget_vnd.toLocaleString("vi-VN")} đ` : "Chưa đặt"}
              </span>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="grid grid-cols-2 gap-3">
            <Link
              href="/workouts/builder"
              className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 hover:border-[var(--forest-green)] transition"
            >
              <Dumbbell className="w-5 h-5 text-[var(--forest-green)] mb-2" />
              <p className="font-bold text-sm">Tạo buổi tập</p>
              <p className="text-xs text-[var(--on-surface-variant)] mt-0.5">Chọn bài &amp; bắt đầu</p>
            </Link>
            <Link
              href="/meal-planner"
              className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 hover:border-[var(--forest-green)] transition"
            >
              <Utensils className="w-5 h-5 text-[var(--forest-green)] mb-2" />
              <p className="font-bold text-sm">Thực đơn ngân sách</p>
              <p className="text-xs text-[var(--on-surface-variant)] mt-0.5">Gợi ý theo VND</p>
            </Link>
          </section>
        </div>
      )}
    </AppShell>
  );
}
