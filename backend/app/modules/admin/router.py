from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.admin import schemas, service

router = APIRouter(prefix="/admin", tags=["Admin Portal"])


def require_admin(db: DbDep, user_id: CurrentUserDep):
    return service.ensure_admin(db, user_id)


@router.get("/overview", response_model=schemas.AdminOverviewOut, dependencies=[Depends(require_admin)])
def get_admin_overview(db: DbDep):
    return service.get_overview(db)


@router.get("/users", response_model=list[schemas.AdminUserItem], dependencies=[Depends(require_admin)])
def get_admin_users(db: DbDep, q: Optional[str] = None, filter_by: Optional[str] = None):
    return service.list_users(db, q=q, filter_by=filter_by)


@router.patch("/users/{target_user_id}", response_model=schemas.AdminUserItem, dependencies=[Depends(require_admin)])
def patch_admin_user(target_user_id: UUID, payload: schemas.AdminUserUpdate, db: DbDep):
    return service.update_user(db, target_user_id, payload)


@router.get("/exercises", response_model=list[schemas.AdminExerciseOut], dependencies=[Depends(require_admin)])
def get_admin_exercises(db: DbDep, q: Optional[str] = None):
    return service.list_exercises(db, q=q)


@router.post("/exercises", response_model=schemas.AdminExerciseOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_admin_exercise(payload: schemas.AdminExerciseCreate, db: DbDep):
    return service.create_exercise(db, payload)


@router.patch("/exercises/{ex_id}", response_model=schemas.AdminExerciseOut, dependencies=[Depends(require_admin)])
def patch_admin_exercise(ex_id: UUID, payload: schemas.AdminExerciseUpdate, db: DbDep):
    return service.update_exercise(db, ex_id, payload)


@router.delete("/exercises/{ex_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def remove_admin_exercise(ex_id: UUID, db: DbDep):
    service.delete_exercise(db, ex_id)


@router.get("/foods", response_model=list[schemas.AdminFoodOut], dependencies=[Depends(require_admin)])
def get_admin_foods(db: DbDep, q: Optional[str] = None, food_type: Optional[str] = None):
    return service.list_foods(db, q=q, food_type=food_type)


@router.post("/foods", response_model=schemas.AdminFoodOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_admin_food(payload: schemas.AdminFoodCreate, db: DbDep):
    return service.create_food(db, payload)


@router.patch("/foods/{food_id}", response_model=schemas.AdminFoodOut, dependencies=[Depends(require_admin)])
def patch_admin_food(food_id: UUID, payload: schemas.AdminFoodUpdate, db: DbDep):
    return service.update_food(db, food_id, payload)


@router.delete("/foods/{food_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def remove_admin_food(food_id: UUID, db: DbDep):
    service.delete_food(db, food_id)


@router.get("/rag-sources", response_model=list[schemas.AdminRagSourceOut], dependencies=[Depends(require_admin)])
def get_admin_rag_sources(db: DbDep):
    return service.list_rag_sources(db)


@router.delete("/rag-sources", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def remove_admin_rag_source(db: DbDep, source: str = Query(..., min_length=1)):
    service.delete_rag_source(db, source)
