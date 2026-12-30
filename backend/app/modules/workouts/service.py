from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.modules.exercises.models import Exercise
from app.modules.users.service import get_or_create_profile
from app.modules.workouts.models import (
    CameraCoachSession,
    ExercisePoseConfig,
    FormFeedbackEvent,
    RepEvent,
    WorkoutPlan,
    WorkoutPlanDay,
    WorkoutPlanExercise,
    WorkoutSession,
    WorkoutSessionExercise,
    WorkoutSet,
)
from app.modules.workouts.schemas import (
    CameraConfigOut,
    CameraSessionCompleteIn,
    CameraSessionCreate,
    WorkoutPlanCreate,
    WorkoutPlanUpdate,
    WorkoutSessionCreate,
    WorkoutSessionUpdate,
    WorkoutSetUpdate,
    WorkoutSummaryOut,
)


def list_workout_plans(db: Session, user_id: UUID, scope: str = "mine", page: int = 1, limit: int = 20) -> list[WorkoutPlan]:
    q = db.query(WorkoutPlan)
    if scope == "templates":
        q = q.filter(WorkoutPlan.plan_type == "TEMPLATE")
    else:
        q = q.filter(WorkoutPlan.user_id == user_id)
    return q.order_by(WorkoutPlan.created_at.desc()).offset((page - 1) * limit).limit(limit).all()


def create_workout_plan(db: Session, user_id: UUID, data: WorkoutPlanCreate) -> WorkoutPlan:
    get_or_create_profile(db, user_id)
    plan = WorkoutPlan(
        user_id=None if data.plan_type == "TEMPLATE" else user_id,
        name=data.name,
        plan_type=data.plan_type,
        description=data.description,
    )
    db.add(plan)
    db.flush()

    for day_in in data.days:
        day = WorkoutPlanDay(plan_id=plan.id, day_number=day_in.day_number, name=day_in.name)
        db.add(day)
        db.flush()
        for ex_in in day_in.exercises:
            db.add(
                WorkoutPlanExercise(
                    plan_day_id=day.id,
                    exercise_id=ex_in.exercise_id,
                    sort_order=ex_in.sort_order,
                    target_sets=ex_in.target_sets,
                    target_reps=ex_in.target_reps,
                    target_weight_kg=ex_in.target_weight_kg,
                    rest_seconds=ex_in.rest_seconds,
                )
            )
    db.commit()
    db.refresh(plan)
    return plan


def get_workout_plan_or_404(db: Session, user_id: UUID, plan_id: UUID) -> WorkoutPlan:
    plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.id == plan_id, (WorkoutPlan.user_id == user_id) | (WorkoutPlan.plan_type == "TEMPLATE"))
        .first()
    )
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found")
    return plan


def update_workout_plan(db: Session, user_id: UUID, plan_id: UUID, data: WorkoutPlanUpdate) -> WorkoutPlan:
    plan = db.query(WorkoutPlan).filter(WorkoutPlan.id == plan_id, WorkoutPlan.user_id == user_id).first()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(plan, field, value)
    db.commit()
    db.refresh(plan)
    return plan


def delete_workout_plan(db: Session, user_id: UUID, plan_id: UUID) -> None:
    plan = db.query(WorkoutPlan).filter(WorkoutPlan.id == plan_id, WorkoutPlan.user_id == user_id).first()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found")
    db.delete(plan)
    db.commit()


def start_workout_session(db: Session, user_id: UUID, data: WorkoutSessionCreate) -> WorkoutSession:
    get_or_create_profile(db, user_id)

    # Reuse existing IN_PROGRESS session for the same plan or workout name to avoid duplicates
    existing_q = db.query(WorkoutSession).filter(
        WorkoutSession.user_id == user_id,
        WorkoutSession.status == "IN_PROGRESS",
    )
    if data.plan_id:
        existing = existing_q.filter(WorkoutSession.plan_id == data.plan_id).order_by(WorkoutSession.started_at.desc()).first()
    elif data.notes:
        existing = existing_q.filter(WorkoutSession.notes == data.notes).order_by(WorkoutSession.started_at.desc()).first()
    else:
        existing = None
    if existing:
        return existing

    session = WorkoutSession(user_id=user_id, plan_id=data.plan_id, notes=data.notes, status="IN_PROGRESS")
    db.add(session)
    db.flush()

    for idx, ex_in in enumerate(data.exercises, start=1):
        ex = db.query(Exercise).filter(Exercise.id == ex_in.exercise_id).first()
        if not ex:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Exercise {ex_in.exercise_id} not found")
        sess_ex = WorkoutSessionExercise(
            session_id=session.id,
            exercise_id=ex.id,
            exercise_name_snapshot=ex.name,
            target_sets_snapshot=ex_in.target_sets,
            target_reps_snapshot=ex_in.target_reps,
            rest_seconds_snapshot=ex_in.rest_seconds,
            sort_order=ex_in.sort_order or idx,
        )
        db.add(sess_ex)
        db.flush()
        for set_num in range(1, ex_in.target_sets + 1):
            db.add(WorkoutSet(session_exercise_id=sess_ex.id, set_number=set_num, completed=False))

    db.commit()
    db.refresh(session)
    return session


