from datetime import date, datetime, timedelta, timezone
import os
from pathlib import Path
import time
from typing import Optional
from uuid import UUID
from dotenv import load_dotenv
from fastapi import HTTPException, status
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from sqlalchemy.orm import Session
from app.modules.ai.metrics import ai_latency_seconds, ai_requests_total, record_ai_usage
from app.modules.nutrition.models import Food, MealLog, MealPlan, NutritionCalculation, NutritionProfile, PlannedMeal, PlannedMealItem
from app.modules.nutrition.schemas import (
    MealLogCreate,
    MealPhotoAnalysisOut,
    MealPlanGenerateIn,
    NutritionCalculationIn,
    NutritionCalculationOut,
    NutritionProfileUpdate,
)
from app.modules.users.service import get_or_create_profile
from app.modules.workouts.calories import get_today_burned_kcal

ACTIVITY_MULTIPLIERS = {
    "SEDENTARY": 1.2,
    "LIGHT": 1.375,
    "MODERATE": 1.55,
    "ACTIVE": 1.725,
    "VERY_ACTIVE": 1.9,
}

GOAL_CALORIE_OFFSET = {
    "LOSE_FAT": -400,
    "MAINTAIN": 0,
    "GAIN_MUSCLE": 300,
}

# Default Vietnamese budget meal templates (used when DB food catalog is empty)
DEFAULT_VN_MEALS = {
    "BREAKFAST": [
        ("Bánh mì trứng ốp la", 180, 380, 16, 42, 16, 18000),
        ("Sữa đậu nành không đường", 250, 95, 8, 8, 3, 7000),
    ],
    "LUNCH": [
        ("Cơm trắng", 200, 260, 5, 56, 1, 5000),
        ("Ức gà áp chảo", 150, 245, 45, 0, 5, 20000),
        ("Rau cải luộc", 150, 35, 3, 6, 0, 7000),
        ("Nước lọc / Trà đá", 350, 0, 0, 0, 0, 2000),
    ],
    "DINNER": [
        ("Cơm trắng", 150, 195, 4, 42, 1, 4000),
        ("Cá basa / Trứng thịt kho", 150, 260, 28, 4, 14, 22000),
        ("Canh rau muống", 200, 45, 3, 7, 1, 7000),
        ("Nước lọc", 350, 0, 0, 0, 0, 2000),
    ],
}


def get_or_create_nutrition_profile(db: Session, user_id: UUID) -> NutritionProfile:
    get_or_create_profile(db, user_id)
    np = db.query(NutritionProfile).filter(NutritionProfile.user_id == user_id).first()
    if not np:
        np = NutritionProfile(user_id=user_id)
        db.add(np)
        db.commit()
        db.refresh(np)
    return np


