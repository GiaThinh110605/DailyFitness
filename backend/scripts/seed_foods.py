import sys
import uuid
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from dotenv import load_dotenv

load_dotenv(ROOT_DIR / "app" / ".env")

from sqlalchemy import text
from app.core.database import Base, SessionLocal, engine
from app.modules.nutrition.models import Food

from app.modules.users import models as _u  # noqa: F401
from app.modules.exercises import models as _e  # noqa: F401
from app.modules.weight import models as _w  # noqa: F401
from app.modules.workouts import models as _wo  # noqa: F401

# Evidence-based Vietnamese gym & healthy meals (Viện Dinh dưỡng Quốc gia + USDA)
# Prices calibrated to Chợ / Bách Hóa Xanh (home-cooked) & GrabFood (delivery)
VN_FOODS = [
    # --- BREAKFAST ---
    {
        "name": "Trứng luộc & Khoai lang",
        "food_type": "BREAKFAST",
        "description": "2 trứng gà luộc, 200g khoai lang nướng, xà lách (Nguồn: Viện Dinh Dưỡng)",
        "image_url": "/foods/trung-khoai-lang.jpg",
        "price_source": "Chợ / Tự nấu",
        "serving_grams": 350,
        "calories_per_100g": 125.7,
        "protein_per_100g": 6.9,
        "carbs_per_100g": 12.9,
        "fat_per_100g": 4.0,
        "estimated_price_vnd_per_serving": 20000,
    },
    {
        "name": "3 Trứng luộc & Salad rau (Giảm mỡ)",
        "food_type": "BREAKFAST",
        "description": "3 trứng gà luộc, 150g rau xanh & cà chua bi, ít carb",
        "image_url": "/foods/trung-khoai-lang.jpg",
        "price_source": "Chợ / Tự nấu",
        "serving_grams": 300,
        "calories_per_100g": 95.0,
        "protein_per_100g": 7.5,
        "carbs_per_100g": 2.5,
        "fat_per_100g": 5.5,
        "estimated_price_vnd_per_serving": 18000,
    },
    {
        "name": "Bánh mì trứng ốp la",
        "food_type": "BREAKFAST",
        "description": "1 ổ bánh mì giòn, 2 trứng ốp la, dưa leo & ngò",
        "image_url": "/foods/banh-mi-op-la.jpg",
        "price_source": "GrabFood / Tiệm bánh mì",
        "serving_grams": 220,
        "calories_per_100g": 177.3,
        "protein_per_100g": 7.3,
        "carbs_per_100g": 20.0,
        "fat_per_100g": 6.8,
        "estimated_price_vnd_per_serving": 22000,
    },
    {
        "name": "Bánh mì nguyên cám & 3 Trứng (Tăng cơ)",
        "food_type": "BREAKFAST",
        "description": "Bánh mì đen/nguyên cám, 3 trứng ốp la ít dầu, dưa leo",
        "image_url": "/foods/banh-mi-op-la.jpg",
        "price_source": "Chợ / Tự nấu",
        "serving_grams": 280,
        "calories_per_100g": 165.0,
        "protein_per_100g": 9.0,
        "carbs_per_100g": 16.5,
        "fat_per_100g": 6.2,
        "estimated_price_vnd_per_serving": 28000,
    },
    # --- LUNCH ---
    {
        "name": "Cơm ức gà áp chảo & Rau cải",
        "food_type": "LUNCH",
        "description": "160g ức gà áp chảo, 180g cơm trắng, cải thìa luộc (USDA)",
        "image_url": "/foods/uc-ga-ap-chao.jpg",
        "price_source": "Chợ / Bách Hóa Xanh",
        "serving_grams": 450,
        "calories_per_100g": 108.9,
        "protein_per_100g": 10.2,
        "carbs_per_100g": 12.2,
        "fat_per_100g": 1.6,
        "estimated_price_vnd_per_serving": 28000,
    },
    {
        "name": "Cơm gạo lứt & 200g Ức gà (Tăng cơ)",
        "food_type": "LUNCH",
        "description": "200g ức gà nạc, 200g cơm gạo lứt, cải thìa luộc",
        "image_url": "/foods/uc-ga-ap-chao.jpg",
        "price_source": "Chợ / Bách Hóa Xanh",
        "serving_grams": 500,
        "calories_per_100g": 116.0,
        "protein_per_100g": 11.4,
        "carbs_per_100g": 12.5,
        "fat_per_100g": 1.8,
        "estimated_price_vnd_per_serving": 35000,
    },
    {
        "name": "Cơm gà xé phay",
        "food_type": "LUNCH",
        "description": "Cơm nghệ, ức gà xé phay, dưa leo & rau răm",
        "image_url": "/foods/com-ga-xe-phay.jpg",
        "price_source": "GrabFood / Quán cơm",
        "serving_grams": 450,
        "calories_per_100g": 137.8,
        "protein_per_100g": 9.3,
        "carbs_per_100g": 15.6,
        "fat_per_100g": 3.6,
        "estimated_price_vnd_per_serving": 45000,
    },
    {
        "name": "Cơm gà xé phay ít cơm (Giảm mỡ)",
        "food_type": "LUNCH",
        "description": "150g ức gà xé, nửa phần cơm, thêm dưa leo & rau thơm",
        "image_url": "/foods/com-ga-xe-phay.jpg",
        "price_source": "GrabFood / Eat Clean",
        "serving_grams": 380,
        "calories_per_100g": 105.0,
        "protein_per_100g": 10.5,
        "carbs_per_100g": 10.0,
        "fat_per_100g": 2.4,
        "estimated_price_vnd_per_serving": 45000,
    },
    {
        "name": "Bún thịt nướng",
        "food_type": "LUNCH",
        "description": "Bún tươi, thịt heo nướng nạc, rau sống & đồ chua",
        "image_url": "/foods/bun-thit-nuong.jpg",
        "price_source": "GrabFood / Quán ăn",
        "serving_grams": 450,
        "calories_per_100g": 124.4,
        "protein_per_100g": 6.2,
        "carbs_per_100g": 15.1,
        "fat_per_100g": 4.0,
        "estimated_price_vnd_per_serving": 42000,
    },
    {
        "name": "Bún thịt nạc nướng thêm thịt (Gym)",
        "food_type": "LUNCH",
        "description": "150g thịt nạc vai nướng, bún tươi vừa phải, nhiều rau sống",
        "image_url": "/foods/bun-thit-nuong.jpg",
        "price_source": "GrabFood / Quán ăn",
        "serving_grams": 480,
        "calories_per_100g": 126.0,
        "protein_per_100g": 8.2,
        "carbs_per_100g": 13.5,
        "fat_per_100g": 4.1,
        "estimated_price_vnd_per_serving": 50000,
    },
    # --- DINNER ---
    {
        "name": "Thịt bò xào rau củ & Cơm",
        "food_type": "DINNER",
        "description": "130g thịt bò thăn, bông cải xanh, ớt chuông & cơm trắng",
        "image_url": "/foods/thit-bo-rau-cu.jpg",
        "price_source": "GrabFood / Quán cơm",
        "serving_grams": 450,
        "calories_per_100g": 142.2,
        "protein_per_100g": 8.9,
        "carbs_per_100g": 13.8,
        "fat_per_100g": 4.9,
        "estimated_price_vnd_per_serving": 50000,
    },
    {
        "name": "Bò thăn xào bông cải ít cơm (Giảm mỡ)",
        "food_type": "DINNER",
        "description": "150g bò thăn nạc, 200g bông cải & ớt chuông, 100g cơm",
        "image_url": "/foods/thit-bo-rau-cu.jpg",
        "price_source": "Chợ / Tự nấu",
        "serving_grams": 420,
        "calories_per_100g": 107.0,
        "protein_per_100g": 9.8,
        "carbs_per_100g": 9.5,
        "fat_per_100g": 3.1,
        "estimated_price_vnd_per_serving": 42000,
    },
    {
        "name": "Ức gà áp chảo & Rau luộc (Bữa tối nhẹ)",
        "food_type": "DINNER",
        "description": "150g ức gà áp chảo, ít cơm, rau xanh luộc",
        "image_url": "/foods/uc-ga-ap-chao.jpg",
        "price_source": "Chợ / Bách Hóa Xanh",
        "serving_grams": 380,
        "calories_per_100g": 102.6,
        "protein_per_100g": 11.1,
        "carbs_per_100g": 10.5,
        "fat_per_100g": 1.8,
        "estimated_price_vnd_per_serving": 25000,
    },
    {
        "name": "Ức gà áp chảo & Khoai lang (Tăng cơ tối)",
        "food_type": "DINNER",
        "description": "180g ức gà áp chảo, 150g khoai lang, rau cải luộc",
        "image_url": "/foods/uc-ga-ap-chao.jpg",
        "price_source": "Chợ / Tự nấu",
        "serving_grams": 430,
        "calories_per_100g": 112.0,
        "protein_per_100g": 10.8,
        "carbs_per_100g": 11.8,
        "fat_per_100g": 1.7,
        "estimated_price_vnd_per_serving": 32000,
    },
    {
        "name": "Trứng luộc & Khoai lang (Tối tiết kiệm)",
        "food_type": "DINNER",
        "description": "2 trứng gà luộc, 150g khoai lang, xà lách trộn",
        "image_url": "/foods/trung-khoai-lang.jpg",
        "price_source": "Chợ / Tự nấu",
        "serving_grams": 320,
        "calories_per_100g": 115.0,
        "protein_per_100g": 6.8,
        "carbs_per_100g": 12.0,
        "fat_per_100g": 3.8,
        "estimated_price_vnd_per_serving": 19000,
    },
    {
        "name": "Cơm gà xé phay (Bữa tối)",
        "food_type": "DINNER",
        "description": "Cơm nghệ, ức gà xé phay, dưa leo & rau răm",
        "image_url": "/foods/com-ga-xe-phay.jpg",
        "price_source": "GrabFood / Quán cơm",
        "serving_grams": 430,
        "calories_per_100g": 135.0,
        "protein_per_100g": 9.4,
        "carbs_per_100g": 15.0,
        "fat_per_100g": 3.5,
        "estimated_price_vnd_per_serving": 45000,
    },
]


def seed_foods():
    if engine is None or SessionLocal is None:
        raise RuntimeError("DATABASE_URL is not configured")

    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE foods ADD COLUMN IF NOT EXISTS image_url TEXT"))
        conn.execute(text("ALTER TABLE foods ADD COLUMN IF NOT EXISTS price_source VARCHAR(80)"))
        conn.execute(text("ALTER TABLE foods ADD COLUMN IF NOT EXISTS serving_grams NUMERIC(6,2) NOT NULL DEFAULT 350"))
        conn.execute(text("ALTER TABLE planned_meal_items ADD COLUMN IF NOT EXISTS image_url_snapshot TEXT"))

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = {f.name: f for f in db.query(Food).all()}
        added = 0
        for item in VN_FOODS:
            if item["name"] in existing:
                f = existing[item["name"]]
                for k, v in item.items():
                    setattr(f, k, v)
            else:
                db.add(Food(id=uuid.uuid4(), **item))
                added += 1
        db.commit()
        print(f"Seeded/updated {len(VN_FOODS)} VN foods ({added} new).")
    finally:
        db.close()


if __name__ == "__main__":
    seed_foods()
