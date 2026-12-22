from fastapi import FastAPI
from auth.routes import router as auth_router

app = FastAPI(title="PEGAS AI API")

app.include_router(auth_router, prefix="/auth", tags=["Authentication"])

@app.get("/")
def root():
    return {"project": "PEGAS AI", "status": "running"}