def update_nutrition_profile(db: Session, user_id: UUID, data: NutritionProfileUpdate) -> NutritionProfile:
    np = get_or_create_nutrition_profile(db, user_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(np, field, value)
    db.commit()
    db.refresh(np)
    return np


def calculate_nutrition(db: Session, user_id: UUID, data: NutritionCalculationIn) -> NutritionCalculationOut:
    get_or_create_profile(db, user_id)
    height_m = data.height_cm / 100.0
    bmi = round(data.weight_kg / (height_m * height_m), 2)

    # Mifflin-St Jeor equation (deterministic, separated from LLM)
    gender_offset = 5 if data.gender == "MALE" else (-161 if data.gender == "FEMALE" else -78)
    bmr = round((10 * data.weight_kg) + (6.25 * data.height_cm) - (5 * data.age) + gender_offset, 2)
    tdee = round(bmr * ACTIVITY_MULTIPLIERS[data.activity_level], 2)
    target_calories = max(1200.0, round(tdee + GOAL_CALORIE_OFFSET[data.goal], 2))

    # Macro split: 2.0g/kg protein (or 30%), 25% fat, remaining carbs
    protein_g = round(min(data.weight_kg * 2.0, (target_calories * 0.35) / 4), 2)
    fat_g = round((target_calories * 0.25) / 9, 2)
    carbs_g = round(max(0.0, (target_calories - protein_g * 4 - fat_g * 9) / 4), 2)

    calc = NutritionCalculation(
        user_id=user_id,
        weight_kg_snapshot=data.weight_kg,
        height_cm_snapshot=data.height_cm,
        age_years_snapshot=data.age,
        activity_level_snapshot=data.activity_level,
        bmr=bmr,
        tdee=tdee,
        target_calories=target_calories,
        protein_g=protein_g,
        carbs_g=carbs_g,
        fat_g=fat_g,
        formula_version="mifflin-st-jeor-v1",
    )
    db.add(calc)
    db.commit()
    db.refresh(calc)

    return NutritionCalculationOut(
        id=calc.id,
        age_years_snapshot=calc.age_years_snapshot,
        height_cm_snapshot=float(calc.height_cm_snapshot),
        weight_kg_snapshot=float(calc.weight_kg_snapshot),
        activity_level_snapshot=calc.activity_level_snapshot,
        bmi=bmi,
        bmr=float(calc.bmr),
        tdee=float(calc.tdee),
        target_calories=float(calc.target_calories),
        protein_g=float(calc.protein_g),
        carbs_g=float(calc.carbs_g),
        fat_g=float(calc.fat_g),
        formula_version=calc.formula_version,
        calculated_at=calc.calculated_at,
    )


def get_nutrition_summary(db: Session, user_id: UUID) -> dict:
    np = get_or_create_nutrition_profile(db, user_id)
    latest_calc = (
        db.query(NutritionCalculation)
        .filter(NutritionCalculation.user_id == user_id)
        .order_by(NutritionCalculation.calculated_at.desc())
        .first()
    )
    latest_out = None
    if latest_calc:
        h_m = float(latest_calc.height_cm_snapshot) / 100.0
        w_kg = float(latest_calc.weight_kg_snapshot)
        bmi = round(w_kg / (h_m * h_m), 2) if h_m > 0 else 0.0
        latest_out = NutritionCalculationOut(
            id=latest_calc.id,
            age_years_snapshot=latest_calc.age_years_snapshot,
            height_cm_snapshot=float(latest_calc.height_cm_snapshot),
            weight_kg_snapshot=w_kg,
            activity_level_snapshot=latest_calc.activity_level_snapshot,
            bmi=bmi,
            bmr=float(latest_calc.bmr),
            tdee=float(latest_calc.tdee),
            target_calories=float(latest_calc.target_calories),
            protein_g=float(latest_calc.protein_g),
            carbs_g=float(latest_calc.carbs_g),
            fat_g=float(latest_calc.fat_g),
            formula_version=latest_calc.formula_version,
            calculated_at=latest_calc.calculated_at,
        )
    today = date.today()
    latest_plan = (
        db.query(MealPlan)
        .filter(MealPlan.user_id == user_id)
        .order_by(MealPlan.start_date.desc())
        .first()
    )
    today_intake_kcal = 0.0
    if latest_plan:
        matching_meals = [m for m in latest_plan.meals if m.meal_date == today]
        if not matching_meals and latest_plan.meals:
            first_date = latest_plan.meals[0].meal_date
            matching_meals = [m for m in latest_plan.meals if m.meal_date == first_date]
        for m in matching_meals:
            for item in m.items:
                if item.is_consumed:
                    today_intake_kcal += float(item.calories_snapshot or 0)

    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_logs = (
        db.query(MealLog)
        .filter(MealLog.user_id == user_id, MealLog.logged_at >= today_start)
        .all()
    )
    for log in today_logs:
        today_intake_kcal += float(log.calories or 0)

    effective_target = (
        float(np.custom_target_calories)
        if np.custom_target_calories is not None
        else (float(latest_calc.target_calories) if latest_calc else None)
    )
    return {
        "target_calories": effective_target,
        "custom_target_calories": float(np.custom_target_calories) if np.custom_target_calories is not None else None,
        "daily_burn_goal_kcal": float(np.daily_burn_goal_kcal) if np.daily_burn_goal_kcal is not None else 300.0,
        "today_intake_kcal": round(today_intake_kcal, 1),
        "today_burned_kcal": get_today_burned_kcal(db, user_id),
        "protein_g": float(latest_calc.protein_g) if latest_calc else None,
        "carbs_g": float(latest_calc.carbs_g) if latest_calc else None,
        "fat_g": float(latest_calc.fat_g) if latest_calc else None,
        "daily_budget_vnd": np.daily_budget_vnd,
        "latest_calculation": latest_out,
    }


def list_foods(db: Session, q: Optional[str] = None, food_type: Optional[str] = None) -> list[Food]:
    query = db.query(Food)
    if q:
        query = query.filter(Food.name.ilike(f"%{q}%"))
    if food_type:
        query = query.filter(Food.food_type == food_type.upper())
    return query.order_by(Food.estimated_price_vnd_per_serving.asc()).all()


def _food_to_snapshot(food: Food) -> dict:
    grams = float(food.serving_grams or 350)
    factor = grams / 100.0
    return {
        "food_id": food.id,
        "food_name_snapshot": food.name,
        "image_url_snapshot": food.image_url,
        "quantity_grams": round(grams, 1),
        "calories_snapshot": round(float(food.calories_per_100g) * factor, 1),
        "protein_snapshot": round(float(food.protein_per_100g) * factor, 1),
        "carbs_snapshot": round(float(food.carbs_per_100g) * factor, 1),
        "fat_snapshot": round(float(food.fat_per_100g) * factor, 1),
        "cost_snapshot_vnd": int(food.estimated_price_vnd_per_serving),
        "price_source": food.price_source or "Chợ / GrabFood",
    }


def generate_budget_meal_plan(db: Session, user_id: UUID, data: MealPlanGenerateIn) -> MealPlan:
    get_or_create_profile(db, user_id)
    end_date = data.start_date + timedelta(days=data.days - 1)
    plan = MealPlan(
        user_id=user_id,
        name=data.name,
        start_date=data.start_date,
        end_date=end_date,
        daily_budget_vnd=data.daily_budget_vnd,
        status="ACTIVE",
    )
    db.add(plan)
    db.flush()

    db_foods = db.query(Food).order_by(Food.estimated_price_vnd_per_serving.asc()).all()

    if db_foods:
        by_type: dict[str, list[Food]] = {
            "BREAKFAST": [f for f in db_foods if f.food_type == "BREAKFAST"] or db_foods,
            "LUNCH": [f for f in db_foods if f.food_type == "LUNCH"] or db_foods,
            "DINNER": [f for f in db_foods if f.food_type == "DINNER"] or db_foods,
        }
        # Pick items per day trying to stay within daily_budget_vnd
        for offset in range(data.days):
            meal_date = data.start_date + timedelta(days=offset)
            remaining = data.daily_budget_vnd
            for idx_m, meal_type in enumerate(("BREAKFAST", "LUNCH", "DINNER")):
                candidates = by_type[meal_type]
                meals_left = 3 - idx_m
                target_for_meal = remaining / meals_left
                affordable = [f for f in candidates if f.estimated_price_vnd_per_serving <= target_for_meal]
                pool = affordable or candidates
                if data.goal == "GAIN_MUSCLE":
                    pool = sorted(pool, key=lambda f: float(f.protein_per_100g) * float(f.serving_grams or 350), reverse=True)
                elif data.goal == "LOSE_FAT":
                    pool = sorted(pool, key=lambda f: float(f.calories_per_100g) * float(f.serving_grams or 350))
                elif data.goal == "BUDGET":
                    pool = sorted(pool, key=lambda f: f.estimated_price_vnd_per_serving)
                chosen = pool[offset % len(pool)]
                remaining -= chosen.estimated_price_vnd_per_serving
                meal = PlannedMeal(meal_plan_id=plan.id, meal_date=meal_date, meal_type=meal_type)
                db.add(meal)
                db.flush()
                db.add(PlannedMealItem(planned_meal_id=meal.id, **_food_to_snapshot(chosen)))
    else:
        default_daily_cost = 92000
        scale = min(1.0, data.daily_budget_vnd / default_daily_cost)
        for offset in range(data.days):
            meal_date = data.start_date + timedelta(days=offset)
            for meal_type, items in DEFAULT_VN_MEALS.items():
                meal = PlannedMeal(meal_plan_id=plan.id, meal_date=meal_date, meal_type=meal_type)
                db.add(meal)
                db.flush()
                for name, grams, cal, pro, carb, fat, cost in items:
                    db.add(
                        PlannedMealItem(
                            planned_meal_id=meal.id,
                            food_name_snapshot=name,
                            quantity_grams=round(grams * scale, 1),
                            calories_snapshot=round(cal * scale, 1),
                            protein_snapshot=round(pro * scale, 1),
                            carbs_snapshot=round(carb * scale, 1),
                            fat_snapshot=round(fat * scale, 1),
                            cost_snapshot_vnd=int(round(cost * scale, -2)),
                        )
                    )

    db.commit()
    db.refresh(plan)
    return plan


def swap_meal_plan_item(db: Session, user_id: UUID, item_id: UUID, food_id: Optional[UUID] = None) -> PlannedMealItem:
    item = (
        db.query(PlannedMealItem)
        .join(PlannedMeal)
        .join(MealPlan)
        .filter(PlannedMealItem.id == item_id, MealPlan.user_id == user_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal item not found")

    if food_id:
        chosen = db.query(Food).filter(Food.id == food_id).first()
        if not chosen:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food not found")
    else:
        candidates = db.query(Food).filter(Food.id != item.food_id).order_by(Food.estimated_price_vnd_per_serving.asc()).all()
        if not candidates:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không có món thay thế phù hợp")
        same_type = [f for f in candidates if f.food_type == item.meal.meal_type]
        pool = same_type or candidates
        chosen = min(pool, key=lambda f: abs(f.estimated_price_vnd_per_serving - item.cost_snapshot_vnd))

    snap = _food_to_snapshot(chosen)
    for k, v in snap.items():
        setattr(item, k, v)
    item.is_consumed = False
    db.commit()
    db.refresh(item)
    return item


def toggle_meal_item_consumed(
    db: Session, user_id: UUID, item_id: UUID, is_consumed: Optional[bool] = None
) -> PlannedMealItem:
    item = (
        db.query(PlannedMealItem)
        .join(PlannedMeal)
        .join(MealPlan)
        .filter(PlannedMealItem.id == item_id, MealPlan.user_id == user_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal item not found")
    item.is_consumed = (not item.is_consumed) if is_consumed is None else is_consumed
    db.commit()
    db.refresh(item)
    return item


def analyze_meal_photo(image_bytes: bytes, mime_type: str) -> MealPhotoAnalysisOut:
    app_dir = Path(__file__).resolve().parents[2]
    load_dotenv(app_dir / ".env")
    load_dotenv(app_dir.parent / ".env")
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured",
        )

    client = genai.Client(api_key=api_key)
    prompt = (
        "Hãy phân tích bức ảnh bữa ăn này (ưu tiên nhận diện món ăn Việt Nam hoặc quốc tế phổ biến). "
        "Ước tính tên món, tổng khối lượng (gram), tổng calo (kcal), đạm (protein_g), tinh bột (carbs_g), "
        "chất béo (fat_g) và ghi chú ngắn gọn các thành phần chính bằng tiếng Việt."
    )
    start_ts = time.perf_counter()
    try:
        res = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=MealPhotoAnalysisOut,
            ),
        )
        ai_requests_total.labels(feature="meal_vision", status="success").inc()
        ai_latency_seconds.labels(feature="meal_vision").observe(time.perf_counter() - start_ts)
        record_ai_usage("meal_vision", res)
        return MealPhotoAnalysisOut.model_validate_json(res.text)
    except genai_errors.ClientError as exc:
        ai_requests_total.labels(feature="meal_vision", status="error").inc()
        ai_latency_seconds.labels(feature="meal_vision").observe(time.perf_counter() - start_ts)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini Vision error ({exc.code}): {exc.message}",
        ) from exc
    except Exception as exc:
        ai_requests_total.labels(feature="meal_vision", status="error").inc()
        ai_latency_seconds.labels(feature="meal_vision").observe(time.perf_counter() - start_ts)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Không thể phân tích ảnh bữa ăn: {exc}",
        ) from exc


