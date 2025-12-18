import json
import hashlib
from typing import Optional, BinaryIO
from openai import OpenAI
from cachetools import TTLCache
from app.core.config import get_settings
from app.schemas.ai import (
    ClassificationResponse,
    GenerationResponse,
    GenerationSelections,
    ALLOWED_INTENTS,
    ALLOWED_CONTEXTS,
    ALLOWED_AUDIENCES,
    ALLOWED_TONE_PRESETS,
    ALLOWED_LENGTHS,
    ALLOWED_EMOJI,
    OUTPUT_TYPES_BY_CONTEXT
)

settings = get_settings()
client = OpenAI(api_key=settings.openai_api_key)

# Cache for generation results (24h TTL)
generation_cache = TTLCache(maxsize=1000, ttl=settings.generation_cache_ttl)


# JSON Schemas for structured outputs
CLASSIFICATION_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "intent": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "value": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["value", "confidence"]
        },
        "context": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "value": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["value", "confidence"]
        },
        "audience": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "value": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["value", "confidence"]
        },
        "suggested_output": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "value": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["value", "confidence"]
        },
        "tone": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "preset": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["preset", "confidence"]
        },
        "style": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "length": {"type": "string"},
                "emoji": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["length", "emoji", "confidence"]
        },
        "input_language": {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "bcp47": {"type": "string"},
                "confidence": {"type": "number"}
            },
            "required": ["bcp47", "confidence"]
        }
    },
    "required": ["intent", "context", "audience", "suggested_output", "tone", "style", "input_language"]
}

GENERATION_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "outputs": {
            "type": "array",
            "minItems": 3,
            "maxItems": 3,
            "items": {
                "type": "object",
                "additionalProperties": False,
                "properties": {
                    "id": {"type": "integer", "enum": [1, 2, 3]},
                    "title": {"type": "string"},
                    "text": {"type": "string"}
                },
                "required": ["id", "title", "text"]
            }
        }
    },
    "required": ["outputs"]
}


async def transcribe_audio(file: BinaryIO, filename: str) -> tuple[str, str]:
    """Transcribe audio file using OpenAI."""
    transcript = client.audio.transcriptions.create(
        model=settings.transcription_model,
        file=(filename, file),
        response_format="verbose_json"
    )
    
    raw_text = transcript.text
    language = getattr(transcript, 'language', 'en')
    
    return raw_text, language


async def autocorrect_text(raw_text: str) -> str:
    """Autocorrect text using OpenAI."""
    response = client.chat.completions.create(
        model=settings.classification_model,
        temperature=0,
        messages=[
            {
                "role": "system",
                "content": "Fix spelling and grammar only. Do not rewrite, summarize, or change meaning. Return plain text only."
            },
            {
                "role": "user",
                "content": raw_text
            }
        ]
    )
    
    return response.choices[0].message.content.strip()


def validate_and_clamp_classification(data: dict) -> dict:
    """Validate classification values and clamp if out of allowed set."""
    
    def clamp_field(value: str, allowed: list, field_name: str, confidence: float) -> tuple[str, float]:
        if value in allowed:
            return value, confidence
        # If not in allowed set, default to first option with reduced confidence
        return allowed[0], min(confidence * 0.5, 0.5)
    
    # Clamp intent
    intent_val, intent_conf = clamp_field(
        data["intent"]["value"], ALLOWED_INTENTS, "intent", data["intent"]["confidence"]
    )
    data["intent"]["value"] = intent_val
    data["intent"]["confidence"] = intent_conf
    
    # Clamp context
    context_val, context_conf = clamp_field(
        data["context"]["value"], ALLOWED_CONTEXTS, "context", data["context"]["confidence"]
    )
    data["context"]["value"] = context_val
    data["context"]["confidence"] = context_conf
    
    # Clamp audience
    audience_val, audience_conf = clamp_field(
        data["audience"]["value"], ALLOWED_AUDIENCES, "audience", data["audience"]["confidence"]
    )
    data["audience"]["value"] = audience_val
    data["audience"]["confidence"] = audience_conf
    
    # Clamp suggested_output based on context
    context = data["context"]["value"]
    allowed_outputs = OUTPUT_TYPES_BY_CONTEXT.get(context, OUTPUT_TYPES_BY_CONTEXT["casual"])
    output_val, output_conf = clamp_field(
        data["suggested_output"]["value"], allowed_outputs, "suggested_output", data["suggested_output"]["confidence"]
    )
    data["suggested_output"]["value"] = output_val
    data["suggested_output"]["confidence"] = output_conf
    
    # Clamp tone
    tone_val, tone_conf = clamp_field(
        data["tone"]["preset"], ALLOWED_TONE_PRESETS, "tone", data["tone"]["confidence"]
    )
    data["tone"]["preset"] = tone_val
    data["tone"]["confidence"] = tone_conf
    
    # Clamp style
    length_val, length_conf = clamp_field(
        data["style"]["length"], ALLOWED_LENGTHS, "length", data["style"]["confidence"]
    )
    emoji_val, emoji_conf = clamp_field(
        data["style"]["emoji"], ALLOWED_EMOJI, "emoji", data["style"]["confidence"]
    )
    data["style"]["length"] = length_val
    data["style"]["emoji"] = emoji_val
    data["style"]["confidence"] = min(length_conf, emoji_conf)
    
    return data


