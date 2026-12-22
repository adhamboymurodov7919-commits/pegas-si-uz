from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from auth.jwt import create_access_token

router = APIRouter()

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
def login(data: LoginRequest):
    # Demo authentication. Database verification will be added with Supabase.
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
