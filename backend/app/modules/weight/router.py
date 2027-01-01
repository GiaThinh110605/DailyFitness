from datetime import datetime, timezone
from uuid import UUID
from fastapi import APIRouter, HTTPException, Query, status
from app.core.deps import CurrentUserDep, DbDep
from app.modules.users.service import get_or_create_profile
from app.modules.weight import schemas, service
from app.modules.weight.models import BodyMeasurement, BodyProgressPhoto

router = APIRouter(tags=["Body Progress"])


@router.post("/weight-records", response_model=schemas.WeightResponse, status_code=status.HTTP_201_CREATED)
def add_weight(payload: schemas.WeightCreate, db: DbDep, user_id: CurrentUserDep):
    return service.create_weight_record(db, user_id, payload)


@router.get("/weight-records", response_model=schemas.WeightListOut)
def get_weights(
    db: DbDep,
    user_id: CurrentUserDep,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=30, ge=1, le=100),
):
    items, latest = service.list_weight_records(db, user_id, page=page, limit=limit)
    return schemas.WeightListOut(items=items, latest_weight=latest)


@router.patch("/weight-records/{record_id}", response_model=schemas.WeightResponse)
def patch_weight(record_id: UUID, payload: schemas.WeightUpdate, db: DbDep, user_id: CurrentUserDep):
    return service.update_weight_record(db, user_id, record_id, payload)


@router.delete("/weight-records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weight(record_id: UUID, db: DbDep, user_id: CurrentUserDep):
    service.delete_weight_record(db, user_id, record_id)


@router.get("/body-progress-photos", response_model=list[schemas.BodyPhotoOut])
def list_body_photos(db: DbDep, user_id: CurrentUserDep):
    return (
        db.query(BodyProgressPhoto)
        .filter(BodyProgressPhoto.user_id == user_id)
        .order_by(BodyProgressPhoto.captured_at.desc())
        .all()
    )


@router.post("/body-progress-photos", response_model=schemas.BodyPhotoOut, status_code=status.HTTP_201_CREATED)
def create_body_photo(payload: schemas.BodyPhotoCreate, db: DbDep, user_id: CurrentUserDep):
    get_or_create_profile(db, user_id)
    photo = BodyProgressPhoto(
        user_id=user_id,
        storage_path=payload.storage_path,
        view_type=payload.view_type,
        caption=payload.caption,
    )
    db.add(photo)
    db.commit()
    db.refresh(photo)
    return photo


@router.delete("/body-progress-photos/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_body_photo(photo_id: UUID, db: DbDep, user_id: CurrentUserDep):
    photo = (
        db.query(BodyProgressPhoto)
        .filter(BodyProgressPhoto.id == photo_id, BodyProgressPhoto.user_id == user_id)
        .first()
    )
    if not photo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found")
    db.delete(photo)
    db.commit()


@router.get("/body-measurements", response_model=list[schemas.BodyMeasurementOut])
def list_body_measurements(db: DbDep, user_id: CurrentUserDep):
    return (
        db.query(BodyMeasurement)
        .filter(BodyMeasurement.user_id == user_id)
        .order_by(BodyMeasurement.measured_at.desc())
        .all()
    )


@router.post("/body-measurements", response_model=schemas.BodyMeasurementOut, status_code=status.HTTP_201_CREATED)
def create_body_measurement(payload: schemas.BodyMeasurementCreate, db: DbDep, user_id: CurrentUserDep):
    get_or_create_profile(db, user_id)
    item = BodyMeasurement(
        user_id=user_id,
        waist_cm=payload.waist_cm,
        chest_cm=payload.chest_cm,
        arm_cm=payload.arm_cm,
        thigh_cm=payload.thigh_cm,
        hip_cm=payload.hip_cm,
        note=payload.note,
        measured_at=payload.measured_at or datetime.now(timezone.utc),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/body-measurements/{measurement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_body_measurement(measurement_id: UUID, db: DbDep, user_id: CurrentUserDep):
    item = (
        db.query(BodyMeasurement)
        .filter(BodyMeasurement.id == measurement_id, BodyMeasurement.user_id == user_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Body measurement not found")
    db.delete(item)
    db.commit()
