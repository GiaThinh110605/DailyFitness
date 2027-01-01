from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class ExerciseMediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    storage_path: str
    media_type: str
    view_angle: Optional[str] = None


class ExerciseErrorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    error_name: str
    description: Optional[str] = None
    correction: Optional[str] = None


class ExerciseEquipmentOut(BaseModel):
    id: UUID
    name: str


class ExerciseMuscleOut(BaseModel):
    id: UUID
    name: str
    role: str


class ExerciseSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    name_vi: Optional[str] = None
    description: Optional[str] = None
    difficulty: str
    exercise_type: str
    media: list[ExerciseMediaOut] = []
    equipment_names: list[str] = []
    primary_muscles: list[str] = []


class ExerciseDetailOut(ExerciseSummaryOut):
    instructions: Optional[str] = None
    instructions_vi: Optional[str] = None
    safety_notes: Optional[str] = None
    media: list[ExerciseMediaOut] = []
    errors: list[ExerciseErrorOut] = []
    muscles: list[ExerciseMuscleOut] = []


class ExerciseListOut(BaseModel):
    items: list[ExerciseSummaryOut]
    total: int
    page: int
    limit: int


class FavoriteOut(BaseModel):
    exercise_id: UUID
    favorited: bool
