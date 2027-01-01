from typing import Optional
from uuid import UUID
import httpx
from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload, selectinload
from app.modules.exercises.models import (
    Equipment,
    Exercise,
    ExerciseEquipment,
    ExerciseMuscle,
    MuscleGroup,
    UserFavoriteExercise,
)


def list_exercises(
    db: Session,
    q: Optional[str] = None,
    muscle: Optional[str] = None,
    equipment: Optional[str] = None,
    difficulty: Optional[str] = None,
    exercise_type: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
) -> tuple[list[Exercise], int]:
    query = db.query(Exercise).filter(Exercise.is_active.is_(True))

    if q:
        query = query.filter(or_(Exercise.name.ilike(f"%{q}%"), Exercise.name_vi.ilike(f"%{q}%")))
    if difficulty:
        query = query.filter(Exercise.difficulty == difficulty.upper())
    if exercise_type:
        query = query.filter(Exercise.exercise_type == exercise_type.upper())
    if muscle:
        query = query.join(ExerciseMuscle).join(MuscleGroup).filter(MuscleGroup.name.ilike(f"%{muscle}%"))
    if equipment:
        query = query.join(ExerciseEquipment).join(Equipment).filter(Equipment.name.ilike(f"%{equipment}%"))

    total = query.count()
    items = (
        query.order_by(Exercise.name.asc())
        .options(
            selectinload(Exercise.media),
            selectinload(Exercise.equipment_links).joinedload(ExerciseEquipment.equipment),
            selectinload(Exercise.muscle_links).joinedload(ExerciseMuscle.muscle),
        )
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )
    return items, total


def _translate_to_vi(text: str) -> Optional[str]:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if not lines:
        return None
    translated_lines: list[str] = []
    try:
        with httpx.Client(timeout=8.0) as client:
            for line in lines:
                res = client.get(
                    "https://api.mymemory.translated.net/get",
                    params={"q": line[:480], "langpair": "en|vi"},
                )
                if res.status_code == 200:
                    tr_text = (res.json().get("responseData") or {}).get("translatedText")
                    translated_lines.append(tr_text or line)
                else:
                    translated_lines.append(line)
        return "\n".join(translated_lines)
    except Exception:
        return None


def get_exercise_or_404(db: Session, exercise_id: UUID, lang: str = "en") -> Exercise:
    ex = db.query(Exercise).filter(Exercise.id == exercise_id, Exercise.is_active.is_(True)).first()
    if not ex:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found")
    if lang == "vi" and ex.instructions and not ex.instructions_vi:
        vi_text = _translate_to_vi(ex.instructions)
        if vi_text:
            ex.instructions_vi = vi_text
            db.commit()
            db.refresh(ex)
    return ex


def list_favorite_exercises(db: Session, user_id: UUID, page: int = 1, limit: int = 20) -> list[Exercise]:
    return (
        db.query(Exercise)
        .join(UserFavoriteExercise, UserFavoriteExercise.exercise_id == Exercise.id)
        .filter(UserFavoriteExercise.user_id == user_id, Exercise.is_active.is_(True))
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )


def add_favorite_exercise(db: Session, user_id: UUID, exercise_id: UUID) -> None:
    get_exercise_or_404(db, exercise_id)
    existing = (
        db.query(UserFavoriteExercise)
        .filter(UserFavoriteExercise.user_id == user_id, UserFavoriteExercise.exercise_id == exercise_id)
        .first()
    )
    if not existing:
        db.add(UserFavoriteExercise(user_id=user_id, exercise_id=exercise_id))
        db.commit()


def remove_favorite_exercise(db: Session, user_id: UUID, exercise_id: UUID) -> None:
    fav = (
        db.query(UserFavoriteExercise)
        .filter(UserFavoriteExercise.user_id == user_id, UserFavoriteExercise.exercise_id == exercise_id)
        .first()
    )
    if fav:
        db.delete(fav)
        db.commit()
