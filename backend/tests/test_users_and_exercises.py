def test_profile_and_goals_flow(client, seeded_exercise):
    # Auto-create profile on first GET /me
    res_me = client.get("/api/v1/me")
    assert res_me.status_code == 200
    assert res_me.json()["full_name"] is None

    # Update profile
    res_patch = client.patch(
        "/api/v1/me",
        json={"full_name": "Minh Nguyen", "gender": "MALE", "height_cm": 172},
    )
    assert res_patch.status_code == 200
    assert res_patch.json()["full_name"] == "Minh Nguyen"
    assert res_patch.json()["height_cm"] == 172.0

    # Create 2 goals -> only the newest is active
    g1 = client.post(
        "/api/v1/fitness-goals",
        json={"goal_type": "LOSE_FAT", "target_value": 65, "start_date": "2026-01-01"},
    )
    assert g1.status_code == 201
    g2 = client.post(
        "/api/v1/fitness-goals",
        json={"goal_type": "GAIN_MUSCLE", "target_value": 70, "start_date": "2026-02-01"},
    )
    assert g2.status_code == 201

    goals = client.get("/api/v1/fitness-goals").json()
    assert len(goals) == 2
    active_goals = [g for g in goals if g["is_active"]]
    assert len(active_goals) == 1
    assert active_goals[0]["goal_type"] == "GAIN_MUSCLE"

    # Replace user equipment
    eq_id = str(seeded_exercise["equipment"].id)
    res_eq = client.put("/api/v1/me/equipment", json={"equipment_ids": [eq_id]})
    assert res_eq.status_code == 200
    assert len(res_eq.json()) == 1
    assert res_eq.json()[0]["name"] == "Barbell"


def test_exercise_library_search_filter_and_favorites(client, seeded_exercise):
    ex_id = str(seeded_exercise["exercise"].id)

    res_list = client.get("/api/v1/exercises?q=Squat&muscle=Legs&equipment=Barbell")
    assert res_list.status_code == 200
    assert res_list.json()["total"] == 1
    assert res_list.json()["items"][0]["id"] == ex_id

    res_detail = client.get(f"/api/v1/exercises/{ex_id}")
    assert res_detail.status_code == 200
    assert res_detail.json()["name"] == "Barbell Squat"

    # Favorite & unfavorite
    assert client.put(f"/api/v1/me/favorites/exercises/{ex_id}").json()["favorited"] is True
    assert len(client.get("/api/v1/me/favorites/exercises").json()) == 1
    assert client.delete(f"/api/v1/me/favorites/exercises/{ex_id}").status_code == 204
    assert len(client.get("/api/v1/me/favorites/exercises").json()) == 0
