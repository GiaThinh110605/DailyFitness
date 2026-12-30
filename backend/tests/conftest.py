import os
import uuid

os.environ["TESTING"] = "1"
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import get_current_user_id
from app.main import app
from app.modules.exercises.models import Equipment, Exercise, ExerciseEquipment, ExerciseMuscle, MuscleGroup
from app.modules.workouts.models import ExercisePoseConfig

TEST_USER_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
OTHER_USER_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user_id] = lambda: TEST_USER_ID
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def seeded_exercise(db_session):
    eq = Equipment(name="Barbell")
    mg = MuscleGroup(name="Legs")
    ex = Exercise(
        name="Barbell Squat",
        description="Compound lower-body exercise",
        difficulty="INTERMEDIATE",
        exercise_type="STRENGTH",
        instructions="Keep chest up and squat below parallel.",
    )
    db_session.add_all([eq, mg, ex])
    db_session.flush()
    db_session.add(ExerciseEquipment(exercise_id=ex.id, equipment_id=eq.id))
    db_session.add(ExerciseMuscle(exercise_id=ex.id, muscle_id=mg.id, role="PRIMARY"))
    db_session.add(
        ExercisePoseConfig(
            exercise_id=ex.id,
            config_version="1.0",
            camera_angle="SIDE",
            landmark_rules={"joints": ["hip", "knee", "ankle"]},
            rep_rules={"min_knee_angle": 90},
        )
    )
    db_session.commit()
    db_session.refresh(ex)
    return {"exercise": ex, "equipment": eq, "muscle": mg}
