from uuid import UUID
from fastapi import APIRouter, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.exercises.models import Equipment
from app.modules.nutrition.models import NutritionProfile
from app.modules.nutrition.service import get_nutrition_summary
from app.modules.users import schemas, service
from app.modules.users.models import FitnessGoal
from app.modules.weight.models import WeightRecord
from app.modules.workouts.models import WorkoutSession

router = APIRouter(tags=["User & Home"])


@router.get("/me", response_model=schemas.ProfileOut)
def get_me(db: DbDep, user_id: CurrentUserDep):
    return service.get_or_create_profile(db, user_id)


@router.patch("/me", response_model=schemas.ProfileOut)
def patch_me(payload: schemas.ProfileUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_profile(db, user_id, payload)


@router.get("/fitness-goals", response_model=list[schemas.FitnessGoalOut])
def get_goals(db: DbDep, user_id: CurrentUserDep):
    return service.list_fitness_goals(db, user_id)


@router.post("/fitness-goals", response_model=schemas.FitnessGoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(payload: schemas.FitnessGoalCreate, db: DbDep, user_id: CurrentUserDep):
    return service.create_fitness_goal(db, user_id, payload)


@router.patch("/fitness-goals/{goal_id}", response_model=schemas.FitnessGoalOut)
def update_goal(goal_id: UUID, payload: schemas.FitnessGoalUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_fitness_goal(db, user_id, goal_id, payload)


@router.get("/equipment", response_model=list[schemas.EquipmentOut])
def list_all_equipment(db: DbDep, _user_id: CurrentUserDep):
    return db.query(Equipment).order_by(Equipment.name.asc()).all()


@router.get("/me/equipment", response_model=list[schemas.EquipmentOut])
def get_my_equipment(db: DbDep, user_id: CurrentUserDep):
    return service.get_user_equipment(db, user_id)


@router.put("/me/equipment", response_model=list[schemas.EquipmentOut])
def put_my_equipment(payload: schemas.EquipmentPut, db: DbDep, user_id: CurrentUserDep):
    return service.replace_user_equipment(db, user_id, payload.equipment_ids)


@router.get("/home/summary", response_model=schemas.HomeSummaryOut)
def get_home_summary(db: DbDep, user_id: CurrentUserDep):
    profile = service.get_or_create_profile(db, user_id)
    active_goal = (
        db.query(FitnessGoal)
        .filter(FitnessGoal.user_id == user_id, FitnessGoal.is_active.is_(True))
        .first()
    )
    latest_weight = (
        db.query(WeightRecord)
        .filter(WeightRecord.user_id == user_id)
        .order_by(WeightRecord.measured_at.desc())
        .first()
    )
    completed_count = (
        db.query(WorkoutSession)
        .filter(WorkoutSession.user_id == user_id, WorkoutSession.status == "COMPLETED")
        .count()
    )
    nut_profile = db.query(NutritionProfile).filter(NutritionProfile.user_id == user_id).first()
    nut_summary = get_nutrition_summary(db, user_id)
    return schemas.HomeSummaryOut(
        profile=profile,
        active_goal=active_goal,
        latest_weight_kg=float(latest_weight.weight_kg) if latest_weight else None,
        workouts_completed_count=completed_count,
        daily_budget_vnd=nut_profile.daily_budget_vnd if nut_profile else None,
        target_calories=nut_summary.get("target_calories"),
        daily_burn_goal_kcal=nut_summary.get("daily_burn_goal_kcal"),
        today_intake_kcal=nut_summary.get("today_intake_kcal", 0.0),
        today_burned_kcal=nut_summary.get("today_burned_kcal", 0.0),
    )
