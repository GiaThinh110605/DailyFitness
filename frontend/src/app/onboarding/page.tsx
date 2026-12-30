"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import type { Equipment } from "@/lib/types";

const GOALS = [
  { value: "LOSE_FAT", label: "Giảm mỡ / Giảm cân" },
  { value: "GAIN_MUSCLE", label: "Tăng cơ / Tăng sức mạnh" },
  { value: "MAINTAIN", label: "Giữ vóc dáng & Sức khỏe" },
];

const ACTIVITIES = [
  { value: "SEDENTARY", label: "Ít vận động (văn phòng)" },
  { value: "LIGHT", label: "Nhẹ nhàng (1–2 buổi/tuần)" },
  { value: "MODERATE", label: "Trung bình (3–4 buổi/tuần)" },
  { value: "ACTIVE", label: "Năng động (5–6 buổi/tuần)" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(65);
  const [goalType, setGoalType] = useState("MAINTAIN");
  const [activityLevel, setActivityLevel] = useState("MODERATE");
  const [allEquipment, setAllEquipment] = useState<Equipment[]>([]);
  const [selectedEqIds, setSelectedEqIds] = useState<string[]>([]);
  const [dailyBudgetVnd, setDailyBudgetVnd] = useState(80000);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Equipment[]>("/equipment")
      .then(setAllEquipment)
      .catch(() => {});
  }, []);

  function toggleEq(id: string) {
    setSelectedEqIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleFinish() {
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/me", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName || undefined,
          gender,
          height_cm: heightCm,
          activity_level: activityLevel,
        }),
      });
      await apiFetch("/weight-records", {
        method: "POST",
        body: JSON.stringify({ weight_kg: weightKg, source: "MANUAL", note: "Onboarding" }),
      });
      await apiFetch("/fitness-goals", {
        method: "POST",
        body: JSON.stringify({
          goal_type: goalType,
          start_date: new Date().toISOString().slice(0, 10),
        }),
      });
      if (selectedEqIds.length > 0) {
        await apiFetch("/me/equipment", {
          method: "PUT",
          body: JSON.stringify({ equipment_ids: selectedEqIds }),
        });
      }
      await apiFetch("/nutrition-profile", {
        method: "PATCH",
        body: JSON.stringify({ daily_budget_vnd: dailyBudgetVnd }),
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu hồ sơ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Thiết lập hồ sơ"
      backHref="/"
      hideBottomNav
      rightSlot={
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] text-xs font-semibold">
            Bước {step} / 4
          </span>
          <Link href="/" className="text-xs font-semibold text-[var(--on-surface-variant)]">
            Bỏ qua
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-4 gap-1.5 mb-6">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`h-1.5 rounded-full ${s <= step ? "bg-[var(--forest-green)]" : "bg-[var(--surface-container)]"}`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Thông tin cơ bản</h2>
          <p className="text-sm text-[var(--on-surface-variant)]">Giúp hệ thống tính toán chỉ số cơ thể chính xác.</p>
          <div className="bg-[var(--surface-lowest)] rounded-2xl border border-[var(--outline-variant)] p-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Tên của bạn</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nhập họ tên..."
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-low)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Giới tính</label>
              <div className="grid grid-cols-3 gap-2">
                {(["MALE", "FEMALE", "OTHER"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`py-2 rounded-xl text-sm font-semibold border ${
                      gender === g
                        ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                        : "bg-[var(--surface-low)] text-[var(--on-surface)] border-transparent"
                    }`}
                  >
                    {g === "MALE" ? "Nam" : g === "FEMALE" ? "Nữ" : "Khác"}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm font-semibold mb-1">
                <span>Chiều cao</span>
                <span className="font-mono-num text-[var(--primary)]">{heightCm} cm</span>
              </div>
              <input
                type="range"
                min={140}
                max={210}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full accent-[var(--forest-green)]"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm font-semibold mb-1">
                <span>Cân nặng hiện tại</span>
                <span className="font-mono-num text-[var(--primary)]">{weightKg} kg</span>
              </div>
              <input
                type="range"
                min={35}
                max={150}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full accent-[var(--forest-green)]"
              />
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Mục tiêu của bạn</h2>
          <div className="space-y-2.5">
            {GOALS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => setGoalType(g.value)}
                className={`w-full text-left p-4 rounded-2xl border font-semibold text-sm ${
                  goalType === g.value
                    ? "bg-[var(--primary-container)]/60 border-[var(--forest-green)] text-[var(--on-primary-container)]"
                    : "bg-[var(--surface-lowest)] border-[var(--outline-variant)]"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Trình độ &amp; Thiết bị</h2>
          <div className="space-y-2">
            {ACTIVITIES.map((a) => (
              <button
                key={a.value}
                type="button"
                onClick={() => setActivityLevel(a.value)}
                className={`w-full text-left p-3.5 rounded-2xl border font-semibold text-sm ${
                  activityLevel === a.value
                    ? "bg-[var(--primary-container)]/60 border-[var(--forest-green)] text-[var(--on-primary-container)]"
                    : "bg-[var(--surface-lowest)] border-[var(--outline-variant)]"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
          {allEquipment.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-bold text-[var(--on-surface-variant)] mb-2">Thiết bị bạn có sẵn</p>
              <div className="flex flex-wrap gap-2">
                {allEquipment.map((eq) => {
                  const selected = selectedEqIds.includes(eq.id);
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => toggleEq(eq.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 border ${
                        selected
                          ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                          : "bg-[var(--surface-lowest)] border-[var(--outline-variant)]"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {eq.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Ngân sách dinh dưỡng</h2>
          <div className="bg-[var(--surface-lowest)] rounded-2xl border border-[var(--outline-variant)] p-4 space-y-3">
            <div className="flex justify-between text-sm font-semibold">
              <span>Ngân sách ăn uống / ngày</span>
              <span className="font-mono-num text-[var(--primary)]">{dailyBudgetVnd.toLocaleString("vi-VN")} đ</span>
            </div>
            <input
              type="range"
              min={30000}
              max={250000}
              step={5000}
              value={dailyBudgetVnd}
              onChange={(e) => setDailyBudgetVnd(Number(e.target.value))}
              className="w-full accent-[var(--forest-green)]"
            />
          </div>
        </div>
      )}

      {error && <p className="mt-4 text-xs text-[var(--error)] bg-[var(--error-container)]/50 p-3 rounded-xl">{error}</p>}

      <div className="mt-6 flex gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="px-5 py-3 rounded-xl bg-[var(--surface-low)] text-sm font-semibold"
          >
            Quay lại
          </button>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => (step < 4 ? setStep((s) => s + 1) : handleFinish())}
          className="flex-1 py-3 rounded-full bg-[var(--primary)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          {saving ? "Đang lưu..." : step < 4 ? "Tiếp tục" : "Hoàn tất thiết lập"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </AppShell>
  );
}