def create_meal_log(db: Session, user_id: UUID, data: MealLogCreate) -> MealLog:
    get_or_create_profile(db, user_id)
    log = MealLog(
        user_id=user_id,
        meal_name=data.meal_name.strip(),
        estimated_grams=data.estimated_grams,
        calories=data.calories,
        protein_g=data.protein_g,
        carbs_g=data.carbs_g,
        fat_g=data.fat_g,
        notes=data.notes,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def list_today_meal_logs(db: Session, user_id: UUID) -> list[MealLog]:
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    return (
        db.query(MealLog)
        .filter(MealLog.user_id == user_id, MealLog.logged_at >= today_start)
        .order_by(MealLog.logged_at.desc())
        .all()
    )


def delete_meal_log(db: Session, user_id: UUID, log_id: UUID) -> None:
    log = db.query(MealLog).filter(MealLog.id == log_id, MealLog.user_id == user_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal log not found")
    db.delete(log)
    db.commit()


def list_meal_plans(db: Session, user_id: UUID, page: int = 1, limit: int = 20) -> list[MealPlan]:
    return (
        db.query(MealPlan)
        .filter(MealPlan.user_id == user_id)
        .order_by(MealPlan.start_date.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )


def get_meal_plan_or_404(db: Session, user_id: UUID, plan_id: UUID) -> MealPlan:
    plan = db.query(MealPlan).filter(MealPlan.id == plan_id, MealPlan.user_id == user_id).first()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal plan not found")
    return plan


def delete_meal_plan(db: Session, user_id: UUID, plan_id: UUID) -> None:
    plan = get_meal_plan_or_404(db, user_id, plan_id)
    db.delete(plan)
    db.commit()
