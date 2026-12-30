from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.modules.exercises.models import Equipment
from app.modules.users.models import FitnessGoal, Profile, UserEquipment
from app.modules.users.schemas import FitnessGoalCreate, FitnessGoalUpdate, ProfileUpdate


def get_or_create_profile(db: Session, user_id: UUID) -> Profile:
    profile = db.query(Profile).filter(Profile.id == user_id).first()
    if not profile:
        profile = Profile(id=user_id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def update_profile(db: Session, user_id: UUID, data: ProfileUpdate) -> Profile:
    profile = get_or_create_profile(db, user_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile


def list_fitness_goals(db: Session, user_id: UUID) -> list[FitnessGoal]:
    get_or_create_profile(db, user_id)
    return (
        db.query(FitnessGoal)
        .filter(FitnessGoal.user_id == user_id)
        .order_by(FitnessGoal.start_date.desc())
        .all()
    )


def create_fitness_goal(db: Session, user_id: UUID, data: FitnessGoalCreate) -> FitnessGoal:
    get_or_create_profile(db, user_id)
    # Deactivate previous active goals when creating a new one
    db.query(FitnessGoal).filter(FitnessGoal.user_id == user_id, FitnessGoal.is_active.is_(True)).update(
        {"is_active": False}
    )
    goal = FitnessGoal(user_id=user_id, **data.model_dump(), is_active=True)
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


def update_fitness_goal(db: Session, user_id: UUID, goal_id: UUID, data: FitnessGoalUpdate) -> FitnessGoal:
    goal = db.query(FitnessGoal).filter(FitnessGoal.id == goal_id, FitnessGoal.user_id == user_id).first()
    if not goal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Fitness goal not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(goal, field, value)
    db.commit()
    db.refresh(goal)
    return goal


def get_user_equipment(db: Session, user_id: UUID) -> list[Equipment]:
    return (
        db.query(Equipment)
        .join(UserEquipment, UserEquipment.equipment_id == Equipment.id)
        .filter(UserEquipment.user_id == user_id)
        .all()
    )


def replace_user_equipment(db: Session, user_id: UUID, equipment_ids: list[UUID]) -> list[Equipment]:
    get_or_create_profile(db, user_id)
    db.query(UserEquipment).filter(UserEquipment.user_id == user_id).delete()
    if equipment_ids:
        valid_ids = {
            row.id for row in db.query(Equipment.id).filter(Equipment.id.in_(equipment_ids)).all()
        }
        for eq_id in valid_ids:
            db.add(UserEquipment(user_id=user_id, equipment_id=eq_id))
    db.commit()
    return get_user_equipment(db, user_id)
