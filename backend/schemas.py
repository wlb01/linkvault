import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, HttpUrl


# ── Auth ──────────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── Links ─────────────────────────────────────────────────────────────────────

class LinkCreate(BaseModel):
    # Solo se recibe la URL; el resto lo genera Anthropic
    url: HttpUrl


class LinkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    title: str
    summary: str
    category: str
    created_at: datetime
