
from pydantic import BaseModel, ConfigDict, Field, field_validator
from datetime import datetime


class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("full_name", "email")
    @classmethod
    def prevent_blank_text(cls, value):
        if not value.strip():
            raise ValueError("This field cannot be empty")
        return value.strip()

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower()


class UserLogin(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower()


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class IncidentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=10, max_length=3000)
    category: str = Field(min_length=2, max_length=50)
    priority: str

    @field_validator("title", "description", "category")
    @classmethod
    def prevent_blank_text(cls, value):
        if not value.strip():
            raise ValueError("This field cannot be empty")
        return value.strip()

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, value):
        allowed = ["Critical", "High", "Medium", "Low"]
        if value not in allowed:
            raise ValueError("Invalid priority")
        return value


class IncidentResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    priority: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, value):
        allowed = ["Open", "Investigating", "Monitoring", "Resolved"]
        if value not in allowed:
            raise ValueError("Invalid incident status")
        return value


class NoteCreate(BaseModel):
    content: str = Field(min_length=1, max_length=3000)

    @field_validator("content")
    @classmethod
    def prevent_blank_note(cls, value):
        if not value.strip():
            raise ValueError("Note cannot be empty")
        return value.strip()


class NoteResponse(BaseModel):
    id: int
    content: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
