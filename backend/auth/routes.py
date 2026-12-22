from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from auth.jwt import create_access_token

router = APIRouter(tags=["Authentication"])


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    email: str
    password: str


@router.post("/register")
def register(data: RegisterRequest):
    # Supabase Auth user creation will be connected in the next step.
    if not data.email or not data.password:
        raise HTTPException(status_code=400, detail="Credentials required")

    return {
        "message": "Registration endpoint ready for Supabase Auth",
        "email": data.email
    }


@router.post("/login")
def login(data: LoginRequest):
    # Demo authentication. Supabase Auth verification will replace this.
    if not data.email or not data.password:
        raise HTTPException(status_code=400, detail="Credentials required")

    token = create_access_token({"sub": data.email})

    return {
        "access_token": token,
        "token_type": "bearer"
    }


@router.get("/me")
def me():
    return {"message": "Authenticated PEGAS user"}
