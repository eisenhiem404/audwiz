from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Subscription
from app.core.security import get_current_user_id
from app.services.openai_service import (
    transcribe_audio,
    autocorrect_text,
    classify_text,
    generate_outputs
)
from app.schemas.ai import (
    AutocorrectRequest,
    AutocorrectResponse,
    ClassifyRequest,
    ClassificationResponse,
    GenerateRequest,
    GenerationResponse,
    TranscribeResponse
)

router = APIRouter(prefix="/ai", tags=["ai"])


async def check_subscription(user_id: str, db: Session) -> bool:
    """Check if user has active subscription."""
    subscription = db.query(Subscription).filter(Subscription.user_id == user_id).first()
    return subscription and subscription.status == "active"


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Transcribe audio file to text."""
    if not await check_subscription(user_id, db):
        raise HTTPException(status_code=403, detail="Active subscription required")
    
    # Validate file type
    allowed_types = ["audio/mpeg", "audio/wav", "audio/webm", "audio/mp4", "audio/m4a", "audio/ogg"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid file type. Allowed: {', '.join(allowed_types)}"
        )
    
    try:
        raw_text, language = await transcribe_audio(file.file, file.filename)
        return TranscribeResponse(raw_text=raw_text, input_language=language)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@router.post("/autocorrect", response_model=AutocorrectResponse)
async def autocorrect(
    request: AutocorrectRequest,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Autocorrect text (fix spelling and grammar only)."""
    if not await check_subscription(user_id, db):
        raise HTTPException(status_code=403, detail="Active subscription required")
    
    try:
        canonical_text = await autocorrect_text(request.raw_text)
        return AutocorrectResponse(canonical_text=canonical_text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Autocorrect failed: {str(e)}")


@router.post("/classify", response_model=ClassificationResponse)
async def classify(
    request: ClassifyRequest,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Classify text intent, context, audience, etc."""
    if not await check_subscription(user_id, db):
        raise HTTPException(status_code=403, detail="Active subscription required")
    
    try:
        classification = await classify_text(request.canonical_text)
        return classification
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Classification failed: {str(e)}")


@router.post("/generate", response_model=GenerationResponse)
async def generate(
    request: GenerateRequest,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Generate 3 output variants."""
    if not await check_subscription(user_id, db):
        raise HTTPException(status_code=403, detail="Active subscription required")
    
    try:
        outputs = await generate_outputs(request.canonical_text, request.selections)
        return outputs
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

