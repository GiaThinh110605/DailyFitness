import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, JSON, Numeric, String, Text, Uuid
from sqlalchemy.orm import relationship
from app.core.database import Base


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=True, index=True)
    name = Column(String(150), nullable=False)
    plan_type = Column(String(30), nullable=False, default="USER_PLAN")  # TEMPLATE | USER_PLAN
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))

    days = relationship("WorkoutPlanDay", back_populates="plan", cascade="all, delete-orphan")


class WorkoutPlanDay(Base):
    __tablename__ = "workout_plan_days"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plan_id = Column(Uuid(as_uuid=True), ForeignKey("workout_plans.id", ondelete="CASCADE"), nullable=False)
    day_number = Column(Integer, nullable=False)
    name = Column(String(100), nullable=False)

    plan = relationship("WorkoutPlan", back_populates="days")
    exercises = relationship("WorkoutPlanExercise", back_populates="day", cascade="all, delete-orphan")


class WorkoutPlanExercise(Base):
    __tablename__ = "workout_plan_exercises"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plan_day_id = Column(Uuid(as_uuid=True), ForeignKey("workout_plan_days.id", ondelete="CASCADE"), nullable=False)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id"), nullable=False)
    sort_order = Column(Integer, nullable=False, default=1)
    target_sets = Column(Integer, nullable=False, default=3)
    target_reps = Column(Integer, nullable=False, default=10)
    target_weight_kg = Column(Numeric(6, 2), nullable=True)
    rest_seconds = Column(Integer, nullable=False, default=60)

    day = relationship("WorkoutPlanDay", back_populates="exercises")


class WorkoutSession(Base):
    __tablename__ = "workout_sessions"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_id = Column(Uuid(as_uuid=True), ForeignKey("workout_plans.id", ondelete="SET NULL"), nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    ended_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(30), nullable=False, default="IN_PROGRESS")  # IN_PROGRESS | PAUSED | COMPLETED
    notes = Column(Text, nullable=True)

    exercises = relationship("WorkoutSessionExercise", back_populates="session", cascade="all, delete-orphan")


class WorkoutSessionExercise(Base):
    __tablename__ = "workout_session_exercises"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(Uuid(as_uuid=True), ForeignKey("workout_sessions.id", ondelete="CASCADE"), nullable=False)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id"), nullable=False)
    exercise_name_snapshot = Column(String(150), nullable=False)
    target_sets_snapshot = Column(Integer, nullable=False, default=3)
    target_reps_snapshot = Column(Integer, nullable=False, default=10)
    rest_seconds_snapshot = Column(Integer, nullable=False, default=60)
    sort_order = Column(Integer, nullable=False, default=1)

    session = relationship("WorkoutSession", back_populates="exercises")
    sets = relationship("WorkoutSet", back_populates="session_exercise", cascade="all, delete-orphan")


class WorkoutSet(Base):
    __tablename__ = "workout_sets"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_exercise_id = Column(Uuid(as_uuid=True), ForeignKey("workout_session_exercises.id", ondelete="CASCADE"), nullable=False)
    set_number = Column(Integer, nullable=False)
    actual_reps = Column(Integer, nullable=True)
    actual_weight_kg = Column(Numeric(6, 2), nullable=True)
    rpe = Column(Numeric(3, 1), nullable=True)
    completed = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    session_exercise = relationship("WorkoutSessionExercise", back_populates="sets")


class ExercisePoseConfig(Base):
    __tablename__ = "exercise_pose_configs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False, index=True)
    config_version = Column(String(20), nullable=False, default="1.0")
    camera_angle = Column(String(30), nullable=False, default="SIDE")
    landmark_rules = Column(JSON, nullable=False, default=dict)
    rep_rules = Column(JSON, nullable=False, default=dict)


class CameraCoachSession(Base):
    __tablename__ = "camera_coach_sessions"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id"), nullable=False)
    session_exercise_id = Column(Uuid(as_uuid=True), ForeignKey("workout_session_exercises.id", ondelete="SET NULL"), nullable=True)
    pose_config_id = Column(Uuid(as_uuid=True), ForeignKey("exercise_pose_configs.id", ondelete="SET NULL"), nullable=True)
    model_version = Column(String(50), nullable=False, default="mediapipe-pose-v1")
    status = Column(String(30), nullable=False, default="ACTIVE")
    started_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    ended_at = Column(DateTime(timezone=True), nullable=True)


class RepEvent(Base):
    __tablename__ = "rep_events"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    camera_session_id = Column(Uuid(as_uuid=True), ForeignKey("camera_coach_sessions.id", ondelete="CASCADE"), nullable=False)
    rep_number = Column(Integer, nullable=False)
    confidence = Column(Numeric(4, 3), nullable=True)
    occurred_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class FormFeedbackEvent(Base):
    __tablename__ = "form_feedback_events"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    camera_session_id = Column(Uuid(as_uuid=True), ForeignKey("camera_coach_sessions.id", ondelete="CASCADE"), nullable=False)
    exercise_error_id = Column(Uuid(as_uuid=True), ForeignKey("exercise_errors.id", ondelete="SET NULL"), nullable=True)
    message = Column(Text, nullable=False)
    confidence = Column(Numeric(4, 3), nullable=True)
    occurred_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
