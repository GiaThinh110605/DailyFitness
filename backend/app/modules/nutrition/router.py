from typing import Optional
from uuid import UUID
from fastapi import APIRouter, File, HTTPException, Query, UploadFile, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.nutrition import schemas, service

router = APIRouter(tags=["Nutrition & Meal Planner"])


@router.get("/foods", response_model=list[schemas.FoodOut])
def get_foods(db: DbDep, _user_id: CurrentUserDep, q: Optional[str] = None, food_type: Optional[str] = None):
    return service.list_foods(db, q=q, food_type=food_type)


@router.get("/nutrition/summary", response_model=schemas.NutritionSummaryOut)
def get_summary(db: DbDep, user_id: CurrentUserDep):
    return service.get_nutrition_summary(db, user_id)


@router.get("/nutrition-profile", response_model=schemas.NutritionProfileOut)
def get_profile(db: DbDep, user_id: CurrentUserDep):
    return service.get_or_create_nutrition_profile(db, user_id)


@router.patch("/nutrition-profile", response_model=schemas.NutritionProfileOut)
def patch_profile(payload: schemas.NutritionProfileUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_nutrition_profile(db, user_id, payload)


@router.post("/nutrition/calculations", response_model=schemas.NutritionCalculationOut, status_code=status.HTTP_201_CREATED)
def calculate(payload: schemas.NutritionCalculationIn, db: DbDep, user_id: CurrentUserDep):
    return service.calculate_nutrition(db, user_id, payload)


@router.get("/meal-plans", response_model=list[schemas.MealPlanOut])
def get_meal_plans(
    db: DbDep,
    user_id: CurrentUserDep,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
):
    return service.list_meal_plans(db, user_id, page=page, limit=limit)


@router.post("/meal-plans/generate", response_model=schemas.MealPlanOut, status_code=status.HTTP_201_CREATED)
def generate_meal_plan(payload: schemas.MealPlanGenerateIn, db: DbDep, user_id: CurrentUserDep):
    return service.generate_budget_meal_plan(db, user_id, payload)


@router.get("/meal-plans/{plan_id}", response_model=schemas.MealPlanOut)
def get_meal_plan(plan_id: UUID, db: DbDep, user_id: CurrentUserDep):
    return service.get_meal_plan_or_404(db, user_id, plan_id)


@router.delete("/meal-plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal_plan(plan_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.delete_meal_plan(db, user_id, plan_id)


@router.post("/meal-plan-items/{item_id}/swap", response_model=schemas.PlannedMealItemOut)
def swap_meal_item(
    item_id: UUID,
    db: DbDep,
    user_id: CurrentUserDep,
    payload: Optional[schemas.MealItemSwapIn] = None,
):
    return service.swap_meal_plan_item(db, user_id, item_id, food_id=payload.food_id if payload else None)


@router.post("/meal-plan-items/{item_id}/consume", response_model=schemas.PlannedMealItemOut)
def consume_meal_item(
    item_id: UUID,
    db: DbDep,
    user_id: CurrentUserDep,
    payload: Optional[schemas.MealItemConsumeIn] = None,
):
    return service.toggle_meal_item_consumed(
        db, user_id, item_id, is_consumed=payload.is_consumed if payload else None
    )


@router.post("/nutrition/analyze-meal-photo", response_model=schemas.MealPhotoAnalysisOut)
async def analyze_meal_photo(
    _user_id: CurrentUserDep,
    file: UploadFile = File(...),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Vui lòng chọn file ảnh hợp lệ")
    image_bytes = await file.read()
    if len(image_bytes) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Ảnh quá lớn (tối đa 8MB)")
    return service.analyze_meal_photo(image_bytes=image_bytes, mime_type=file.content_type)


@router.get("/nutrition/meal-logs/today", response_model=list[schemas.MealLogOut])
def get_today_meal_logs(db: DbDep, user_id: CurrentUserDep):
    return service.list_today_meal_logs(db, user_id)


@router.post("/nutrition/meal-logs", response_model=schemas.MealLogOut, status_code=status.HTTP_201_CREATED)
def add_meal_log(payload: schemas.MealLogCreate, db: DbDep, user_id: CurrentUserDep):
    return service.create_meal_log(db, user_id, payload)


@router.delete("/nutrition/meal-logs/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_meal_log(log_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.delete_meal_log(db, user_id, log_id)
