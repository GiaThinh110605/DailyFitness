from datetime import date, datetime, timedelta, timezone
from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Query, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.workouts import schemas, service
from app.modules.workouts.models import WorkoutSession

router = APIRouter(tags=["Workout & Camera Coach"])


@router.get("/workout-schedule")
def get_workout_schedule(
    db: DbDep,
    user_id: CurrentUserDep,
    from_date: Optional[date] = Query(default=None, alias="from"),
    to_date: Optional[date] = Query(default=None, alias="to"),
):
    today = datetime.now(timezone.utc).date()
    start = from_date or (today - timedelta(days=today.weekday()))
    end = to_date or (start + timedelta(days=6))
    sessions = (
        db.query(WorkoutSession)
        .filter(
            WorkoutSession.user_id == user_id,
            WorkoutSession.started_at >= datetime.combine(start, datetime.min.time(), tzinfo=timezone.utc),
            WorkoutSession.started_at <= datetime.combine(end, datetime.max.time(), tzinfo=timezone.utc),
        )
        .all()
    )
    completed_dates = {s.started_at.date().isoformat() for s in sessions if s.status == "COMPLETED"}
    in_progress_dates = {s.started_at.date().isoformat() for s in sessions if s.status != "COMPLETED"}
    days = []
    cur = start
    while cur <= end:
        iso = cur.isoformat()
        if iso in completed_dates:
            day_status = "COMPLETED"
        elif iso in in_progress_dates:
            day_status = "IN_PROGRESS"
        elif cur < today:
            day_status = "REST"
        else:
            day_status = "PLANNED"
        days.append({"date": iso, "status": day_status})
        cur += timedelta(days=1)
    return {"from": start.isoformat(), "to": end.isoformat(), "days": days}


@router.get("/workout-plans", response_model=list[schemas.WorkoutPlanOut])
def get_plans(
    db: DbDep,
    user_id: CurrentUserDep,
    scope: str = Query(default="mine", pattern="^(mine|templates)$"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
):
    return service.list_workout_plans(db, user_id, scope=scope, page=page, limit=limit)


@router.post("/workout-plans", response_model=schemas.WorkoutPlanOut, status_code=status.HTTP_201_CREATED)
def create_plan(payload: schemas.WorkoutPlanCreate, db: DbDep, user_id: CurrentUserDep):
    return service.create_workout_plan(db, user_id, payload)


@router.get("/workout-plans/{plan_id}", response_model=schemas.WorkoutPlanOut)
def get_plan(plan_id: UUID, db: DbDep, user_id: CurrentUserDep):
    return service.get_workout_plan_or_404(db, user_id, plan_id)


@router.patch("/workout-plans/{plan_id}", response_model=schemas.WorkoutPlanOut)
def patch_plan(plan_id: UUID, payload: schemas.WorkoutPlanUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_workout_plan(db, user_id, plan_id, payload)


@router.delete("/workout-plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.delete_workout_plan(db, user_id, plan_id)


@router.get("/workout-sessions", response_model=list[schemas.WorkoutSessionOut])
def get_sessions(
    db: DbDep,
    user_id: CurrentUserDep,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
):
    return service.list_workout_sessions(db, user_id, status_filter=status, page=page, limit=limit)


@router.post("/workout-sessions", response_model=schemas.WorkoutSessionOut, status_code=status.HTTP_201_CREATED)
def start_session(payload: schemas.WorkoutSessionCreate, db: DbDep, user_id: CurrentUserDep):
    return service.start_workout_session(db, user_id, payload)


@router.get("/workout-sessions/{session_id}", response_model=schemas.WorkoutSessionOut)
def get_session(session_id: UUID, db: DbDep, user_id: CurrentUserDep):
    return service.get_workout_session_or_404(db, user_id, session_id)


@router.patch("/workout-sessions/{session_id}", response_model=schemas.WorkoutSessionOut)
def patch_session(session_id: UUID, payload: schemas.WorkoutSessionUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_workout_session(db, user_id, session_id, payload)


@router.delete("/workout-sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(session_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.delete_workout_session(db, user_id, session_id)


@router.patch("/workout-sessions/{session_id}/sets/{set_id}", response_model=schemas.WorkoutSetOut)
def patch_set(session_id: UUID, set_id: UUID, payload: schemas.WorkoutSetUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_workout_set(db, user_id, session_id, set_id, payload)


@router.post("/workout-sessions/{session_id}/complete", response_model=schemas.WorkoutSummaryOut)
def complete_session(session_id: UUID, db: DbDep, user_id: CurrentUserDep):
    return service.complete_workout_session(db, user_id, session_id)


@router.get("/exercises/{exercise_id}/camera-config", response_model=schemas.CameraConfigOut)
def get_camera_config(exercise_id: UUID, db: DbDep, _user_id: CurrentUserDep, camera_angle: Optional[str] = None):
    return service.get_camera_config(db, exercise_id, camera_angle=camera_angle)


@router.post("/workout-sessions/{session_id}/camera-sessions", response_model=schemas.CameraSessionOut, status_code=status.HTTP_201_CREATED)
def create_camera_session(session_id: UUID, payload: schemas.CameraSessionCreate, db: DbDep, user_id: CurrentUserDep):
    return service.start_camera_session(db, user_id, session_id, payload)


@router.post("/camera-sessions/{camera_session_id}/complete", response_model=schemas.CameraSessionSummaryOut)
def complete_camera_session(camera_session_id: UUID, payload: schemas.CameraSessionCompleteIn, db: DbDep, user_id: CurrentUserDep):
    return service.complete_camera_session(db, user_id, camera_session_id, payload)
