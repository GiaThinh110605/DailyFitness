import json
import sys
import uuid
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from dotenv import load_dotenv

load_dotenv(ROOT_DIR / "app" / ".env")

from app.core.database import Base, SessionLocal, engine
from app.modules.exercises.models import (
    Equipment,
    Exercise,
    ExerciseEquipment,
    ExerciseMedia,
    ExerciseMuscle,
    MuscleGroup,
)
from app.modules.workouts.models import ExercisePoseConfig

from app.modules.users import models as _u  # noqa: F401
from app.modules.weight import models as _w  # noqa: F401
from app.modules.nutrition import models as _n  # noqa: F401

RAW_IMG_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises"
DATA_PATH = ROOT_DIR / "data" / "free-exercise-db" / "dist" / "exercises.json"

LEVEL_MAP = {
    "beginner": "BEGINNER",
    "intermediate": "INTERMEDIATE",
    "expert": "ADVANCED",
}


def seed_all():
    if engine is None or SessionLocal is None:
        raise RuntimeError("DATABASE_URL is not configured")

    Base.metadata.create_all(bind=engine)
    with open(DATA_PATH, encoding="utf-8") as f:
        raw_exercises = json.load(f)

    db = SessionLocal()
    try:
        existing_names = {row[0] for row in db.query(Exercise.name).all()}
        eq_cache = {e.name: e.id for e in db.query(Equipment).all()}
        mg_cache = {m.name: m.id for m in db.query(MuscleGroup).all()}

        new_eq: list[Equipment] = []
        new_mg: list[MuscleGroup] = []

        for item in raw_exercises:
            eq_name = (item.get("equipment") or "body only").strip().title()
            if eq_name not in eq_cache:
                eq_id = uuid.uuid4()
                new_eq.append(Equipment(id=eq_id, name=eq_name))
                eq_cache[eq_name] = eq_id

            for m_name in item.get("primaryMuscles", []) + item.get("secondaryMuscles", []):
                clean_m = m_name.strip().title()
                if clean_m and clean_m not in mg_cache:
                    mg_id = uuid.uuid4()
                    new_mg.append(MuscleGroup(id=mg_id, name=clean_m))
                    mg_cache[clean_m] = mg_id

        if new_eq:
            db.add_all(new_eq)
        if new_mg:
            db.add_all(new_mg)
        db.commit()

        ex_rows: list[Exercise] = []
        eq_links: list[ExerciseEquipment] = []
        mg_links: list[ExerciseMuscle] = []
        media_rows: list[ExerciseMedia] = []
        pose_rows: list[ExercisePoseConfig] = []

        for item in raw_exercises:
            name = item["name"].strip()
            if name in existing_names:
                continue
            existing_names.add(name)

            ex_id = uuid.uuid4()
            instructions = "\n".join(
                f"{idx}. {step}" for idx, step in enumerate(item.get("instructions") or [], start=1)
            )
            ex_rows.append(
                Exercise(
                    id=ex_id,
                    name=name,
                    description=f"{(item.get('category') or 'strength').title()} • {(item.get('mechanic') or 'compound').title()}",
                    difficulty=LEVEL_MAP.get((item.get("level") or "beginner").lower(), "BEGINNER"),
                    exercise_type=(item.get("category") or "STRENGTH").upper(),
                    instructions=instructions or None,
                    is_active=True,
                )
            )

            eq_name = (item.get("equipment") or "body only").strip().title()
            eq_links.append(ExerciseEquipment(exercise_id=ex_id, equipment_id=eq_cache[eq_name]))

            seen_muscles: set[str] = set()
            for role, key in (("PRIMARY", "primaryMuscles"), ("SECONDARY", "secondaryMuscles")):
                for m_name in item.get(key) or []:
                    clean_m = m_name.strip().title()
                    if clean_m and clean_m not in seen_muscles:
                        seen_muscles.add(clean_m)
                        mg_links.append(ExerciseMuscle(exercise_id=ex_id, muscle_id=mg_cache[clean_m], role=role))

            for idx, img_rel in enumerate(item.get("images") or []):
                media_rows.append(
                    ExerciseMedia(
                        id=uuid.uuid4(),
                        exercise_id=ex_id,
                        storage_path=f"{RAW_IMG_BASE}/{img_rel}",
                        media_type="IMAGE_FRAME",
                        view_angle="START" if idx == 0 else "END",
                        license_info="Unlicense (yuhonas/free-exercise-db)",
                    )
                )

            lower_name = name.lower()
            if any(k in lower_name for k in ("barbell squat", "bodyweight squat", "pushups", "plank")):
                pose_rows.append(
                    ExercisePoseConfig(
                        id=uuid.uuid4(),
                        exercise_id=ex_id,
                        config_version="1.0",
                        camera_angle="SIDE",
                        landmark_rules={"joints": ["shoulder", "hip", "knee", "ankle"]},
                        rep_rules={"min_angle": 90},
                    )
                )

        if ex_rows:
            db.add_all(ex_rows)
            db.commit()
            db.add_all(eq_links + mg_links + media_rows + pose_rows)
            db.commit()

        print(f"Seeded {len(ex_rows)} new exercises (total in DB: {len(existing_names)}).")
    finally:
        db.close()


if __name__ == "__main__":
    seed_all()
