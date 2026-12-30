const MET_BY_TYPE: Record<string, number> = {
  CARDIO: 7.5,
  HIIT: 8.0,
  PLYOMETRICS: 7.0,
  FLEXIBILITY: 2.5,
  STRETCHING: 2.5,
  STRENGTH: 5.0,
};

/**
 * ACSM + Compendium of Physical Activities:
 * kcal/min = (MET * 3.5 * weightKg) / 200
 * Duration includes both active rep time (~4s/rep) and rest between sets.
 */
export function estimateExerciseKcal(
  sets: number,
  reps: number,
  weightKg = 65,
  exerciseType = "STRENGTH",
  restSeconds = 60
): number {
  if (sets <= 0 || reps <= 0) return 0;
  const met = MET_BY_TYPE[(exerciseType || "STRENGTH").toUpperCase()] ?? 5.0;
  const kcalPerMin = (met * 3.5 * Math.max(35, weightKg)) / 200;
  const totalMinutes = (sets * (reps * 4 + Math.max(30, restSeconds))) / 60;
  return Math.round(kcalPerMin * totalMinutes * 10) / 10;
}
