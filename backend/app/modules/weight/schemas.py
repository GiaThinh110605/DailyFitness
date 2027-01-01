from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, model_validator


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


class BodyMeasurementCreate(BaseModel):
    waist_cm: Optional[float] = Field(default=None, gt=20, lt=300)
    chest_cm: Optional[float] = Field(default=None, gt=20, lt=300)
    arm_cm: Optional[float] = Field(default=None, gt=10, lt=150)
    thigh_cm: Optional[float] = Field(default=None, gt=15, lt=200)
    hip_cm: Optional[float] = Field(default=None, gt=20, lt=300)
    note: Optional[str] = Field(default=None, max_length=200)
    measured_at: Optional[datetime] = None

    @model_validator(mode="after")
    def require_at_least_one(self):
        if all(
            v is None
            for v in (self.waist_cm, self.chest_cm, self.arm_cm, self.thigh_cm, self.hip_cm)
        ):
            raise ValueError("Cần nhập ít nhất 1 chỉ số vòng đo cơ thể")
        return self


class BodyMeasurementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    waist_cm: Optional[float] = None
    chest_cm: Optional[float] = None
    arm_cm: Optional[float] = None
    thigh_cm: Optional[float] = None
    hip_cm: Optional[float] = None
    note: Optional[str] = None
    measured_at: datetime
