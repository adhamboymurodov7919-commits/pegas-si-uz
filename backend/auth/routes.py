from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from auth.supabase_service import get_supabase
from auth.dependencies import get_current_user
from database.profiles_service import get_profile

router = APIRouter(tags=["Authentication"])


class AuthRequest(BaseModel):
    email: str
    password: str


@router.post("/register")
def register(data: AuthRequest):
    try:
        client = get_supabase()
        result = client.auth.sign_up({
            "email": data.email,
            "password": data.password
        })
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login")
def login(data: AuthRequest):
    try:
        client = get_supabase()
        result = client.auth.sign_in_with_password({
            "email": data.email,
            "password": data.password
        })
        return {
            "access_token": result.session.access_token,
            "refresh_token": result.session.refresh_token,
            "token_type": "bearer"
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


@router.get("/me")
def me(user=Depends(get_current_user)):
    profile = get_profile(user.get("sub"))
    return {
        "user": user,
        "profile": profile
    }
