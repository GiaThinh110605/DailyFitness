import uuid
from datetime import date, datetime, timezone
from sqlalchemy import BigInteger, Boolean, Column, Date, DateTime, ForeignKey, Integer, Numeric, String, Text, Uuid
from sqlalchemy.orm import relationship
from app.core.database import Base


class NutritionProfile(Base):
    __tablename__ = "nutrition_profiles"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, unique=True)
    daily_budget_vnd = Column(BigInteger, nullable=True, default=100000)
    custom_target_calories = Column(Numeric(7, 2), nullable=True)
    daily_burn_goal_kcal = Column(Numeric(7, 2), nullable=True, default=300)
    cooking_time_minutes = Column(Integer, nullable=True, default=30)
    meal_preference = Column(String(50), nullable=True, default="BALANCED")
    dietary_notes = Column(Text, nullable=True)


class NutritionCalculation(Base):
    __tablename__ = "nutrition_calculations"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    weight_kg_snapshot = Column(Numeric(5, 2), nullable=False)
    height_cm_snapshot = Column(Numeric(5, 2), nullable=False)
    age_years_snapshot = Column(Integer, nullable=False)
    activity_level_snapshot = Column(String(30), nullable=False)
    bmr = Column(Numeric(7, 2), nullable=False)
    tdee = Column(Numeric(7, 2), nullable=False)
    target_calories = Column(Numeric(7, 2), nullable=False)
    protein_g = Column(Numeric(6, 2), nullable=False)
    carbs_g = Column(Numeric(6, 2), nullable=False)
    fat_g = Column(Numeric(6, 2), nullable=False)
    formula_version = Column(String(50), nullable=False, default="mifflin-st-jeor-v1")
    calculated_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class Food(Base):
    __tablename__ = "foods"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(150), nullable=False)
    food_type = Column(String(50), nullable=False, default="MAIN")  # BREAKFAST | LUNCH | DINNER | SNACK | DRINK
    preparation_state = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    image_url = Column(Text, nullable=True)
    price_source = Column(String(80), nullable=True, default="Chợ / Bách Hóa Xanh")
    serving_grams = Column(Numeric(6, 2), nullable=False, default=350)
    calories_per_100g = Column(Numeric(6, 2), nullable=False, default=0)
    protein_per_100g = Column(Numeric(5, 2), nullable=False, default=0)
    carbs_per_100g = Column(Numeric(5, 2), nullable=False, default=0)
    fat_per_100g = Column(Numeric(5, 2), nullable=False, default=0)
    estimated_price_vnd_per_serving = Column(BigInteger, nullable=False, default=25000)


class MealPlan(Base):
    __tablename__ = "meal_plans"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    daily_budget_vnd = Column(BigInteger, nullable=False)
    status = Column(String(30), nullable=False, default="ACTIVE")

    meals = relationship("PlannedMeal", back_populates="plan", cascade="all, delete-orphan")


class PlannedMeal(Base):
    __tablename__ = "planned_meals"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    meal_plan_id = Column(Uuid(as_uuid=True), ForeignKey("meal_plans.id", ondelete="CASCADE"), nullable=False)
    meal_date = Column(Date, nullable=False)
    meal_type = Column(String(30), nullable=False)  # BREAKFAST | LUNCH | DINNER | SNACK

    plan = relationship("MealPlan", back_populates="meals")
    items = relationship("PlannedMealItem", back_populates="meal", cascade="all, delete-orphan")


class PlannedMealItem(Base):
    __tablename__ = "planned_meal_items"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    planned_meal_id = Column(Uuid(as_uuid=True), ForeignKey("planned_meals.id", ondelete="CASCADE"), nullable=False)
    food_id = Column(Uuid(as_uuid=True), ForeignKey("foods.id"), nullable=True)
    food_name_snapshot = Column(String(150), nullable=False)
    image_url_snapshot = Column(Text, nullable=True)
    quantity_grams = Column(Numeric(6, 2), nullable=False)
    calories_snapshot = Column(Numeric(7, 2), nullable=False)
    protein_snapshot = Column(Numeric(6, 2), nullable=False)
    carbs_snapshot = Column(Numeric(6, 2), nullable=False)
    fat_snapshot = Column(Numeric(6, 2), nullable=False)
    cost_snapshot_vnd = Column(BigInteger, nullable=False)
    price_source = Column(String(100), nullable=False, default="vn_market_estimate")
    price_checked_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    is_consumed = Column(Boolean, nullable=False, default=False)

    meal = relationship("PlannedMeal", back_populates="items")


class MealLog(Base):
    __tablename__ = "meal_logs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    meal_name = Column(String(150), nullable=False)
    estimated_grams = Column(Numeric(7, 2), nullable=True)
    calories = Column(Numeric(7, 2), nullable=False)
    protein_g = Column(Numeric(6, 2), nullable=False, default=0)
    carbs_g = Column(Numeric(6, 2), nullable=False, default=0)
    fat_g = Column(Numeric(6, 2), nullable=False, default=0)
    notes = Column(Text, nullable=True)
    logged_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
