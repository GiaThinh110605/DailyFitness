import jwt
from fastapi.testclient import TestClient
from app.core import security
from app.main import app


def test_health_check(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_jwt_auth_rejects_missing_or_invalid_token(db_session):
    # Clear dependency override for security to test real JWT verification
    app.dependency_overrides.clear()
    with TestClient(app) as raw_client:
        res_missing = raw_client.get("/api/v1/me")
        assert res_missing.status_code in (401, 403)

        res_invalid = raw_client.get("/api/v1/me", headers={"Authorization": "Bearer invalid.token.here"})
        assert res_invalid.status_code == 401


def test_jwt_auth_accepts_valid_token(monkeypatch, db_session):
    from app.core.database import get_db

    monkeypatch.setattr(security, "SUPABASE_JWT_SECRET", "test-secret-key-12345678901234567890")
    token = jwt.encode(
        {"sub": "11111111-1111-1111-1111-111111111111", "aud": "authenticated"},
        "test-secret-key-12345678901234567890",
        algorithm="HS256",
    )

    app.dependency_overrides[get_db] = lambda: db_session
    with TestClient(app) as raw_client:
        res = raw_client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 200
        assert res.json()["id"] == "11111111-1111-1111-1111-111111111111"
    app.dependency_overrides.clear()
