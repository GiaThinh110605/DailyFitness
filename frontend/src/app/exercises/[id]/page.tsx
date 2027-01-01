"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Camera, CheckCircle2, Dumbbell, Heart, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAppSettings } from "@/components/AppSettingsProvider";
import { ExerciseAnimation } from "@/components/ExerciseAnimation";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { apiFetch } from "@/lib/api";
import type { CameraConfig, ExerciseDetail, ExerciseSummary } from "@/lib/types";

export default function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { lang, tr, trTerm } = useAppSettings();
  const [detail, setDetail] = useState<ExerciseDetail | null>(null);
  const [cameraCfg, setCameraCfg] = useState<CameraConfig | null>(null);
  const [isFav, setIsFav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ex, cam, favs] = await Promise.all([
        apiFetch<ExerciseDetail>(`/exercises/${id}?lang=${lang}`),
        apiFetch<CameraConfig>(`/exercises/${id}/camera-config`),
        apiFetch<ExerciseSummary[]>("/me/favorites/exercises"),
      ]);
      setDetail(ex);
      setCameraCfg(cam);
      setIsFav(favs.some((f) => f.id === id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load exercise detail");
    } finally {
      setLoading(false);
    }
  }, [id, lang]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function toggleFavorite() {
    try {
      if (isFav) {
        await apiFetch(`/me/favorites/exercises/${id}`, { method: "DELETE" });
        setIsFav(false);
      } else {
        await apiFetch(`/me/favorites/exercises/${id}`, { method: "PUT" });
        setIsFav(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update favorite");
    }
  }

  const instructionsText =
    lang === "vi" && detail?.instructions_vi ? detail.instructions_vi : detail?.instructions;
  const steps = instructionsText
    ? instructionsText.split("\n").map((s) => s.replace(/^\d+\.\s*/, "").trim()).filter(Boolean)
    : [];

  return (
    <AppShell title={detail?.name || tr("ex_detail")} backHref="/exercises">
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={loadDetail} />}
      {!loading && !error && detail && (
        <div className="space-y-4">
          <div className="relative rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] overflow-hidden">
            <ExerciseAnimation media={detail.media || []} alt={detail.name} className="h-56 w-full" />
            <button
              type="button"
              onClick={toggleFavorite}
              aria-label="Yêu thích"
              className="absolute top-3 right-3 p-2 rounded-full bg-[var(--surface-lowest)]/90 shadow-sm"
            >
              <Heart
                className={`w-5 h-5 ${isFav ? "fill-[var(--error)] text-[var(--error)]" : "text-[var(--outline)]"}`}
              />
            </button>
          </div>

          <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">
                {lang === "vi" ? detail.name_vi || detail.name : detail.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--fresh-lime)] text-[var(--on-lime-container)] text-xs font-bold">
                {trTerm(detail.difficulty)}
              </span>
            </div>
            {detail.description && (
              <p className="text-sm text-[var(--on-surface-variant)]">
                {detail.description
                  .split("•")
                  .map((part) => trTerm(part.trim()))
                  .join(" • ")}
              </p>
            )}
            {detail.equipment_names && detail.equipment_names.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {detail.equipment_names.map((eq) => (
                  <span
                    key={eq}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--surface-low)] text-xs font-semibold"
                  >
                    <Dumbbell className="w-3 h-3 text-[var(--forest-green)]" /> {eq}
                  </span>
                ))}
              </div>
            )}
            <div className="pt-2.5 border-t border-[var(--outline-variant)] flex items-center gap-2 text-xs">
              <Camera className="w-4 h-4 text-[var(--forest-green)]" />
              <span>
                {tr("ex_camera_coach")}:{" "}
                <strong>
                  {cameraCfg?.supported ? `${tr("ex_supported")} (${cameraCfg.camera_angle})` : tr("ex_unsupported")}
                </strong>
              </span>
            </div>
          </div>

          {detail.muscles && detail.muscles.length > 0 && (
            <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-2">
              <h3 className="font-bold text-sm">{lang === "vi" ? "Nhóm cơ tác động" : "Target Muscles"}</h3>
              <div className="flex flex-wrap gap-1.5">
                {detail.muscles.map((m) => (
                  <span
                    key={`${m.id}-${m.role}`}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      m.role === "PRIMARY"
                        ? "bg-[var(--primary-container)] text-[var(--on-primary-container)]"
                        : "bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
                    }`}
                  >
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {steps.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm flex items-center gap-1.5 px-1">
                <CheckCircle2 className="w-4 h-4 text-[var(--forest-green)]" /> {tr("ex_instructions")}
              </h3>
              {steps.map((stepText, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-3.5 flex items-start gap-3"
                >
                  <span className="w-6 h-6 rounded-full bg-[var(--primary)] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-[var(--on-surface-variant)]">{stepText}</p>
                </div>
              ))}
            </div>
          )}

          {detail.errors.length > 0 && (
            <div className="rounded-2xl bg-[var(--surface-lowest)] border border-[var(--outline-variant)] p-4 space-y-2.5">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[var(--error)]" /> {tr("ex_common_errors")}
              </h3>
              {detail.errors.map((errItem) => (
                <div key={errItem.id} className="p-3 rounded-xl bg-[var(--surface-low)] text-xs space-y-1">
                  <p className="font-bold text-[var(--on-surface)]">{errItem.error_name}</p>
                  {errItem.description && <p className="text-[var(--on-surface-variant)]">{errItem.description}</p>}
                  {errItem.correction && (
                    <p className="text-[var(--primary)] font-medium">
                      {tr("ex_correction")}: {errItem.correction}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="pt-2">
            <Link
              href={`/workouts/builder?add=${detail.id}`}
              className="w-full py-3.5 rounded-full bg-[var(--primary)] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95"
            >
              <Plus className="w-4 h-4" />
              {lang === "vi" ? "Thêm vào buổi tập" : "Add to workout"}
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}
