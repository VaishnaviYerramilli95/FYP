import os
from typing import Literal, Optional

import httpx
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

router = APIRouter(prefix="/voice", tags=["Voice Assistant"])

BHASHINI_PIPELINE_CONFIG_URL = os.getenv(
    "BHASHINI_PIPELINE_CONFIG_URL",
    "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline",
)
BHASHINI_DEFAULT_INFERENCE_URL = os.getenv(
    "BHASHINI_INFERENCE_URL",
    "https://dhruva-api.bhashini.gov.in/services/inference/pipeline",
)


class VoiceAsrRequest(BaseModel):
    audio_base64: str = Field(..., min_length=16)
    language: Literal["te", "en"] = "te"
    audio_format: Literal["wav", "webm", "m4a", "mp3", "ogg"] = "wav"
    sampling_rate: int = Field(default=16000, ge=8000, le=48000)


class VoiceAsrResponse(BaseModel):
    transcript: str
    language: Literal["te", "en"]
    provider: str


def _get_bhashini_credentials() -> Optional[dict]:
    user_id = os.getenv("BHASHINI_USER_ID", "").strip()
    api_key = os.getenv("BHASHINI_API_KEY", "").strip()
    pipeline_id = os.getenv("BHASHINI_PIPELINE_ID", "").strip()
    inference_key = os.getenv("BHASHINI_INFERENCE_API_KEY", "").strip()

    if not (user_id and api_key and pipeline_id):
        return None

    return {
        "user_id": user_id,
        "api_key": api_key,
        "pipeline_id": pipeline_id,
        "inference_key": inference_key,
    }


@router.get("/status")
def voice_service_status():
    creds = _get_bhashini_credentials()
    return {
        "configured": creds is not None,
        "provider": "bhashini",
        "supported_languages": ["te", "en"],
    }


@router.post("/asr", response_model=VoiceAsrResponse)
def transcribe_speech(payload: VoiceAsrRequest):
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
        with httpx.Client(timeout=15.0) as client:
            cfg_resp = client.post(
                BHASHINI_PIPELINE_CONFIG_URL,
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
            callback_url = inference_ep.get("callbackUrl") or BHASHINI_DEFAULT_INFERENCE_URL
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
                    "audio": [{"audioContent": payload.audio_base64}],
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
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to reach BHASHINI ASR service: {type(exc).__name__}",
        ) from exc
