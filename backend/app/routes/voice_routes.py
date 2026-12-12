import base64
import binascii
import os
import struct
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Any, Deque, Dict, Literal, Optional

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

load_dotenv()

router = APIRouter(prefix="/voice", tags=["Voice Assistant"])

DEFAULT_BHASHINI_PIPELINE_CONFIG_URL = (
    "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline"
)
DEFAULT_BHASHINI_INFERENCE_URL = (
    "https://dhruva-api.bhashini.gov.in/services/inference/pipeline"
)

MAX_AUDIO_BYTES = 5 * 1024 * 1024  # 5 MB decoded audio limit
MAX_BASE64_CHARS = int(MAX_AUDIO_BYTES * 4 / 3) + 1024
MIN_AUDIO_BYTES = 64
MIN_WAV_BYTES = 44

RATE_LIMIT_MAX_REQUESTS = int(os.getenv("VOICE_RATE_LIMIT_MAX_REQUESTS", "20"))
RATE_LIMIT_WINDOW_SECONDS = int(os.getenv("VOICE_RATE_LIMIT_WINDOW_SECONDS", "60"))

# NOTE: This rate limiter uses process-local in-memory state and is intended for
# a single-process academic deployment (multi-worker deployments would not share state).
_rate_limit_buckets: Dict[str, Deque[float]] = defaultdict(deque)
_rate_limit_lock = Lock()

from backend.app.database import get_db

_bearer_scheme = HTTPBearer(auto_error=False)


