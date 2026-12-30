import os
from functools import lru_cache
from pathlib import Path
from uuid import UUID
import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

_APP_DIR = Path(__file__).resolve().parents[1]
load_dotenv(_APP_DIR / ".env")
load_dotenv(_APP_DIR.parent / ".env")

security_scheme = HTTPBearer()

SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")
SUPABASE_JWKS_URL = os.getenv("SUPABASE_JWKS_URL", "")


@lru_cache(maxsize=1)
def _get_jwks_client() -> jwt.PyJWKClient | None:
    if not SUPABASE_JWKS_URL:
        return None
    return jwt.PyJWKClient(SUPABASE_JWKS_URL)


def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security_scheme),
) -> UUID:
    token = credentials.credentials
    try:
        header = jwt.get_unverified_header(token)
        alg = header.get("alg", "HS256")

        if alg in ("ES256", "RS256"):
            jwks_client = _get_jwks_client()
            if not jwks_client:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="SUPABASE_JWKS_URL is not configured",
                )
            signing_key = jwks_client.get_signing_key_from_jwt(token).key
            payload = jwt.decode(
                token,
                signing_key,
                algorithms=[alg],
                audience="authenticated",
            )
        else:
            payload = jwt.decode(
                token,
                SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token missing user_id (sub)",
            )
        return UUID(user_id)
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired token ({type(exc).__name__}: {exc})",
        )
