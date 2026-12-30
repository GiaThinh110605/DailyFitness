from datetime import datetime, timezone
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.modules.users.service import get_or_create_profile
from app.modules.weight.models import WeightRecord
from app.modules.weight.schemas import WeightCreate, WeightUpdate


def create_weight_record(db: Session, user_id: UUID, data: WeightCreate) -> WeightRecord:
    get_or_create_profile(db, user_id)
    record = WeightRecord(
        user_id=user_id,
        weight_kg=data.weight_kg,
        source=data.source,
        measured_at=data.measured_at or datetime.now(timezone.utc),
        note=data.note,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_weight_records(db: Session, user_id: UUID, page: int = 1, limit: int = 30) -> tuple[list[WeightRecord], WeightRecord | None]:
    base_q = (
        db.query(WeightRecord)
        .filter(WeightRecord.user_id == user_id)
        .order_by(WeightRecord.measured_at.desc())
    )
    latest = base_q.first()
    items = base_q.offset((page - 1) * limit).limit(limit).all()
    return items, latest


def update_weight_record(db: Session, user_id: UUID, record_id: UUID, data: WeightUpdate) -> WeightRecord:
    record = db.query(WeightRecord).filter(WeightRecord.id == record_id, WeightRecord.user_id == user_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight record not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(record, field, value)
    db.commit()
    db.refresh(record)
    return record


def delete_weight_record(db: Session, user_id: UUID, record_id: UUID) -> None:
    record = db.query(WeightRecord).filter(WeightRecord.id == record_id, WeightRecord.user_id == user_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight record not found")
    db.delete(record)
    db.commit()

    latest = base_q.first()
    items = base_q.offset((page - 1) * limit).limit(limit).all()
    return items, latest


def update_weight_record(db: Session, user_id: UUID, record_id: UUID, data: WeightUpdate) -> WeightRecord:
    record = db.query(WeightRecord).filter(WeightRecord.id == record_id, WeightRecord.user_id == user_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight record not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(record, field, value)
    db.commit()
    db.refresh(record)
    return record


def delete_weight_record(db: Session, user_id: UUID, record_id: UUID) -> None:
    record = db.query(WeightRecord).filter(WeightRecord.id == record_id, WeightRecord.user_id == user_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight record not found")
    db.delete(record)
    db.commit()