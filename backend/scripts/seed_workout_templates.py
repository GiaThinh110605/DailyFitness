import os
import sys
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(BACKEND_DIR / "app" / ".env", override=True)
load_dotenv(BACKEND_DIR / ".env", override=True)

from app.core.database import SessionLocal  # noqa: E402
from app.modules.exercises.models import Exercise  # noqa: E402
from app.modules.users import models as _user_models  # noqa: E402, F401
from app.modules.workouts.models import WorkoutPlan, WorkoutPlanDay, WorkoutPlanExercise  # noqa: E402

TEMPLATES = [
    {
        "name": "Toàn thân tại nhà (Không dụng cụ)",
        "description": "Không cần tạ • Phù hợp người mới & tập tại nhà • 3 hiệp x 12 lần",
        "exercises": [
            ("Bodyweight Squat", 3, 12, 60),
            ("Pushups", 3, 12, 60),
            ("Single Leg Glute Bridge", 3, 12, 45),
            ("Plank", 3, 12, 45),
            ("Crunches", 3, 15, 45),
        ],
    },
    {
        "name": "Giảm mỡ đốt calo nhanh (HIIT)",
        "description": "Không dụng cụ • Đốt mỡ cường độ cao • 4 hiệp x 15 lần, nghỉ ngắn",
        "exercises": [
            ("Jumping Jacks", 4, 20, 30),
            ("Mountain Climbers", 4, 16, 30),
            ("Burpees", 4, 12, 45),
            ("Bodyweight Squat", 4, 15, 30),
            ("Plank", 3, 15, 30),
        ],
    },
    {
        "name": "Tăng cơ Thân trên (Có dụng cụ)",
        "description": "Tạ đơn & Tạ đòn • Ngực, Lưng, Vai, Tay • 4 hiệp x 10 lần",
        "exercises": [
            ("Dumbbell Bench Press", 4, 10, 90),
            ("Bent Over Barbell Row", 4, 10, 90),
            ("Dumbbell Shoulder Press", 3, 10, 75),
            ("Dumbbell Bicep Curl", 3, 12, 60),
        ],
    },
    {
        "name": "Tăng cơ Thân dưới & Mông (Có dụng cụ)",
        "description": "Tạ đòn & Tạ đơn • Đùi trước, Đùi sau, Mông • 4 hiệp x 10 lần",
        "exercises": [
            ("Barbell Squat", 4, 10, 90),
            ("Romanian Deadlift", 4, 10, 90),
            ("Dumbbell Lunges", 3, 12, 60),
            ("Barbell Glute Bridge", 3, 12, 60),
        ],
    },
    {
        "name": "Giữ dáng & Siết cơ bụng (Core)",
        "description": "Không dụng cụ • Tập trung bụng, lưng dưới & giữ form • 3 hiệp",
        "exercises": [
            ("Plank", 3, 15, 45),
            ("Crunches", 3, 15, 45),
            ("Mountain Climbers", 3, 15, 45),
            ("Single Leg Glute Bridge", 3, 12, 45),
        ],
    },
]


def main():
    db = SessionLocal()
    try:
        existing_names = {
            name
            for (name,) in db.query(WorkoutPlan.name)
            .filter(WorkoutPlan.plan_type == "TEMPLATE")
            .all()
        }
        all_exercises = {ex.name: ex.id for ex in db.query(Exercise.id, Exercise.name).all()}

        created = 0
        for tpl in TEMPLATES:
            if tpl["name"] in existing_names:
                continue
            plan = WorkoutPlan(
                user_id=None,
                name=tpl["name"],
                plan_type="TEMPLATE",
                description=tpl["description"],
            )
            day = WorkoutPlanDay(day_number=1, name="Ngày 1")
            order = 1
            for ex_name, sets, reps, rest in tpl["exercises"]:
                ex_id = all_exercises.get(ex_name)
                if not ex_id:
                    print(f"Khong tim thay bai tap: {ex_name}")
                    continue
                day.exercises.append(
                    WorkoutPlanExercise(
                        exercise_id=ex_id,
                        sort_order=order,
                        target_sets=sets,
                        target_reps=reps,
                        rest_seconds=rest,
                    )
                )
                order += 1

            if day.exercises:
                plan.days.append(day)
                db.add(plan)
                created += 1

        db.commit()
        print(f"Da them {created} mau goi y vao database!")
    finally:
        db.close()


if __name__ == "__main__":
    main()
