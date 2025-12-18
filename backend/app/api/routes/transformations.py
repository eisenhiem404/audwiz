import json
import hashlib
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Transformation, Subscription
from app.core.security import get_current_user_id
from app.schemas.transformations import (
    TransformationCreate,
    TransformationResponse,
    TransformationCreateResponse,
    TransformationListResponse,
    DeleteResponse
)

router = APIRouter(prefix="/transformations", tags=["transformations"])


async def check_subscription(user_id: str, db: Session) -> bool:
    """Check if user has active subscription."""
    subscription = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    return subscription and subscription.status == "active"


def generate_input_hash(canonical_text: str, selected_json: dict) -> str:
    """Generate hash for caching."""
    selection_str = json.dumps(selected_json, sort_keys=True)
    combined = f"{canonical_text}|{selection_str}"
    return hashlib.sha256(combined.encode()).hexdigest()


@router.post("", response_model=TransformationCreateResponse)
async def create_transformation(
    request: TransformationCreate,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Save a transformation to history."""
    if not await check_subscription(user_id, db):
        raise HTTPException(status_code=403, detail="Active subscription required")
    
    input_hash = generate_input_hash(request.canonical_text, request.selected_json)
    
    transformation = Transformation(
        user_id=user_id,
        input_text=request.input_text,
        canonical_text=request.canonical_text,
        inferred_json=json.dumps(request.inferred_json),
        selected_json=json.dumps(request.selected_json),
        outputs_json=json.dumps(request.outputs_json),
        input_language=request.input_language,
        output_language=request.output_language,
        input_hash=input_hash
    )
    
    db.add(transformation)
    db.commit()
    db.refresh(transformation)
    
    return TransformationCreateResponse(
        id=transformation.id,
        created_at=transformation.created_at
    )


@router.get("", response_model=TransformationListResponse)
async def list_transformations(
    cursor: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """List user's transformations with cursor pagination."""
    query = db.query(Transformation).filter(
        Transformation.user_id == user_id,
        Transformation.deleted_at.is_(None)
    ).order_by(Transformation.created_at.desc())
    
    if cursor:
        # Decode cursor (it's a datetime string)
        try:
            cursor_time = datetime.fromisoformat(cursor)
            query = query.filter(Transformation.created_at < cursor_time)
        except ValueError:
            pass
    
    transformations = query.limit(limit + 1).all()
    
    has_more = len(transformations) > limit
    items = transformations[:limit]
    
    next_cursor = None
    if has_more and items:
        next_cursor = items[-1].created_at.isoformat()
    
    return TransformationListResponse(
        items=[
            TransformationResponse(
                id=t.id,
                input_text=t.input_text,
                canonical_text=t.canonical_text,
                inferred_json=json.loads(t.inferred_json) if t.inferred_json else None,
                selected_json=json.loads(t.selected_json) if t.selected_json else None,
                outputs_json=json.loads(t.outputs_json) if t.outputs_json else None,
                input_language=t.input_language,
                output_language=t.output_language,
                created_at=t.created_at
            )
            for t in items
        ],
        next_cursor=next_cursor
    )


@router.delete("/{transformation_id}", response_model=DeleteResponse)
async def delete_transformation(
    transformation_id: str,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Soft delete a transformation."""
    transformation = db.query(Transformation).filter(
        Transformation.id == transformation_id,
        Transformation.user_id == user_id,
        Transformation.deleted_at.is_(None)
    ).first()
    
    if not transformation:
        raise HTTPException(status_code=404, detail="Transformation not found")
    
    transformation.deleted_at = datetime.utcnow()
    db.commit()
    
    return DeleteResponse(ok=True)

