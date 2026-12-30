import os
from pathlib import Path
import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

_APP_DIR = Path(__file__).resolve().parents[2]
load_dotenv(_APP_DIR / ".env")
load_dotenv(_APP_DIR.parent / ".env")

router = APIRouter(prefix="/auth", tags=["Authentication"])

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_PUBLISHABLE_KEY", "")


class AuthRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str | None = None
    email: str | None = None


def _supabase_headers() -> dict[str, str]:
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase Auth chưa được cấu hình trên Backend (.env)",
        )
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
    }


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: AuthRequest):
    headers = _supabase_headers()
    with httpx.Client(timeout=15.0) as client:
        # Create confirmed user via Supabase Admin API so local testing works immediately
        create_res = client.post(
            f"{SUPABASE_URL}/auth/v1/admin/users",
            headers=headers,
            json={"email": payload.email, "password": payload.password, "email_confirm": True},
        )
        if create_res.status_code >= 400:
            err = create_res.json()
            raise HTTPException(
                status_code=create_res.status_code,
                detail=err.get("msg") or err.get("message") or "Đăng ký thất bại",
            )

        # Sign in right away to return access_token
        login_res = client.post(
            f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
            headers=headers,
            json={"email": payload.email, "password": payload.password},
        )
        if login_res.status_code >= 400:
            raise HTTPException(status_code=login_res.status_code, detail="Tạo tài khoản xong nhưng đăng nhập thất bại")
        data = login_res.json()
        return AuthResponse(
            access_token=data["access_token"],
            user_id=(data.get("user") or {}).get("id"),
            email=(data.get("user") or {}).get("email"),
        )


@router.post("/login", response_model=AuthResponse)
def login(payload: AuthRequest):
    headers = _supabase_headers()
    with httpx.Client(timeout=15.0) as client:
        res = client.post(
            f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
            headers=headers,
            json={"email": payload.email, "password": payload.password},
        )
        if res.status_code >= 400:
            err = res.json()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=err.get("error_description") or err.get("msg") or "Email hoặc mật khẩu không đúng",
            )
        data = res.json()
        return AuthResponse(
            access_token=data["access_token"],
            user_id=(data.get("user") or {}).get("id"),
            email=(data.get("user") or {}).get("email"),
        )
