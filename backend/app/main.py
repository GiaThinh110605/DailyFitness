import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator
from sqlalchemy import text
from app.core.database import Base, engine
from app.modules.admin.router import router as admin_router
from app.modules.ai.router import router as ai_router
from app.modules.auth.router import router as auth_router
from app.modules.exercises.router import router as exercises_router
from app.modules.nutrition.router import router as nutrition_router
from app.modules.users.router import router as users_router
from app.modules.weight.router import router as weight_router
from app.modules.workouts.router import router as workouts_router

# Import all models so SQLAlchemy registers every table on Base.metadata
from app.modules.ai import models as _ai_models  # noqa: F401
from app.modules.exercises import models as _exercise_models  # noqa: F401
from app.modules.nutrition import models as _nutrition_models  # noqa: F401
from app.modules.users import models as _user_models  # noqa: F401
from app.modules.weight import models as _weight_models  # noqa: F401
from app.modules.workouts import models as _workout_models  # noqa: F401

@asynccontextmanager
async def lifespan(_app: FastAPI):
    if engine is not None and os.getenv("TESTING") != "1":
        Base.metadata.create_all(bind=engine)
        if engine.dialect.name == "postgresql":
            with engine.begin() as conn:
                conn.execute(
                    text(
                        """
                        ALTER TABLE nutrition_profiles
                          ADD COLUMN IF NOT EXISTS custom_target_calories NUMERIC(7, 2),
                          ADD COLUMN IF NOT EXISTS daily_burn_goal_kcal NUMERIC(7, 2) DEFAULT 300;
                        ALTER TABLE planned_meal_items
                          ADD COLUMN IF NOT EXISTS is_consumed BOOLEAN NOT NULL DEFAULT FALSE;
                        ALTER TABLE profiles
                          ADD COLUMN IF NOT EXISTS avatar_url TEXT,
                          ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'USER',
                          ADD COLUMN IF NOT EXISTS plan_tier VARCHAR(20) NOT NULL DEFAULT 'FREE',
                          ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT FALSE;
                        ALTER TABLE exercises
                          ADD COLUMN IF NOT EXISTS name_vi VARCHAR(200);
                        """
                    )
                )
    yield


app = FastAPI(
    title="AI Fitness Companion API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.27:3000",
        "https://daily-fitness-eta.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app|http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+):3000",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"
app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(users_router, prefix=API_PREFIX)
app.include_router(exercises_router, prefix=API_PREFIX)
app.include_router(workouts_router, prefix=API_PREFIX)
app.include_router(weight_router, prefix=API_PREFIX)
app.include_router(nutrition_router, prefix=API_PREFIX)
app.include_router(ai_router, prefix=API_PREFIX)
app.include_router(admin_router, prefix=API_PREFIX)

Instrumentator().instrument(app).expose(app, include_in_schema=False)


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok"}
