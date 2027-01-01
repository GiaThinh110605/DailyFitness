import time
from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Query, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.exercises import schemas, service

router = APIRouter(tags=["Exercise Library"])

_EXERCISE_LIST_CACHE: dict[tuple, tuple[float, schemas.ExerciseListOut]] = {}
_CACHE_TTL_SECONDS = 300.0


def _serialize_exercise(ex, include_detail: bool = True) -> dict:
    eq_names = [link.equipment.name for link in ex.equipment_links if link.equipment]
    muscles = [
        {"id": link.muscle.id, "name": link.muscle.name, "role": link.role}
        for link in ex.muscle_links
        if link.muscle
    ]
    primary = [m["name"] for m in muscles if m["role"] == "PRIMARY"]
    data = {
        "id": ex.id,
        "name": ex.name,
        "name_vi": ex.name_vi,
        "description": ex.description,
        "difficulty": ex.difficulty,
        "exercise_type": ex.exercise_type,
        "media": ex.media,
        "equipment_names": eq_names,
        "primary_muscles": primary,
    }
    if include_detail:
        data.update(
            {
                "instructions": ex.instructions,
                "instructions_vi": ex.instructions_vi,
                "safety_notes": ex.safety_notes,
                "errors": ex.errors,
                "muscles": muscles,
            }
        )
    return data


@router.get("/exercises", response_model=schemas.ExerciseListOut)
def browse_exercises(
    db: DbDep,
    _user_id: CurrentUserDep,
    q: Optional[str] = None,
    muscle: Optional[str] = None,
    equipment: Optional[str] = None,
    difficulty: Optional[str] = None,
    type: Optional[str] = Query(default=None, alias="type"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
):
    cache_key = (q or "", muscle or "", equipment or "", difficulty or "", type or "", page, limit)
    now = time.monotonic()
    cached = _EXERCISE_LIST_CACHE.get(cache_key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]

    items, total = service.list_exercises(
        db, q=q, muscle=muscle, equipment=equipment, difficulty=difficulty, exercise_type=type, page=page, limit=limit
    )
    result = schemas.ExerciseListOut(
        items=[_serialize_exercise(ex, include_detail=False) for ex in items],
        total=total,
        page=page,
        limit=limit,
    )
    if len(_EXERCISE_LIST_CACHE) > 200:
        _EXERCISE_LIST_CACHE.clear()
    _EXERCISE_LIST_CACHE[cache_key] = (now, result)
    return result


@router.get("/exercises/{exercise_id}", response_model=schemas.ExerciseDetailOut)
def get_exercise_detail(
    exercise_id: UUID,
    db: DbDep,
    _user_id: CurrentUserDep,
    lang: str = Query(default="en", pattern="^(en|vi)$"),
):
    ex = service.get_exercise_or_404(db, exercise_id, lang=lang)
    return _serialize_exercise(ex)


@router.get("/me/favorites/exercises", response_model=list[schemas.ExerciseSummaryOut])
def get_my_favorites(
    db: DbDep,
    user_id: CurrentUserDep,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
):
    return service.list_favorite_exercises(db, user_id, page=page, limit=limit)


@router.put("/me/favorites/exercises/{exercise_id}", response_model=schemas.FavoriteOut)
def favorite_exercise(exercise_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.add_favorite_exercise(db, user_id, exercise_id)
    return schemas.FavoriteOut(exercise_id=exercise_id, favorited=True)


@router.delete("/me/favorites/exercises/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
def unfavorite_exercise(exercise_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.remove_favorite_exercise(db, user_id, exercise_id)
