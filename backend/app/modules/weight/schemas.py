from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class WeightCreate(BaseModel):
    weight_kg: float = Field(..., gt=20, lt=300, description="Cân nặng (kg)")
    source: str = Field(default="MANUAL", pattern="^(MANUAL|OCR)$")
    measured_at: Optional[datetime] = None
    note: Optional[str] = None


class WeightUpdate(BaseModel):
    weight_kg: Optional[float] = Field(default=None, gt=20, lt=300)
    measured_at: Optional[datetime] = None
    note: Optional[str] = None


class WeightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    weight_kg: float
    source: str
    measured_at: datetime
    note: Optional[str] = None


class WeightListOut(BaseModel):
    items: list[WeightResponse]
    latest_weight: Optional[WeightResponse] = None


class BodyPhotoCreate(BaseModel):
    storage_path: str
    view_type: str = Field(default="FRONT", pattern="^(FRONT|SIDE|BACK)$")
    caption: Optional[str] = Field(default=None, max_length=200)


class BodyPhotoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    storage_path: str
    view_type: str
    caption: Optional[str] = None
    captured_at: datetime
