from datetime import datetime, timedelta
from jose import jwt

SECRET_KEY = "PEGAS_CHANGE_SECRET"
ALGORITHM = "HS256"


def create_token(data: dict, expires_minutes: int = 30):
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(minutes=expires_minutes)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str):
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