def get_workout_session_or_404(db: Session, user_id: UUID, session_id: UUID) -> WorkoutSession:
    sess = db.query(WorkoutSession).filter(WorkoutSession.id == session_id, WorkoutSession.user_id == user_id).first()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout session not found")
    return sess


def list_workout_sessions(db: Session, user_id: UUID, status_filter: Optional[str] = None, page: int = 1, limit: int = 20) -> list[WorkoutSession]:
    q = db.query(WorkoutSession).filter(WorkoutSession.user_id == user_id)
    if status_filter:
        q = q.filter(WorkoutSession.status == status_filter)
    return q.order_by(WorkoutSession.started_at.desc()).offset((page - 1) * limit).limit(limit).all()


def update_workout_session(db: Session, user_id: UUID, session_id: UUID, data: WorkoutSessionUpdate) -> WorkoutSession:
    sess = get_workout_session_or_404(db, user_id, session_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(sess, field, value)
    db.commit()
    db.refresh(sess)
    return sess


def delete_workout_session(db: Session, user_id: UUID, session_id: UUID) -> None:
    sess = get_workout_session_or_404(db, user_id, session_id)
    db.delete(sess)
    db.commit()


def update_workout_set(db: Session, user_id: UUID, session_id: UUID, set_id: UUID, data: WorkoutSetUpdate) -> WorkoutSet:
    get_workout_session_or_404(db, user_id, session_id)
    w_set = (
        db.query(WorkoutSet)
        .join(WorkoutSessionExercise)
        .filter(WorkoutSet.id == set_id, WorkoutSessionExercise.session_id == session_id)
        .first()
    )
    if not w_set:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout set not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(w_set, field, value)
    if data.completed:
        w_set.completed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(w_set)
    return w_set


def complete_workout_session(db: Session, user_id: UUID, session_id: UUID) -> WorkoutSummaryOut:
    sess = get_workout_session_or_404(db, user_id, session_id)
    now = datetime.now(timezone.utc)
    sess.status = "COMPLETED"
    sess.ended_at = now
    db.commit()
    db.refresh(sess)

    total_sets = 0
    total_reps = 0
    total_volume = 0.0
    for ex in sess.exercises:
        for s in ex.sets:
            if s.completed:
                total_sets += 1
                reps = s.actual_reps or 0
                wt = float(s.actual_weight_kg or 0)
                total_reps += reps
                total_volume += reps * wt

    started = sess.started_at if sess.started_at.tzinfo else sess.started_at.replace(tzinfo=timezone.utc)
    duration = max(0, int((now - started).total_seconds()))
    return WorkoutSummaryOut(
        session_id=sess.id,
        status=sess.status,
        total_sets_completed=total_sets,
        total_reps=total_reps,
        total_volume_kg=round(total_volume, 2),
        duration_seconds=duration,
    )


def get_camera_config(db: Session, exercise_id: UUID, camera_angle: Optional[str] = None) -> CameraConfigOut:
    q = db.query(ExercisePoseConfig).filter(ExercisePoseConfig.exercise_id == exercise_id)
    if camera_angle:
        q = q.filter(ExercisePoseConfig.camera_angle == camera_angle.upper())
    cfg = q.first()
    if not cfg:
        return CameraConfigOut(exercise_id=exercise_id, supported=False)
    return CameraConfigOut(
        exercise_id=exercise_id,
        supported=True,
        config_version=cfg.config_version,
        camera_angle=cfg.camera_angle,
        landmark_rules=cfg.landmark_rules or {},
        rep_rules=cfg.rep_rules or {},
    )


def start_camera_session(db: Session, user_id: UUID, session_id: UUID, data: CameraSessionCreate) -> CameraCoachSession:
    get_workout_session_or_404(db, user_id, session_id)
    cfg = db.query(ExercisePoseConfig).filter(ExercisePoseConfig.exercise_id == data.exercise_id).first()
    cam = CameraCoachSession(
        user_id=user_id,
        exercise_id=data.exercise_id,
        session_exercise_id=data.session_exercise_id,
        pose_config_id=cfg.id if cfg else None,
        status="ACTIVE",
    )
    db.add(cam)
    db.commit()
    db.refresh(cam)
    return cam


def complete_camera_session(db: Session, user_id: UUID, camera_session_id: UUID, data: CameraSessionCompleteIn):
    cam = (
        db.query(CameraCoachSession)
        .filter(CameraCoachSession.id == camera_session_id, CameraCoachSession.user_id == user_id)
        .first()
    )
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera session not found")

    cam.status = "COMPLETED"
    cam.model_version = data.model_version
    cam.ended_at = datetime.now(timezone.utc)

    for rep_num in range(1, data.total_reps + 1):
        db.add(RepEvent(camera_session_id=cam.id, rep_number=rep_num, confidence=data.confidence))
    for fb in data.feedback_events:
        db.add(FormFeedbackEvent(camera_session_id=cam.id, message=fb.message, confidence=fb.confidence))

    db.commit()
    return {
        "camera_session_id": cam.id,
        "status": cam.status,
        "total_reps_recorded": data.total_reps,
        "feedback_count": len(data.feedback_events),
    }
