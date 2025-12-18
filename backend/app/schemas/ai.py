from pydantic import BaseModel, Field
from typing import List, Literal, Optional


# Classification field schemas
class ConfidenceField(BaseModel):
    value: str
    confidence: float = Field(ge=0, le=1)


class ToneField(BaseModel):
    preset: str
    confidence: float = Field(ge=0, le=1)


class StyleField(BaseModel):
    length: str
    emoji: str
    confidence: float = Field(ge=0, le=1)


class LanguageField(BaseModel):
    bcp47: str
    confidence: float = Field(ge=0, le=1)


# Classification response
class ClassificationResponse(BaseModel):
    intent: ConfidenceField
    context: ConfidenceField
    audience: ConfidenceField
    suggested_output: ConfidenceField
    tone: ToneField
    style: StyleField
    input_language: LanguageField


# Generation schemas
class GenerationSelections(BaseModel):
    intent: Literal["inform", "request", "persuade", "reflect", "decide", "instruct", "express_emotion", "rizz", "plan", "evaluate"]
    context: Literal["official", "casual", "rizz", "academic", "productivity"]
    audience: Literal["boss", "client", "teammate", "hr", "friend", "partner_crush", "public", "self"]
    output_type: str
    tone_preset: Literal["formal", "neutral", "friendly", "playful", "witty", "assertive", "empathetic"]
    length: Literal["short", "medium", "long"]
    emoji: Literal["off", "light", "on"]
    input_language: str
    output_language: str


class OutputItem(BaseModel):
    id: int = Field(ge=1, le=3)
    title: str
    text: str


class GenerationResponse(BaseModel):
    outputs: List[OutputItem] = Field(min_length=3, max_length=3)


# Request schemas
class AutocorrectRequest(BaseModel):
    raw_text: str


class AutocorrectResponse(BaseModel):
    canonical_text: str


class ClassifyRequest(BaseModel):
    canonical_text: str


class GenerateRequest(BaseModel):
    canonical_text: str
    selections: GenerationSelections


class TranscribeResponse(BaseModel):
    raw_text: str
    input_language: str


# Allowed values for validation
ALLOWED_INTENTS = ["inform", "request", "persuade", "reflect", "decide", "instruct", "express_emotion", "rizz", "plan", "evaluate"]
ALLOWED_CONTEXTS = ["official", "casual", "rizz", "academic", "productivity"]
ALLOWED_AUDIENCES = ["boss", "client", "teammate", "hr", "friend", "partner_crush", "public", "self"]
ALLOWED_TONE_PRESETS = ["formal", "neutral", "friendly", "playful", "witty", "assertive", "empathetic"]
ALLOWED_LENGTHS = ["short", "medium", "long"]
ALLOWED_EMOJI = ["off", "light", "on"]

OUTPUT_TYPES_BY_CONTEXT = {
    "official": ["email", "chat", "meeting_notes", "tasks", "evaluation_feedback"],
    "casual": ["chat_reply", "explanation", "update"],
    "rizz": ["opener", "reply", "compliment", "conversation_extender"],
    "academic": ["study_notes", "summary", "flashcards", "email_to_professor"],
    "productivity": ["task_list", "action_items", "decision_log", "summary"]
}

