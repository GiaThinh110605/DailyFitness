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
      <div className="space-y-2.5 mb-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--outline)] absolute left-3 top-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("ex_search")}
            className="w-full pl-9 pr-3 py-2.5 rounded-full bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-sm"
          />
        </div>

        {/* Muscle group chips */}
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          {MUSCLE_FILTERS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMuscle(m.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                muscle === m.value
                  ? "bg-[var(--primary)] text-white"
                  : "bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-[var(--on-surface-variant)]"
              }`}
            >
              {lang === "vi" ? m.vi : m.en}
            </button>
          ))}
        </div>

        {/* Equipment chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {EQUIPMENT_FILTERS.map((eq) => (
            <button
              key={eq.value}
              type="button"
              onClick={() => setEquipment(eq.value)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                equipment === eq.value
                  ? "bg-[var(--forest-green)] text-white"
                  : "bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
              }`}
            >
              {lang === "vi" ? eq.vi : eq.en}
            </button>
          ))}
        </div>

        {/* Difficulty chips */}
        <div className="flex gap-1.5 overflow-x-auto">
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
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                difficulty === f.value
                  ? "bg-[var(--fresh-lime)] text-[var(--on-lime-container)]"
                  : "bg-[var(--surface-lowest)] border border-[var(--outline-variant)] text-[var(--on-surface-variant)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadExercises} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState title={tr("ex_empty_title")} description={tr("ex_empty_desc")} />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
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
                  <p className="font-bold text-xs leading-snug line-clamp-2">{ex.name}</p>
                  <p className="text-[11px] text-[var(--on-surface-variant)] mt-1">
                    {ex.primary_muscles?.[0] || trTerm(ex.exercise_type)} • {trTerm(ex.difficulty)}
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
