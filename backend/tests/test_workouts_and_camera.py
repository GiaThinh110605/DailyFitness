def test_workout_plan_session_and_camera_coach_flow(client, seeded_exercise):
    ex_id = str(seeded_exercise["exercise"].id)

    # 1. Create workout plan
    plan_res = client.post(
        "/api/v1/workout-plans",
        json={
            "name": "Leg Day",
            "plan_type": "USER_PLAN",
            "days": [
                {
                    "day_number": 1,
                    "name": "Lower Body",
                    "exercises": [{"exercise_id": ex_id, "target_sets": 2, "target_reps": 10}],
                }
            ],
        },
    )
    assert plan_res.status_code == 201
    plan_id = plan_res.json()["id"]

    # 2. Start workout session
    sess_res = client.post(
        "/api/v1/workout-sessions",
        json={"plan_id": plan_id, "exercises": [{"exercise_id": ex_id, "target_sets": 2, "target_reps": 10}]},
    )
    assert sess_res.status_code == 201
    sess = sess_res.json()
    session_id = sess["id"]
    sess_ex_id = sess["exercises"][0]["id"]
    set_1_id = sess["exercises"][0]["sets"][0]["id"]

    # 3. Record set 1 (10 reps x 60kg = 600kg volume)
    set_res = client.patch(
        f"/api/v1/workout-sessions/{session_id}/sets/{set_1_id}",
        json={"actual_reps": 10, "actual_weight_kg": 60, "rpe": 8.0, "completed": True},
    )
    assert set_res.status_code == 200
    assert set_res.json()["completed"] is True

    # 4. Camera Coach config -> start -> complete
    cfg_res = client.get(f"/api/v1/exercises/{ex_id}/camera-config?camera_angle=SIDE")
    assert cfg_res.status_code == 200
    assert cfg_res.json()["supported"] is True

    cam_start = client.post(
        f"/api/v1/workout-sessions/{session_id}/camera-sessions",
        json={"exercise_id": ex_id, "session_exercise_id": sess_ex_id, "camera_angle": "SIDE"},
    )
    assert cam_start.status_code == 201
    cam_id = cam_start.json()["id"]

    cam_done = client.post(
        f"/api/v1/camera-sessions/{cam_id}/complete",
        json={
            "total_reps": 10,
            "confidence": 0.92,
            "feedback_events": [{"message": "Knee valgus detected", "confidence": 0.85}],
        },
    )
    assert cam_done.status_code == 200
    assert cam_done.json()["total_reps_recorded"] == 10
    assert cam_done.json()["feedback_count"] == 1

    # 5. Complete workout session & verify summary totals
    summary_res = client.post(f"/api/v1/workout-sessions/{session_id}/complete")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["status"] == "COMPLETED"
    assert summary["total_sets_completed"] == 1
    assert summary["total_reps"] == 10
    assert summary["total_volume_kg"] == 600.0
