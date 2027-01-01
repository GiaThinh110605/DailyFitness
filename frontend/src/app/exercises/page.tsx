"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAppSettings } from "@/components/AppSettingsProvider";
import { ExerciseAnimation } from "@/components/ExerciseAnimation";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import type { ExerciseListResponse, ExerciseSummary } from "@/lib/types";

const MUSCLE_FILTERS = [
  { value: "", vi: "Tất cả", en: "All" },
  { value: "Chest", vi: "Ngực", en: "Chest" },
  { value: "Quadriceps", vi: "Chân", en: "Legs" },
  { value: "Lats", vi: "Lưng", en: "Back" },
  { value: "Shoulders", vi: "Vai", en: "Shoulders" },
  { value: "Abdominals", vi: "Bụng", en: "Abs" },
];

const EQUIPMENT_FILTERS = [
  { value: "", vi: "Mọi dụng cụ", en: "All Gear" },
  { value: "Body Only", vi: "Không dụng cụ", en: "Body Only" },
  { value: "Dumbbell", vi: "Tạ đơn", en: "Dumbbell" },
  { value: "Barbell", vi: "Tạ đòn", en: "Barbell" },
  { value: "Cable", vi: "Máy cáp", en: "Cable" },
];

export default function ExercisesPage() {
  const { lang, tr, trTerm } = useAppSettings();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("");
  const [equipment, setEquipment] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [items, setItems] = useState<ExerciseSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [favIds, setFavIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (muscle) params.set("muscle", muscle);
      if (equipment) params.set("equipment", equipment);
      if (difficulty) params.set("difficulty", difficulty);
      params.set("limit", "30");
      const [listRes, favRes] = await Promise.all([
        apiFetch<ExerciseListResponse>(`/exercises?${params.toString()}`),
        apiFetch<ExerciseSummary[]>("/me/favorites/exercises"),
      ]);
      setItems(listRes.items);
      setTotal(listRes.total);
      setFavIds(new Set(favRes.map((f) => f.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load exercises");
    } finally {
      setLoading(false);
    }
  }, [query, muscle, equipment, difficulty]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  async function toggleFavorite(id: string) {
    const isFav = favIds.has(id);
    try {
      if (isFav) {
        await apiFetch(`/me/favorites/exercises/${id}`, { method: "DELETE" });
        setFavIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } else {
        await apiFetch(`/me/favorites/exercises/${id}`, { method: "PUT" });
        setFavIds((prev) => new Set(prev).add(id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update favorite");
    }
  }

  return (
    <AppShell
      title={tr("ex_library")}
      backHref="/workouts"
      rightSlot={
        <span className="px-2.5 py-1 rounded-full bg-[var(--surface-low)] text-[11px] font-bold font-mono-num">
          {total} {lang === "vi" ? "bài" : "ex"}
        </span>
      }
    >
      <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 space-y-3 mb-5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--outline)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr("ex_search")}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-low)] border border-[var(--outline-variant)] text-sm focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
          {(muscle || equipment || difficulty || query) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setMuscle("");
                setEquipment("");
                setDifficulty("");
              }}
              className="px-3 py-2 rounded-xl bg-[var(--surface-low)] text-xs font-semibold text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] shrink-0"
            >
              {lang === "vi" ? "Đặt lại" : "Reset"}
            </button>
          )}
        </div>

        <div className="space-y-2.5 pt-1 border-t border-[var(--outline-variant)]/60">
          {/* Muscle group */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
            <span className="text-xs font-semibold text-[var(--on-surface-variant)] sm:w-20 shrink-0">
              {lang === "vi" ? "Nhóm cơ" : "Muscle"}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_FILTERS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMuscle(m.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    muscle === m.value
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--surface-low)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  {lang === "vi" ? m.vi : m.en}
                </button>
              ))}
            </div>
          </div>

          {/* Equipment */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
            <span className="text-xs font-semibold text-[var(--on-surface-variant)] sm:w-20 shrink-0">
              {lang === "vi" ? "Dụng cụ" : "Equipment"}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_FILTERS.map((eq) => (
                <button
                  key={eq.value}
                  type="button"
                  onClick={() => setEquipment(eq.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    equipment === eq.value
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--surface-low)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  {lang === "vi" ? eq.vi : eq.en}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
            <span className="text-xs font-semibold text-[var(--on-surface-variant)] sm:w-20 shrink-0">
              {lang === "vi" ? "Độ khó" : "Difficulty"}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { value: "", label: tr("ex_all") },
                { value: "BEGINNER", label: tr("ex_beginner") },
                { value: "INTERMEDIATE", label: tr("ex_intermediate") },
                { value: "ADVANCED", label: tr("ex_advanced") },
              ].map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setDifficulty(f.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    difficulty === f.value
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--surface-low)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadExercises} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState title={tr("ex_empty_title")} description={tr("ex_empty_desc")} />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((ex) => {
            const isFav = favIds.has(ex.id);
            return (
              <div
                key={ex.id}
                className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] overflow-hidden flex flex-col"
              >
                <div className="relative">
                  <Link href={`/exercises/${ex.id}`}>
                    <ExerciseAnimation media={ex.media || []} alt={ex.name} className="h-32 w-full" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(ex.id)}
                    aria-label="Favorite"
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-[var(--surface-lowest)]/90 shadow-xs"
                  >
                    <Heart
                      className={`w-4 h-4 ${isFav ? "fill-[var(--error)] text-[var(--error)]" : "text-[var(--outline)]"}`}
                    />
                  </button>
                </div>
                <Link href={`/exercises/${ex.id}`} className="p-3 flex-1">
                  <p className="font-bold text-xs leading-snug line-clamp-2">
                    {lang === "vi" ? ex.name_vi || ex.name : ex.name}
                  </p>
                  <p className="text-[11px] text-[var(--on-surface-variant)] mt-1">
                    {trTerm(ex.primary_muscles?.[0] || ex.exercise_type)} • {trTerm(ex.difficulty)}
                  </p>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
