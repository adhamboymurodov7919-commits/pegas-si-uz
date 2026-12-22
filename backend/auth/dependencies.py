from fastapi import Header, HTTPException

from .supabase_auth import verify_supabase_token


def get_current_user(authorization: str | None = Header(default=None)):
    """Get current user from Supabase Bearer token."""

    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization token required")

    token = authorization.replace("Bearer ", "")
    user = verify_supabase_token(token)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")

    return user
