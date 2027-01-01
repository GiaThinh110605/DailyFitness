import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Numeric, String, Text, Uuid
from app.core.database import Base


class WeightRecord(Base):
    __tablename__ = "weight_records"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    weight_kg = Column(Numeric(5, 2), nullable=False)
    source = Column(String(20), nullable=False, default="MANUAL")  # MANUAL | OCR
    measured_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    note = Column(Text, nullable=True)


class BodyProgressPhoto(Base):
    __tablename__ = "body_progress_photos"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    storage_path = Column(Text, nullable=False)
    view_type = Column(String(20), nullable=False, default="FRONT")  # FRONT | SIDE | BACK
    caption = Column(Text, nullable=True)
    captured_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class BodyMeasurement(Base):
    __tablename__ = "body_measurements"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    waist_cm = Column(Numeric(5, 2), nullable=True)
    chest_cm = Column(Numeric(5, 2), nullable=True)
    arm_cm = Column(Numeric(5, 2), nullable=True)
    thigh_cm = Column(Numeric(5, 2), nullable=True)
    hip_cm = Column(Numeric(5, 2), nullable=True)
    note = Column(Text, nullable=True)
    measured_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
