from datetime import date
from pydantic import BaseModel, Field


class CropCreate(BaseModel):
    variety: str | None = Field(default=None, max_length=50)
    location: str | None = Field(default=None, max_length=100)
    planting_date: date | None = None


class CropResponse(BaseModel):
    id: str
    crop_name: str
    variety: str | None = None
    location: str | None = None
    planting_date: date | None = None
