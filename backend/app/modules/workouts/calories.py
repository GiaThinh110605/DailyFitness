from datetime import datetime, timezone
from uuid import UUID
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.modules.exercises.models import Exercise
from app.modules.weight.models import WeightRecord
from app.modules.workouts.models import WorkoutSession

MET_BY_EXERCISE_TYPE = {
    "CARDIO": 7.5,
    "HIIT": 8.0,
    "PLYOMETRICS": 7.0,
    "FLEXIBILITY": 2.5,
    "STRETCHING": 2.5,
    "STRENGTH": 5.0,
}


def estimate_exercise_kcal(
    sets: int,
    reps: int,
    weight_kg: float = 65.0,
    exercise_type: str = "STRENGTH",
    rest_seconds: int = 60,
) -> float:
    """Estimate calories burned using ACSM + Compendium of Physical Activities:
    kcal/min = (MET * 3.5 * weight_kg) / 200, multiplied by total session minutes (active + rest).
    """
    if sets <= 0 or reps <= 0:
        return 0.0
    met = MET_BY_EXERCISE_TYPE.get((exercise_type or "STRENGTH").upper(), 5.0)
    kcal_per_min = (met * 3.5 * max(35.0, float(weight_kg))) / 200.0
    total_minutes = (sets * (reps * 4.0 + max(30, rest_seconds))) / 60.0
    return round(kcal_per_min * total_minutes, 1)


def get_today_burned_kcal(db: Session, user_id: UUID) -> float:
    latest_weight = (
        db.query(WeightRecord)
        .filter(WeightRecord.user_id == user_id)
        .order_by(desc(WeightRecord.measured_at))
        .first()
    )
    weight_kg = float(latest_weight.weight_kg) if latest_weight else 65.0

    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    sessions = (
        db.query(WorkoutSession)
        .filter(WorkoutSession.user_id == user_id, WorkoutSession.started_at >= today_start)
        .all()
    )
    if not sessions:
        return 0.0

    exercise_ids = {ex.exercise_id for s in sessions for ex in s.exercises}
    ex_types: dict[UUID, str] = {}
    if exercise_ids:
        for ex_id, ex_type in (
            db.query(Exercise.id, Exercise.exercise_type)
            .filter(Exercise.id.in_(exercise_ids))
            .all()
        ):
            ex_types[ex_id] = ex_type

    total_kcal = 0.0
    for session in sessions:
        for item in session.exercises:
            ex_type = ex_types.get(item.exercise_id, "STRENGTH")
            rest_sec = item.rest_seconds_snapshot or 60
            completed_sets = [st for st in item.sets if st.completed]
            if completed_sets:
                for st in completed_sets:
                    reps = st.actual_reps or item.target_reps_snapshot or 10
                    total_kcal += estimate_exercise_kcal(1, reps, weight_kg, ex_type, rest_sec)
            elif session.status == "COMPLETED":
                total_kcal += estimate_exercise_kcal(
                    item.target_sets_snapshot or 3,
                    item.target_reps_snapshot or 10,
                    weight_kg,
                    ex_type,
                    rest_sec,
                )

    return round(total_kcal, 1)
