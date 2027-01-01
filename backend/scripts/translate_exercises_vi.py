import json
import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from dotenv import load_dotenv

load_dotenv(ROOT_DIR / "app" / ".env")

from google import genai
from google.genai import types
from sqlalchemy import text

from app.core.database import SessionLocal, engine
from app.modules.exercises.models import Exercise
from app.modules.users import models as _u  # noqa: F401
from app.modules.weight import models as _w  # noqa: F401
from app.modules.nutrition import models as _n  # noqa: F401
from app.modules.workouts import models as _wk  # noqa: F401


def main() -> None:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or engine is None or SessionLocal is None:
        raise RuntimeError("GEMINI_API_KEY and DATABASE_URL are required")

    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE exercises ADD COLUMN IF NOT EXISTS name_vi VARCHAR(200);"))

    client = genai.Client(api_key=api_key)
    db = SessionLocal()
    try:
        rows = db.query(Exercise).filter(Exercise.name_vi.is_(None)).order_by(Exercise.name.asc()).all()
        print(f"Exercises needing translation: {len(rows)}")
        batch_size = 80
        updated_total = 0

        for i in range(0, len(rows), batch_size):
            batch = rows[i : i + batch_size]
            payload = [{"id": str(ex.id), "name": ex.name} for ex in batch]
            prompt = (
                "Dịch tên các bài tập thể hình/fitness sau sang tiếng Việt tự nhiên, ngắn gọn, lịch sự, "
                "dễ hiểu với người Việt tập gym/tại nhà (ví dụ: 'Pushups' -> 'Hít đất', 'Pullups' -> 'Kéo xà đơn', "
                "'3/4 Sit-Up' -> 'Gập bụng 3/4', '90/90 Hip Switches' -> 'Xoay hông 90/90'). "
                "Trả về đúng JSON object dạng {\"<id>\": \"<ten_tieng_viet>\"}.\n\n"
                + json.dumps(payload, ensure_ascii=False)
            )
            res = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            mapping = json.loads(res.text or "{}")
            for ex in batch:
                vi = mapping.get(str(ex.id))
                if isinstance(vi, str) and vi.strip():
                    ex.name_vi = vi.strip()[:200]
                    updated_total += 1
            db.commit()
            print(f"Batch {i // batch_size + 1}: translated {len(batch)} (total={updated_total})")

        print(f"Done. Total translated: {updated_total}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
