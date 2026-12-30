from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class PlanExerciseIn(BaseModel):
    exercise_id: UUID
    sort_order: int = 1
    target_sets: int = Field(default=3, ge=1, le=20)
    target_reps: int = Field(default=10, ge=1, le=200)
    target_weight_kg: Optional[float] = None
    rest_seconds: int = Field(default=60, ge=0, le=600)


class PlanDayIn(BaseModel):
    day_number: int = Field(..., ge=1, le=7)
    name: str = Field(..., max_length=100)
    exercises: list[PlanExerciseIn] = []


class WorkoutPlanCreate(BaseModel):
    name: str = Field(..., max_length=150)
    plan_type: str = Field(default="USER_PLAN", pattern="^(TEMPLATE|USER_PLAN)$")
    description: Optional[str] = None
    days: list[PlanDayIn] = []


class WorkoutPlanUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = None


class PlanExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    exercise_id: UUID
    sort_order: int
    target_sets: int
    target_reps: int
    target_weight_kg: Optional[float] = None
    rest_seconds: int


class PlanDayOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    day_number: int
    name: str
    exercises: list[PlanExerciseOut] = []


class WorkoutPlanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    plan_type: str
    description: Optional[str] = None
    created_at: datetime
    days: list[PlanDayOut] = []


class SessionExerciseIn(BaseModel):
    exercise_id: UUID
    target_sets: int = Field(default=3, ge=1)
    target_reps: int = Field(default=10, ge=1)
    rest_seconds: int = Field(default=60, ge=0, le=600)
    sort_order: int = 1


class WorkoutSessionCreate(BaseModel):
    plan_id: Optional[UUID] = None
    exercises: list[SessionExerciseIn] = []
    notes: Optional[str] = None


class WorkoutSessionUpdate(BaseModel):
    status: Optional[str] = Field(default=None, pattern="^(IN_PROGRESS|PAUSED|COMPLETED)$")
    notes: Optional[str] = None


class WorkoutSetUpdate(BaseModel):
    actual_reps: Optional[int] = Field(default=None, ge=0)
    actual_weight_kg: Optional[float] = Field(default=None, ge=0)
    rpe: Optional[float] = Field(default=None, ge=1, le=10)
    completed: Optional[bool] = None


class WorkoutSetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    set_number: int
    actual_reps: Optional[int] = None
    actual_weight_kg: Optional[float] = None
    rpe: Optional[float] = None
    completed: bool
    completed_at: Optional[datetime] = None


class SessionExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    exercise_id: UUID
    exercise_name_snapshot: str
    target_sets_snapshot: int
    target_reps_snapshot: int
    rest_seconds_snapshot: int = 60
    sort_order: int
    sets: list[WorkoutSetOut] = []


class WorkoutSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    plan_id: Optional[UUID] = None
    started_at: datetime
    ended_at: Optional[datetime] = None
    status: str
    notes: Optional[str] = None
    exercises: list[SessionExerciseOut] = []


class WorkoutSummaryOut(BaseModel):
    session_id: UUID
    status: str
    total_sets_completed: int
    total_reps: int
    total_volume_kg: float
    duration_seconds: int


class CameraConfigOut(BaseModel):
    exercise_id: UUID
    supported: bool
    config_version: Optional[str] = None
    camera_angle: Optional[str] = None
    landmark_rules: dict[str, Any] = {}
    rep_rules: dict[str, Any] = {}


class CameraSessionCreate(BaseModel):
    exercise_id: UUID
    session_exercise_id: Optional[UUID] = None
    camera_angle: str = "SIDE"


class CameraSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    exercise_id: UUID
    status: str
    model_version: str
    started_at: datetime


class FeedbackEventIn(BaseModel):
    message: str
    confidence: Optional[float] = None


class CameraSessionCompleteIn(BaseModel):
    total_reps: int = Field(..., ge=0)
    confidence: Optional[float] = None
    feedback_events: list[FeedbackEventIn] = []
    model_version: str = "mediapipe-pose-v1"


class CameraSessionSummaryOut(BaseModel):
    camera_session_id: UUID
    status: str
    total_reps_recorded: int
    feedback_count: int
