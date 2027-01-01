"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeftRight, Check, Plus, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { mutate } from "swr";
import { AppShell } from "@/components/AppShell";
import { ConfirmModal } from "@/components/ConfirmModal";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import type { FoodItem, MealPlan } from "@/lib/types";

type PlannerTab = "today" | "week" | "grocery";
type DietGoal = "BALANCED" | "GAIN_MUSCLE" | "LOSE_FAT" | "BUDGET";
type FoodFilter = "ALL" | "HIGH_PROTEIN" | "LOW_CAL" | "CHEAP";

const MEAL_TYPE_VI: Record<string, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};

export default function MealPlannerPage() {
  const [tab, setTab] = useState<PlannerTab>("today");
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [name, setName] = useState("Thực đơn tập Gym");
  const [goal, setGoal] = useState<DietGoal>("GAIN_MUSCLE");
  const [budget, setBudget] = useState(100000);
  const [days, setDays] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  // Swap / custom picker drawer
  const [swapTargetItemId, setSwapTargetItemId] = useState<string | null>(null);
  const [foodSearch, setFoodSearch] = useState("");
  const [foodFilter, setFoodFilter] = useState<FoodFilter>("ALL");

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [justSwappedId, setJustSwappedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, foodList] = await Promise.all([
        apiFetch<MealPlan[]>("/meal-plans"),
        apiFetch<FoodItem[]>("/foods"),
      ]);
      setPlans(data);
      setFoods(foodList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải thực đơn");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      await apiFetch<MealPlan>("/meal-plans/generate", {
        method: "POST",
        body: JSON.stringify({
          name,
          start_date: new Date().toISOString().slice(0, 10),
          days,
          daily_budget_vnd: budget,
          goal,
        }),
      });
      setShowCreate(false);
      await loadPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo thực đơn");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSwap(itemId: string, chosenFoodId?: string) {
    setSwappingId(itemId);
    setError(null);
    try {
      const updated = await apiFetch<MealPlan["meals"][number]["items"][number]>(
        `/meal-plan-items/${itemId}/swap`,
        {
          method: "POST",
          body: chosenFoodId ? JSON.stringify({ food_id: chosenFoodId }) : undefined,
        }
      );
      setSwapTargetItemId(null);
      setPlans((prev) =>
        prev.map((p) => ({
          ...p,
          meals: p.meals.map((m) => ({
            ...m,
            items: m.items.map((it) => (it.id === itemId ? updated : it)),
          })),
        }))
      );
      void mutate("/home/summary");
      void mutate("/nutrition/summary");
      setJustSwappedId(itemId);
      setTimeout(() => {
        setJustSwappedId((cur) => (cur === itemId ? null : cur));
      }, 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đổi món");
    } finally {
      setSwappingId(null);
    }
  }

  async function handleToggleConsumed(itemId: string) {
    setError(null);
    try {
      const updated = await apiFetch<{ id: string; is_consumed: boolean }>(
        `/meal-plan-items/${itemId}/consume`,
        { method: "POST" }
      );
      setPlans((prev) =>
        prev.map((p) => ({
          ...p,
          meals: p.meals.map((m) => ({
            ...m,
            items: m.items.map((it) =>
              it.id === itemId ? { ...it, is_consumed: updated.is_consumed } : it
            ),
          })),
        }))
      );
      void mutate("/home/summary");
      void mutate("/nutrition/summary");
      setJustSwappedId(itemId);
      setTimeout(() => {
        setJustSwappedId((cur) => (cur === itemId ? null : cur));
      }, 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật trạng thái đã ăn");
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/meal-plans/${id}`, { method: "DELETE" });
      await loadPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa thực đơn");
    }
  }

  const activePlan = plans[0] || null;
  const firstDate = activePlan?.meals[0]?.meal_date;
  const todayMeals = activePlan ? activePlan.meals.filter((m) => m.meal_date === firstDate) : [];
  const displayedMeals = tab === "today" ? todayMeals : activePlan?.meals || [];

  const todayCost = todayMeals.reduce(
    (sum, m) => sum + m.items.reduce((s, i) => s + i.cost_snapshot_vnd, 0),
    0
  );
  const todayCal = todayMeals.reduce(
    (sum, m) => sum + m.items.reduce((s, i) => s + i.calories_snapshot, 0),
    0
  );
  const todayPro = todayMeals.reduce(
    (sum, m) => sum + m.items.reduce((s, i) => s + i.protein_snapshot, 0),
    0
  );
  const budgetPct = activePlan?.daily_budget_vnd
    ? Math.min(100, Math.round((todayCost / activePlan.daily_budget_vnd) * 100))
    : 0;

  const groceryMap = new Map<string, { name: string; count: number; totalCost: number }>();
  for (const meal of activePlan?.meals || []) {
    for (const item of meal.items) {
      const existing = groceryMap.get(item.food_name_snapshot);
      if (existing) {
        existing.count += 1;
        existing.totalCost += item.cost_snapshot_vnd;
      } else {
        groceryMap.set(item.food_name_snapshot, {
          name: item.food_name_snapshot,
          count: 1,
          totalCost: item.cost_snapshot_vnd,
        });
      }
    }
  }
  const groceryList = Array.from(groceryMap.values());

  const filteredFoods = foods.filter((f) => {
    if (foodSearch.trim() && !f.name.toLowerCase().includes(foodSearch.trim().toLowerCase())) {
      return false;
    }
    const servingCal = (f.calories_per_100g * f.serving_grams) / 100;
    const servingPro = (f.protein_per_100g * f.serving_grams) / 100;
    if (foodFilter === "HIGH_PROTEIN") return servingPro >= 30;
    if (foodFilter === "LOW_CAL") return servingCal <= 450;
    if (foodFilter === "CHEAP") return f.estimated_price_vnd_per_serving <= 30000;
    return true;
  });

  return (
    <AppShell
      title="Thực đơn dự kiến"
      backHref="/nutrition"
      rightSlot={
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="px-3 py-1.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Tạo mới
        </button>
      }
    >
      {showCreate && (
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3 mb-4"
        >
          <h2 className="font-bold text-sm">Tạo thực đơn theo chế độ &amp; ngân sách</h2>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
          />
          <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
            {(
              [
                { value: "GAIN_MUSCLE", label: "Tăng cơ (Giàu đạm)" },
                { value: "LOSE_FAT", label: "Giảm mỡ (Ít calo)" },
                { value: "BALANCED", label: "Cân bằng dinh dưỡng" },
                { value: "BUDGET", label: "Tiết kiệm tối đa" },
              ] as const
            ).map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => setGoal(g.value)}
                className={`py-2 px-2.5 rounded-xl border ${
                  goal === g.value
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "bg-[var(--surface-low)] border-transparent"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Ngân sách / ngày (VND)</span>
              <input
                type="number"
                min={30000}
                step={5000}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Số ngày (1–7)</span>
              <input
                type="number"
                min={1}
                max={7}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-low)] font-mono-num"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 rounded-full bg-[var(--primary)] text-white text-sm font-semibold"
          >
            {generating ? "Đang tạo thực đơn..." : "Tạo thực đơn"}
          </button>
        </form>
      )}

      {/* 3-tab Stitch bar */}
      <div className="grid grid-cols-3 bg-[var(--surface-low)] p-1 rounded-full mb-4 text-xs font-semibold">
        {(
          [
            { key: "today", label: "Hôm nay" },
            { key: "week", label: "Cả tuần" },
            { key: "grocery", label: "Đi chợ" },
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
      {error && <ErrorState message={error} onRetry={loadPlans} />}

      {!loading && !error && !activePlan && (
        <EmptyState
          title="Chưa có thực đơn nào"
          description="Bấm nút + Tạo mới ở góc trên để sinh thực đơn phù hợp chế độ tập & ngân sách."
        />
      )}

      {!loading && activePlan && (
        <div className="space-y-4">
          {/* Summary Card */}
          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[var(--on-surface-variant)]">Chi phí ước tính / ngày</p>
              <p className="text-2xl font-bold font-mono-num text-[var(--on-surface)] mt-0.5">
                {todayCost.toLocaleString("vi-VN")}đ
              </p>
              <p className="text-xs text-[var(--on-surface-variant)] font-mono-num mt-0.5">
                ~{Math.round(todayCal)} kcal • ~{Math.round(todayPro)}g Đạm
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="22" fill="none" stroke="var(--surface-low)" strokeWidth="5" />
                  <circle
                    cx="28"
                    cy="28"
                    r="22"
                    fill="none"
                    stroke="var(--forest-green)"
                    strokeWidth="5"
                    strokeDasharray="138"
                    strokeDashoffset={138 - (138 * budgetPct) / 100}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[11px] font-bold font-mono-num text-[var(--primary)]">
                  {budgetPct}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(activePlan.id)}
                className="p-2 rounded-full text-[var(--error)] hover:bg-[var(--error-container)]/40"
                aria-label="Xóa thực đơn"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {tab !== "grocery" ? (
            <div className="space-y-4">
              {displayedMeals.map((meal) =>
                meal.items.map((item) => {
                  const isSwappingThis = swappingId === item.id;
                  const isJustSwapped = justSwappedId === item.id;
                  return (
                  <div
                    key={item.id}
                    className={`rounded-2xl bg-[var(--surface-lowest)] border overflow-hidden shadow-xs transition-all ${
                      isJustSwapped
                        ? "border-[var(--fresh-lime)] ring-2 ring-[var(--fresh-lime)]/60"
                        : "border-[var(--outline-variant)]"
                    }`}
                  >
                    <div className="relative h-40 bg-[var(--surface-low)]">
                      {item.image_url_snapshot && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url_snapshot}
                          alt={item.food_name_snapshot}
                          className={`w-full h-full object-cover transition-opacity ${
                            isSwappingThis ? "opacity-45" : "opacity-100"
                          }`}
                        />
                      )}
                      {isSwappingThis && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
                          <span className="px-3 py-1.5 rounded-full bg-black/75 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                            <ArrowLeftRight className="w-3.5 h-3.5 animate-spin text-[var(--fresh-lime)]" />
                            Đang đổi món...
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
                        <span className="px-2.5 py-1 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-[11px] font-bold">
                          {MEAL_TYPE_VI[meal.meal_type] || meal.meal_type}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#191c1c] text-xs font-bold font-mono-num">
                          ~{item.cost_snapshot_vnd.toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <p className="font-bold text-base leading-tight">{item.food_name_snapshot}</p>
                        <p className="text-xs text-white/90 font-mono-num mt-0.5">
                          ~{Math.round(item.calories_snapshot)} kcal • ~{Math.round(item.protein_snapshot)}g Đạm
                        </p>
                      </div>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--on-surface-variant)] truncate">
                        {item.price_source || "Chợ / GrabFood"}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleConsumed(item.id)}
                          className={`px-2.5 py-1 rounded-full font-semibold inline-flex items-center gap-1 transition-colors ${
                            item.is_consumed
                              ? "bg-[var(--forest-green)] text-white"
                              : "bg-[var(--surface-low)] hover:bg-[var(--surface-high)]"
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          {item.is_consumed ? "Đã ăn" : "Đã ăn?"}
                        </button>
                        <button
                          type="button"
                          disabled={isSwappingThis}
                          onClick={() => handleSwap(item.id)}
                          className="px-2.5 py-1 rounded-full bg-[var(--surface-low)] hover:bg-[var(--surface-high)] font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                        >
                          <ArrowLeftRight className={`w-3 h-3 text-[var(--primary)] ${isSwappingThis ? "animate-spin" : ""}`} />
                          {isSwappingThis ? "Đang đổi..." : "Đổi nhanh"}
                        </button>
                        <button
                          type="button"
                          disabled={isSwappingThis}
                          onClick={() => setSwapTargetItemId(item.id)}
                          className="px-2.5 py-1 rounded-full bg-[var(--primary)] text-white font-semibold disabled:opacity-60"
                        >
                          Chọn theo yêu cầu
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--outline-variant)]">
                <span className="font-bold text-sm inline-flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4 text-[var(--forest-green)]" /> Danh sách đi chợ / đặt món
                </span>
                <span className="text-xs font-bold font-mono-num text-[var(--primary)]">
                  ~{groceryList.reduce((s, g) => s + g.totalCost, 0).toLocaleString("vi-VN")}đ
                </span>
              </div>
              {groceryList.map((g) => (
                <label
                  key={g.name}
                  className="flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-[var(--surface-low)] text-xs cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={!!checkedItems[g.name]}
                      onChange={(e) => setCheckedItems((prev) => ({ ...prev, [g.name]: e.target.checked }))}
                      className="accent-[var(--forest-green)]"
                    />
                    <span className={checkedItems[g.name] ? "line-through opacity-60 font-semibold" : "font-semibold"}>
                      {g.name} (×{g.count})
                    </span>
                  </span>
                  <span className="font-mono-num shrink-0">~{g.totalCost.toLocaleString("vi-VN")}đ</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Custom Food Picker Drawer (Chọn món theo yêu cầu) */}
      {swapTargetItemId && (
        <div className="fixed inset-0 z-30 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-[430px] bg-[var(--surface-lowest)] rounded-t-3xl p-4 max-h-[82vh] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Chọn món theo yêu cầu ({filteredFoods.length})</h3>
              <button
                type="button"
                onClick={() => setSwapTargetItemId(null)}
                className="p-1.5 rounded-full bg-[var(--surface-low)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--outline)] absolute left-3 top-2.5" />
              <input
                type="search"
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                placeholder="Tìm món ăn (ức gà, bò, trứng...)"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-low)] text-sm"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 text-xs font-semibold">
              {(
                [
                  { k: "ALL", label: "Tất cả" },
                  { k: "HIGH_PROTEIN", label: "Giàu đạm (≥30g)" },
                  { k: "LOW_CAL", label: "Ít calo (≤450)" },
                  { k: "CHEAP", label: "Tiết kiệm (≤30k)" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setFoodFilter(f.k)}
                  className={`px-3 py-1 rounded-full whitespace-nowrap ${
                    foodFilter === f.k ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-low)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="overflow-y-auto space-y-2 flex-1">
              {filteredFoods.map((f) => {
                const cal = Math.round((f.calories_per_100g * f.serving_grams) / 100);
                const pro = Math.round((f.protein_per_100g * f.serving_grams) / 100);
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={swappingId === swapTargetItemId}
                    onClick={() => handleSwap(swapTargetItemId, f.id)}
                    className="w-full text-left rounded-2xl bg-[var(--surface-low)] p-2.5 flex items-center gap-3 hover:bg-[var(--primary-container)]/40"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-black/10 shrink-0">
                      {f.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={f.image_url} alt={f.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs truncate">{f.name}</p>
                      <p className="text-[11px] text-[var(--on-surface-variant)] font-mono-num">
                        ~{cal} kcal • ~{pro}g Đạm
                      </p>
                      <p className="text-[10px] text-[var(--outline)] truncate">{f.price_source}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--surface-lowest)] font-bold font-mono-num text-xs shrink-0">
                      ~{f.estimated_price_vnd_per_serving.toLocaleString("vi-VN")}đ
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={!!confirmDeleteId}
        description="Bạn có chắc muốn xóa thực đơn này?"
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={async () => {
          if (!confirmDeleteId) return;
          const id = confirmDeleteId;
          setConfirmDeleteId(null);
          await handleDelete(id);
        }}
      />
    </AppShell>
  );
}
