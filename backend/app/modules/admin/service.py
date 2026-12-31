from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.modules.admin.schemas import (
    AdminExerciseCreate,
    AdminExerciseUpdate,
    AdminFoodCreate,
    AdminFoodUpdate,
    AdminOverviewOut,
    AdminRagSourceOut,
    AdminUserUpdate,
)
from app.modules.exercises.models import Exercise
from app.modules.nutrition.models import Food
from app.modules.users.models import Profile
from app.modules.workouts.models import WorkoutSession

PREMIUM_MONTHLY_VND = 99000


def ensure_admin(db: Session, user_id: UUID) -> Profile:
    profile = db.query(Profile).filter(Profile.id == user_id).first()
    if not profile or profile.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ Quản trị viên (Admin) mới có quyền truy cập",
        )
    return profile


def get_overview(db: Session) -> AdminOverviewOut:
    total_users = db.query(Profile).count()
    premium_users = db.query(Profile).filter(Profile.plan_tier == "PREMIUM").count()
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_workouts = (
        db.query(WorkoutSession).filter(WorkoutSession.started_at >= today_start).count()
    )
    total_exercises = db.query(Exercise).count()
    total_foods = db.query(Food).count()

    total_rag_chunks = 0
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        try:
            total_rag_chunks = int(
                db.execute(text("SELECT count(*) FROM knowledge_chunks")).scalar() or 0
            )
        except Exception:
            total_rag_chunks = 0

    return AdminOverviewOut(
        total_users=total_users,
        premium_users=premium_users,
        today_workouts=today_workouts,
        estimated_revenue_vnd=premium_users * PREMIUM_MONTHLY_VND,
        total_exercises=total_exercises,
        total_foods=total_foods,
        total_rag_chunks=total_rag_chunks,
    )


def list_users(
    db: Session, q: Optional[str] = None, filter_by: Optional[str] = None
) -> list[Profile]:
    query = db.query(Profile)
    if q:
        query = query.filter(Profile.full_name.ilike(f"%{q.strip()}%"))
    if filter_by == "PREMIUM":
        query = query.filter(Profile.plan_tier == "PREMIUM", Profile.is_locked.is_(False))
    elif filter_by == "FREE":
        query = query.filter(Profile.plan_tier == "FREE", Profile.is_locked.is_(False))
    elif filter_by == "LOCKED":
        query = query.filter(Profile.is_locked.is_(True))
    return query.order_by(Profile.created_at.desc()).limit(100).all()


def update_user(db: Session, target_user_id: UUID, data: AdminUserUpdate) -> Profile:
    user = db.query(Profile).filter(Profile.id == target_user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy người dùng")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


def list_exercises(db: Session, q: Optional[str] = None) -> list[Exercise]:
    query = db.query(Exercise)
    if q:
        query = query.filter(Exercise.name.ilike(f"%{q.strip()}%"))
    return query.order_by(Exercise.name.asc()).limit(100).all()


def create_exercise(db: Session, data: AdminExerciseCreate) -> Exercise:
    ex = Exercise(**data.model_dump())
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return ex


def update_exercise(db: Session, ex_id: UUID, data: AdminExerciseUpdate) -> Exercise:
    ex = db.query(Exercise).filter(Exercise.id == ex_id).first()
    if not ex:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy bài tập")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(ex, k, v)
    db.commit()
    db.refresh(ex)
    return ex


def delete_exercise(db: Session, ex_id: UUID) -> None:
    ex = db.query(Exercise).filter(Exercise.id == ex_id).first()
    if not ex:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy bài tập")
    db.delete(ex)
    db.commit()


def list_foods(db: Session, q: Optional[str] = None, food_type: Optional[str] = None) -> list[Food]:
    query = db.query(Food)
    if q:
        query = query.filter(Food.name.ilike(f"%{q.strip()}%"))
    if food_type and food_type != "ALL":
        query = query.filter(Food.food_type == food_type.upper())
    return query.order_by(Food.name.asc()).limit(100).all()


def create_food(db: Session, data: AdminFoodCreate) -> Food:
    food = Food(**data.model_dump())
    db.add(food)
    db.commit()
    db.refresh(food)
    return food


def update_food(db: Session, food_id: UUID, data: AdminFoodUpdate) -> Food:
    food = db.query(Food).filter(Food.id == food_id).first()
    if not food:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy món ăn")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(food, k, v)
    db.commit()
    db.refresh(food)
    return food


def delete_food(db: Session, food_id: UUID) -> None:
    food = db.query(Food).filter(Food.id == food_id).first()
    if not food:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy món ăn")
    db.delete(food)
    db.commit()


def list_rag_sources(db: Session) -> list[AdminRagSourceOut]:
    if db.bind is None or db.bind.dialect.name != "postgresql":
        return []
    try:
        rows = db.execute(
            text(
                """
                SELECT source, category, count(*)::int AS chunk_count
                FROM knowledge_chunks
                GROUP BY source, category
                ORDER BY chunk_count DESC
                """
            )
        ).mappings()
        return [AdminRagSourceOut(**dict(r)) for r in rows]
    except Exception:
        return []


def delete_rag_source(db: Session, source: str) -> None:
    if db.bind is None or db.bind.dialect.name != "postgresql":
        return
    db.execute(text("DELETE FROM knowledge_chunks WHERE source = :s"), {"s": source})
    db.commit()
