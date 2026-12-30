import uuid
from app.core.security import get_current_user_id
from app.main import app

TEST_USER_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
OTHER_USER_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")


def test_weight_records_crud_and_ownership(client):
    # Invalid weight rejected by Pydantic
    bad = client.post("/api/v1/weight-records", json={"weight_kg": 10})
    assert bad.status_code == 422

    # Create valid weight record
    created = client.post("/api/v1/weight-records", json={"weight_kg": 68.5, "source": "OCR", "note": "Morning"})
    assert created.status_code == 201
    record_id = created.json()["id"]

    # List returns latest_weight
    listed = client.get("/api/v1/weight-records").json()
    assert len(listed["items"]) == 1
    assert listed["latest_weight"]["weight_kg"] == 68.5

    # Ownership check: another user cannot modify or delete
    app.dependency_overrides[get_current_user_id] = lambda: OTHER_USER_ID
    assert client.patch(f"/api/v1/weight-records/{record_id}", json={"weight_kg": 70}).status_code == 404
    assert client.delete(f"/api/v1/weight-records/{record_id}").status_code == 404

    # Restore owner and delete
    app.dependency_overrides[get_current_user_id] = lambda: TEST_USER_ID
    assert client.patch(f"/api/v1/weight-records/{record_id}", json={"weight_kg": 68.0}).json()["weight_kg"] == 68.0
    assert client.delete(f"/api/v1/weight-records/{record_id}").status_code == 204


def test_nutrition_calculator_and_budget_meal_planner(client):
    # Deterministic Mifflin-St Jeor calculation
    calc = client.post(
        "/api/v1/nutrition/calculations",
        json={
            "age": 26,
            "gender": "MALE",
            "height_cm": 172,
            "weight_kg": 68,
            "activity_level": "MODERATE",
            "goal": "LOSE_FAT",
        },
    )
    assert calc.status_code == 201
    data = calc.json()
    assert data["bmi"] == 22.99
    assert data["bmr"] == 1630.0
    assert data["tdee"] == 2526.5
    assert data["target_calories"] == 2126.5

    # Budget meal planner (50,000 VND/day)
    plan_res = client.post(
        "/api/v1/meal-plans/generate",
        json={"name": "Sinh viên tiết kiệm", "start_date": "2026-12-27", "days": 2, "daily_budget_vnd": 50000},
    )
    assert plan_res.status_code == 201
    plan = plan_res.json()
    assert len(plan["meals"]) == 6  # 2 days * 3 meals (BREAKFAST, LUNCH, DINNER)

    # Home summary aggregates everything
    home = client.get("/api/v1/home/summary")
    assert home.status_code == 200
    assert "profile" in home.json()