def require_voice_auth(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> dict:
    """Protect voice ASR with the project's existing JWT authentication."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required to use voice transcription.",
        )
    from backend.app.auth import get_current_user

    db_override = request.app.dependency_overrides.get(get_db)
    resolved_db = db_override() if db_override is not None else get_db()
    return get_current_user(credentials, resolved_db)


def _enforce_rate_limit(user_key: str) -> None:
    """Enforce per-user sliding-window request limit within the current process."""
    now = time.monotonic()
    with _rate_limit_lock:
        bucket = _rate_limit_buckets[user_key]
        cutoff = now - RATE_LIMIT_WINDOW_SECONDS
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= RATE_LIMIT_MAX_REQUESTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many voice transcription requests. Please wait a moment and retry.",
                headers={"Retry-After": str(RATE_LIMIT_WINDOW_SECONDS)},
            )
        bucket.append(now)


def reset_rate_limits_for_tests() -> None:
    with _rate_limit_lock:
        _rate_limit_buckets.clear()


class VoiceAsrRequest(BaseModel):
    audio_base64: str = Field(..., min_length=16, max_length=MAX_BASE64_CHARS)
    language: Literal["te", "en"] = "te"
    audio_format: Literal["wav", "webm", "m4a", "mp3", "ogg", "flac"] = "wav"
    sampling_rate: int = Field(default=16000, ge=8000, le=48000)


class VoiceAsrResponse(BaseModel):
    transcript: str
    language: Literal["te", "en"]
    provider: str


def _get_bhashini_credentials() -> Optional[dict]:
    user_id = os.getenv("BHASHINI_USER_ID", "").strip()
    ulca_api_key = (
        os.getenv("BHASHINI_ULCA_API_KEY", "").strip()
        or os.getenv("BHASHINI_API_KEY", "").strip()
    )
    pipeline_id = os.getenv("BHASHINI_PIPELINE_ID", "").strip()
    inference_key = os.getenv("BHASHINI_INFERENCE_API_KEY", "").strip()

    if not (user_id and ulca_api_key and pipeline_id):
        return None

    return {
        "user_id": user_id,
        "api_key": ulca_api_key,
        "pipeline_id": pipeline_id,
        "inference_key": inference_key,
        "pipeline_config_url": os.getenv(
            "BHASHINI_PIPELINE_CONFIG_URL",
            DEFAULT_BHASHINI_PIPELINE_CONFIG_URL,
        ).strip(),
        "inference_url": os.getenv(
            "BHASHINI_INFERENCE_URL",
            DEFAULT_BHASHINI_INFERENCE_URL,
        ).strip(),
    }


def _validate_wav_structure(raw_bytes: bytes) -> None:
    """Validate RIFF/WAVE header, chunk bounds, fmt parameters, and non-empty data chunk."""
    if len(raw_bytes) < MIN_WAV_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="WAV audio payload is shorter than the minimum 44-byte header.",
        )

    if raw_bytes[0:4] != b"RIFF" or raw_bytes[8:12] != b"WAVE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid WAV audio container header.",
        )

    riff_chunk_size = struct.unpack_from("<I", raw_bytes, 4)[0]
    if riff_chunk_size + 8 != len(raw_bytes):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Malformed WAV RIFF chunk size.",
        )

    offset = 12
    fmt_valid = False
    data_valid = False

    while offset + 8 <= len(raw_bytes):
        chunk_id = raw_bytes[offset : offset + 4]
        chunk_size = struct.unpack_from("<I", raw_bytes, offset + 4)[0]
        chunk_data_start = offset + 8
        chunk_data_end = chunk_data_start + chunk_size

        if chunk_data_end > len(raw_bytes):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Truncated WAV subchunk.",
            )

        if chunk_id == b"fmt ":
            if chunk_size < 16:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Malformed WAV fmt chunk.",
                )
            audio_fmt, num_channels, sample_rate, byte_rate, block_align, bits_per_sample = (
                struct.unpack_from("<HHIIHH", raw_bytes, chunk_data_start)
            )
            if audio_fmt not in (1, 3, 6, 7, 0xFFFE):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Unsupported WAV audio encoding format.",
                )
            if num_channels < 1 or num_channels > 2:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="WAV audio must be mono or stereo.",
                )
            if sample_rate < 8000 or sample_rate > 48000:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="WAV sample rate must be between 8000 and 48000 Hz.",
                )
            if audio_fmt == 1:
                if bits_per_sample not in (8, 16, 24, 32):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Unsupported PCM WAV bit depth.",
                    )
                expected_block_align = num_channels * (bits_per_sample // 8)
                expected_byte_rate = sample_rate * expected_block_align
                if block_align != expected_block_align or byte_rate != expected_byte_rate:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Inconsistent WAV PCM block align or byte rate.",
                    )
            fmt_valid = True

        elif chunk_id == b"data":
            if chunk_size == 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="WAV data chunk is empty.",
                )
            data_valid = True

        # RIFF chunks are word-aligned (padded to even length)
        offset = chunk_data_end + (chunk_size % 2)

    if not fmt_valid or not data_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="WAV payload must contain valid fmt and non-empty data chunks.",
        )


def _normalize_and_validate_audio(
    audio_base64: str, audio_format: str
) -> str:
    """Normalize optional data-URI prefix, validate base64, and enforce byte/format bounds."""
    cleaned = audio_base64.strip()
    if cleaned.lower().startswith("data:"):
        if ";base64," not in cleaned.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Data URI audio payload must be base64-encoded.",
            )
        cleaned = cleaned.split(",", 1)[1].strip()

    # Reject oversized payloads before decoding large buffers
    if len(cleaned) > MAX_BASE64_CHARS:
        raise HTTPException(
            status_code=413,
            detail="Audio recording exceeds maximum allowed size (5 MB).",
        )

    try:
        raw_bytes = base64.b64decode(cleaned, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid base64 audio payload.",
        ) from exc

    if len(raw_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Audio recording exceeds maximum allowed size (5 MB).",
        )

    if len(raw_bytes) < MIN_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Audio recording is empty or too short.",
        )

    if audio_format == "wav":
        _validate_wav_structure(raw_bytes)

    return cleaned


@router.get("/status")
def voice_service_status():
    creds = _get_bhashini_credentials()
    return {
        "configured": creds is not None,
        "requires_auth": True,
        "provider": "bhashini",
        "supported_languages": ["te", "en"],
        "supported_audio_formats": ["wav", "webm", "m4a", "mp3", "ogg", "flac"],
        "max_audio_bytes": MAX_AUDIO_BYTES,
    }


@router.post("/asr", response_model=VoiceAsrResponse)
def transcribe_speech(
    payload: VoiceAsrRequest,
    current_user: dict = Depends(require_voice_auth),
):
    user_key = str(
        current_user.get("_id")
        or current_user.get("id")
        or current_user.get("phone")
        or "authenticated"
    )
    _enforce_rate_limit(user_key)

    normalized_audio_b64 = _normalize_and_validate_audio(
        payload.audio_base64, payload.audio_format
    )

    creds = _get_bhashini_credentials()
    if creds is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="BHASHINI ASR credentials are not configured on the backend server.",
        )

    source_lang = payload.language
    config_body = {
        "pipelineTasks": [
            {
                "taskType": "asr",
                "config": {
                    "language": {
                        "sourceLanguage": source_lang,
                    }
                },
            }
        ],
        "pipelineRequestConfig": {
            "pipelineId": creds["pipeline_id"],
        },
    }

    try:
        with httpx.Client(timeout=20.0) as client:
            cfg_resp = client.post(
                creds["pipeline_config_url"],
                headers={
                    "userID": creds["user_id"],
                    "ulcaApiKey": creds["api_key"],
                    "Content-Type": "application/json",
                },
                json=config_body,
            )
            if cfg_resp.status_code >= 400:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="BHASHINI pipeline configuration request failed.",
                )

            cfg_json = cfg_resp.json()
            inference_ep = cfg_json.get("pipelineInferenceAPIEndPoint", {})
            callback_url = inference_ep.get("callbackUrl") or creds["inference_url"]
            auth_header_name = (
                inference_ep.get("inferenceApiKey", {}).get("name") or "Authorization"
            )
            auth_header_value = (
                creds["inference_key"]
                or inference_ep.get("inferenceApiKey", {}).get("value")
                or ""
            )

            pipeline_configs = cfg_json.get("pipelineResponseConfig", [])
            service_id = ""
            if pipeline_configs and isinstance(pipeline_configs, list):
                config_items = pipeline_configs[0].get("config", [])
                if config_items and isinstance(config_items, list):
                    service_id = config_items[0].get("serviceId", "")

            if not service_id or not auth_header_value:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="BHASHINI pipeline response did not provide an ASR serviceId or key.",
                )

            compute_body = {
                "pipelineTasks": [
                    {
                        "taskType": "asr",
                        "config": {
                            "language": {"sourceLanguage": source_lang},
                            "serviceId": service_id,
                            "audioFormat": payload.audio_format,
                            "samplingRate": payload.sampling_rate,
                        },
                    }
                ],
                "inputData": {
                    "audio": [{"audioContent": normalized_audio_b64}],
                },
            }

            compute_resp = client.post(
                callback_url,
                headers={
                    auth_header_name: auth_header_value,
                    "Content-Type": "application/json",
                },
                json=compute_body,
            )
            if compute_resp.status_code >= 400:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="BHASHINI ASR inference request failed.",
                )

            compute_json = compute_resp.json()
            outputs = compute_json.get("pipelineResponse", [])
            transcript = ""
            if outputs and isinstance(outputs, list):
                output_items = outputs[0].get("output", [])
                if output_items and isinstance(output_items, list):
                    transcript = str(output_items[0].get("source", "")).strip()

            return {
                "transcript": transcript,
                "language": source_lang,
                "provider": "bhashini",
            }
    except HTTPException:
        raise
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="BHASHINI ASR request timed out.",
        ) from exc
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach BHASHINI ASR service: {type(exc).__name__}",
        ) from exc
