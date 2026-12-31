import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Numeric, String, Text, Uuid
from app.core.database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    full_name = Column(String(150), nullable=True)
    avatar_url = Column(Text, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(20), nullable=True)
    height_cm = Column(Numeric(5, 2), nullable=True)
    activity_level = Column(String(30), nullable=True, default="MODERATE")
    role = Column(String(20), nullable=False, default="USER")
    plan_tier = Column(String(20), nullable=False, default="FREE")
    is_locked = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class FitnessGoal(Base):
    __tablename__ = "fitness_goals"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    goal_type = Column(String(50), nullable=False)
    target_value = Column(Numeric(6, 2), nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)


class UserEquipment(Base):
    __tablename__ = "user_equipment"

    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True)
    equipment_id = Column(Uuid(as_uuid=True), ForeignKey("equipment.id", ondelete="CASCADE"), primary_key=True)
