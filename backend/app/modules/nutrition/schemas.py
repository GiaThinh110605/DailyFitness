from datetime import date, datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class NutritionProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    daily_budget_vnd: Optional[int] = None
    custom_target_calories: Optional[float] = None
    daily_burn_goal_kcal: Optional[float] = None
    cooking_time_minutes: Optional[int] = None
    meal_preference: Optional[str] = None
    dietary_notes: Optional[str] = None


class NutritionProfileUpdate(BaseModel):
    daily_budget_vnd: Optional[int] = Field(default=None, ge=10000)
    custom_target_calories: Optional[float] = Field(default=None, ge=800, le=10000)
    daily_burn_goal_kcal: Optional[float] = Field(default=None, ge=50, le=5000)
    cooking_time_minutes: Optional[int] = Field(default=None, ge=5, le=240)
    meal_preference: Optional[str] = None
    dietary_notes: Optional[str] = None


class NutritionCalculationIn(BaseModel):
    age: int = Field(..., ge=13, le=100)
    gender: Optional[str] = Field(default="MALE", pattern="^(MALE|FEMALE|OTHER)$")
    height_cm: float = Field(..., gt=100, lt=250)
    weight_kg: float = Field(..., gt=25, lt=300)
    activity_level: str = Field(default="MODERATE", pattern="^(SEDENTARY|LIGHT|MODERATE|ACTIVE|VERY_ACTIVE)$")
    goal: str = Field(default="MAINTAIN", pattern="^(LOSE_FAT|MAINTAIN|GAIN_MUSCLE)$")


class NutritionCalculationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    age_years_snapshot: Optional[int] = None
    height_cm_snapshot: Optional[float] = None
    weight_kg_snapshot: Optional[float] = None
    activity_level_snapshot: Optional[str] = None
    bmi: float
    bmr: float
    tdee: float
    target_calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    formula_version: str
    calculated_at: datetime


class NutritionSummaryOut(BaseModel):
    target_calories: Optional[float] = None
    custom_target_calories: Optional[float] = None
    daily_burn_goal_kcal: Optional[float] = None
    today_intake_kcal: float = 0.0
    today_burned_kcal: float = 0.0
    protein_g: Optional[float] = None
    carbs_g: Optional[float] = None
    fat_g: Optional[float] = None
    daily_budget_vnd: Optional[int] = None
    latest_calculation: Optional[NutritionCalculationOut] = None


class MealPlanGenerateIn(BaseModel):
    name: str = Field(default="Thực đơn tiết kiệm", max_length=150)
    start_date: date
    days: int = Field(default=1, ge=1, le=7)
    daily_budget_vnd: int = Field(default=100000, ge=25000)
    goal: str = Field(default="BALANCED", pattern="^(GAIN_MUSCLE|LOSE_FAT|BALANCED|BUDGET)$")


class MealItemSwapIn(BaseModel):
    food_id: Optional[UUID] = None


class MealItemConsumeIn(BaseModel):
    is_consumed: Optional[bool] = None


class MealPhotoAnalysisOut(BaseModel):
    meal_name: str
    estimated_grams: float = 300.0
    calories: float
    protein_g: float = 0.0
    carbs_g: float = 0.0
    fat_g: float = 0.0
    notes: str = ""


class MealLogCreate(BaseModel):
    meal_name: str = Field(..., min_length=1, max_length=150)
    estimated_grams: Optional[float] = Field(default=None, ge=0, le=5000)
    calories: float = Field(..., ge=0, le=10000)
    protein_g: float = Field(default=0.0, ge=0, le=1000)
    carbs_g: float = Field(default=0.0, ge=0, le=1000)
    fat_g: float = Field(default=0.0, ge=0, le=1000)
    notes: Optional[str] = None


class MealLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    meal_name: str
    estimated_grams: Optional[float] = None
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    notes: Optional[str] = None
    logged_at: datetime


class FoodOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    food_type: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    price_source: Optional[str] = None
    serving_grams: float
    calories_per_100g: float
    protein_per_100g: float
    carbs_per_100g: float
    fat_per_100g: float
    estimated_price_vnd_per_serving: int


class PlannedMealItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    food_id: Optional[UUID] = None
    food_name_snapshot: str
    image_url_snapshot: Optional[str] = None
    quantity_grams: float
    calories_snapshot: float
    protein_snapshot: float
    carbs_snapshot: float
    fat_snapshot: float
    cost_snapshot_vnd: int
    price_source: Optional[str] = None
    is_consumed: bool = False


class PlannedMealOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    meal_date: date
    meal_type: str
    items: list[PlannedMealItemOut] = []


class MealPlanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    start_date: date
    end_date: date
    daily_budget_vnd: int
    status: str
    meals: list[PlannedMealOut] = []
