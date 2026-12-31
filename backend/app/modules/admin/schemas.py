from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class AdminOverviewOut(BaseModel):
    total_users: int
    premium_users: int
    today_workouts: int
    estimated_revenue_vnd: int
    total_exercises: int
    total_foods: int
    total_rag_chunks: int


class AdminUserItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    full_name: Optional[str] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    activity_level: Optional[str] = None
    role: str = "USER"
    plan_tier: str = "FREE"
    is_locked: bool = False
    created_at: datetime


class AdminUserUpdate(BaseModel):
    plan_tier: Optional[str] = Field(default=None, pattern="^(FREE|PREMIUM)$")
    is_locked: Optional[bool] = None
    role: Optional[str] = Field(default=None, pattern="^(USER|ADMIN)$")


class AdminExerciseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = None
    difficulty: str = Field(default="BEGINNER", max_length=30)
    exercise_type: str = Field(default="STRENGTH", max_length=50)
    instructions_vi: Optional[str] = None
    is_active: bool = True


class AdminExerciseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    description: Optional[str] = None
    difficulty: Optional[str] = Field(default=None, max_length=30)
    exercise_type: Optional[str] = Field(default=None, max_length=50)
    instructions_vi: Optional[str] = None
    is_active: Optional[bool] = None


class AdminExerciseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    description: Optional[str] = None
    difficulty: str
    exercise_type: str
    instructions_vi: Optional[str] = None
    is_active: bool


class AdminFoodCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    food_type: str = Field(default="LUNCH", max_length=50)
    serving_grams: float = Field(default=300.0, gt=0)
    calories_per_100g: float = Field(default=150.0, ge=0)
    protein_per_100g: float = Field(default=12.0, ge=0)
    carbs_per_100g: float = Field(default=18.0, ge=0)
    fat_per_100g: float = Field(default=4.0, ge=0)
    estimated_price_vnd_per_serving: int = Field(default=35000, ge=0)
    price_source: Optional[str] = Field(default="GrabFood / Chợ", max_length=80)
    image_url: Optional[str] = None


class AdminFoodUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    food_type: Optional[str] = Field(default=None, max_length=50)
    serving_grams: Optional[float] = Field(default=None, gt=0)
    calories_per_100g: Optional[float] = Field(default=None, ge=0)
    protein_per_100g: Optional[float] = Field(default=None, ge=0)
    carbs_per_100g: Optional[float] = Field(default=None, ge=0)
    fat_per_100g: Optional[float] = Field(default=None, ge=0)
    estimated_price_vnd_per_serving: Optional[int] = Field(default=None, ge=0)
    price_source: Optional[str] = Field(default=None, max_length=80)
    image_url: Optional[str] = None


class AdminFoodOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    food_type: str
    serving_grams: float
    calories_per_100g: float
    protein_per_100g: float
    carbs_per_100g: float
    fat_per_100g: float
    estimated_price_vnd_per_serving: int
    price_source: Optional[str] = None
    image_url: Optional[str] = None


class AdminRagSourceOut(BaseModel):
    source: str
    category: str
    chunk_count: int
