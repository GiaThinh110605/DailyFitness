from datetime import date, datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    activity_level: Optional[str] = None
    role: str = "USER"
    plan_tier: str = "FREE"
    is_locked: bool = False
    created_at: datetime


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=150)
    avatar_url: Optional[str] = Field(default=None, max_length=500_000)
    date_of_birth: Optional[date] = None
    gender: Optional[str] = Field(default=None, pattern="^(MALE|FEMALE|OTHER)$")
    height_cm: Optional[float] = Field(default=None, gt=50, lt=260)
    activity_level: Optional[str] = None


class FitnessGoalCreate(BaseModel):
    goal_type: str = Field(..., max_length=50)
    target_value: Optional[float] = None
    start_date: date
    end_date: Optional[date] = None


class FitnessGoalUpdate(BaseModel):
    target_value: Optional[float] = None
    end_date: Optional[date] = None
    is_active: Optional[bool] = None


class FitnessGoalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    goal_type: str
    target_value: Optional[float] = None
    start_date: date
    end_date: Optional[date] = None
    is_active: bool


class EquipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str


class EquipmentPut(BaseModel):
    equipment_ids: list[UUID]


class HomeSummaryOut(BaseModel):
    profile: ProfileOut
    active_goal: Optional[FitnessGoalOut] = None
    latest_weight_kg: Optional[float] = None
    workouts_completed_count: int
    daily_budget_vnd: Optional[int] = None
    target_calories: Optional[float] = None
    daily_burn_goal_kcal: Optional[float] = None
    today_intake_kcal: float = 0.0
    today_burned_kcal: float = 0.0
