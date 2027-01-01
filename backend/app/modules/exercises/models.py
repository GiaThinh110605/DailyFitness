import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import relationship
from app.core.database import Base


class Equipment(Base):
    __tablename__ = "equipment"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False, unique=True)


class MuscleGroup(Base):
    __tablename__ = "muscle_groups"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False, unique=True)


class Exercise(Base):
    __tablename__ = "exercises"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(150), nullable=False, index=True)
    name_vi = Column(String(200), nullable=True, index=True)
    description = Column(Text, nullable=True)
    difficulty = Column(String(30), nullable=False, default="BEGINNER")
    exercise_type = Column(String(50), nullable=False, default="STRENGTH")
    instructions = Column(Text, nullable=True)
    instructions_vi = Column(Text, nullable=True)
    safety_notes = Column(Text, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)

    media = relationship("ExerciseMedia", back_populates="exercise", cascade="all, delete-orphan")
    errors = relationship("ExerciseError", back_populates="exercise", cascade="all, delete-orphan")
    equipment_links = relationship("ExerciseEquipment", cascade="all, delete-orphan")
    muscle_links = relationship("ExerciseMuscle", cascade="all, delete-orphan")


class ExerciseMedia(Base):
    __tablename__ = "exercise_media"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False)
    storage_path = Column(Text, nullable=False)
    media_type = Column(String(30), nullable=False)
    view_angle = Column(String(30), nullable=True)
    license_info = Column(Text, nullable=True)

    exercise = relationship("Exercise", back_populates="media")


class ExerciseError(Base):
    __tablename__ = "exercise_errors"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id", ondelete="CASCADE"), nullable=False)
    error_name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    correction = Column(Text, nullable=True)

    exercise = relationship("Exercise", back_populates="errors")


class ExerciseEquipment(Base):
    __tablename__ = "exercise_equipment"

    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id", ondelete="CASCADE"), primary_key=True)
    equipment_id = Column(Uuid(as_uuid=True), ForeignKey("equipment.id", ondelete="CASCADE"), primary_key=True)
    equipment = relationship("Equipment", lazy="joined")


class ExerciseMuscle(Base):
    __tablename__ = "exercise_muscles"

    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id", ondelete="CASCADE"), primary_key=True)
    muscle_id = Column(Uuid(as_uuid=True), ForeignKey("muscle_groups.id", ondelete="CASCADE"), primary_key=True)
    role = Column(String(30), nullable=False, default="PRIMARY")
    muscle = relationship("MuscleGroup", lazy="joined")


class UserFavoriteExercise(Base):
    __tablename__ = "user_favorite_exercises"

    user_id = Column(Uuid(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True)
    exercise_id = Column(Uuid(as_uuid=True), ForeignKey("exercises.id", ondelete="CASCADE"), primary_key=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
