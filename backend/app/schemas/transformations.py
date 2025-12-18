from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime


class TransformationCreate(BaseModel):
    input_text: str
    canonical_text: str
    inferred_json: dict
    selected_json: dict
    outputs_json: dict
    input_language: str
    output_language: str


class TransformationResponse(BaseModel):
    id: str
    input_text: str
    canonical_text: str
    inferred_json: Optional[dict] = None
    selected_json: Optional[dict] = None
    outputs_json: Optional[dict] = None
    input_language: Optional[str] = None
    output_language: Optional[str] = None
    created_at: datetime


class TransformationCreateResponse(BaseModel):
    id: str
    created_at: datetime


class TransformationListResponse(BaseModel):
    items: List[TransformationResponse]
    next_cursor: Optional[str] = None


class DeleteResponse(BaseModel):
    ok: bool = True