async def classify_text(canonical_text: str) -> ClassificationResponse:
    """Classify text intent, context, audience, etc."""
    
    classification_prompt = f"""Analyze this text and classify it.

Allowed values:
- intent: inform, request, persuade, reflect, decide, instruct, express_emotion, rizz, plan, evaluate
- context: official, casual, rizz, academic, productivity
- audience: boss, client, teammate, hr, friend, partner_crush, public, self
- output_type depends on context:
  * official: email, chat, meeting_notes, tasks, evaluation_feedback
  * casual: chat_reply, explanation, update
  * rizz: opener, reply, compliment, conversation_extender
  * academic: study_notes, summary, flashcards, email_to_professor
  * productivity: task_list, action_items, decision_log, summary
- tone_preset: formal, neutral, friendly, playful, witty, assertive, empathetic
- length: short, medium, long
- emoji: off, light, on
- input_language: BCP-47 code (e.g., en, es, hi, hi-Latn)

Provide confidence scores (0-1) for each classification.

Text:
{canonical_text}"""

    response = client.chat.completions.create(
        model=settings.classification_model,
        temperature=0,
        response_format={
            "type": "json_schema",
            "json_schema": {
                "name": "classification",
                "strict": True,
                "schema": CLASSIFICATION_SCHEMA
            }
        },
        messages=[
            {"role": "system", "content": "You are a text classification assistant. Classify the given text accurately."},
            {"role": "user", "content": classification_prompt}
        ]
    )
    
    result = json.loads(response.choices[0].message.content)
    validated = validate_and_clamp_classification(result)
    
    return ClassificationResponse(**validated)


def get_generation_cache_key(canonical_text: str, selections: GenerationSelections) -> str:
    """Generate cache key for generation results."""
    selection_str = json.dumps(selections.model_dump(), sort_keys=True)
    combined = f"{canonical_text}|{selection_str}"
    return hashlib.sha256(combined.encode()).hexdigest()


async def generate_outputs(canonical_text: str, selections: GenerationSelections) -> GenerationResponse:
    """Generate 3 output variants."""
    
    # Check cache
    cache_key = get_generation_cache_key(canonical_text, selections)
    if cache_key in generation_cache:
        return generation_cache[cache_key]
    
    generation_prompt = f"""You are an expert communication assistant.

Rules:
- Preserve meaning.
- Make output appropriate for the given context and audience.
- Respect tone_preset, length, emoji settings.
- If translating (output_language != input_language), preserve tone.
- Generate EXACTLY 3 distinct variants with unique titles.
- Each variant should be visibly different while preserving the core meaning.

Input:
{canonical_text}

Selections:
intent={selections.intent}
context={selections.context}
audience={selections.audience}
output_type={selections.output_type}
tone_preset={selections.tone_preset}
length={selections.length}
emoji={selections.emoji}
input_language={selections.input_language}
output_language={selections.output_language}"""

    response = client.chat.completions.create(
        model=settings.generation_model,
        temperature=0.5,
        response_format={
            "type": "json_schema",
            "json_schema": {
                "name": "generation",
                "strict": True,
                "schema": GENERATION_SCHEMA
            }
        },
        messages=[
            {"role": "system", "content": "You are an expert communication assistant. Generate exactly 3 distinct output variants."},
            {"role": "user", "content": generation_prompt}
        ]
    )
    
    result = json.loads(response.choices[0].message.content)
    generation_response = GenerationResponse(**result)
    
    # Cache the result
    generation_cache[cache_key] = generation_response
    
    return generation_response

