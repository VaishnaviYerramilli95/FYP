import base64
import os
from unittest.mock import MagicMock, patch

import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from backend.app.routes.voice_routes import (
    VoiceAsrRequest,
    transcribe_speech,
    voice_service_status,
)


def _clear_bhashini_env():
    for key in (
        "BHASHINI_USER_ID",
        "BHASHINI_API_KEY",
        "BHASHINI_ULCA_API_KEY",
        "BHASHINI_INFERENCE_API_KEY",
        "BHASHINI_PIPELINE_ID",
    ):
        os.environ.pop(key, None)


def test_voice_status_unconfigured():
    _clear_bhashini_env()
    res = voice_service_status()
    assert res["configured"] is False
    assert res["provider"] == "bhashini"
    assert res["supported_languages"] == ["te", "en"]


def test_voice_status_configured():
    _clear_bhashini_env()
    os.environ["BHASHINI_USER_ID"] = "demo-user"
    os.environ["BHASHINI_ULCA_API_KEY"] = "demo-ulca-key"
    os.environ["BHASHINI_PIPELINE_ID"] = "demo-pipeline"
    try:
        res = voice_service_status()
        assert res["configured"] is True
    finally:
        _clear_bhashini_env()


def test_asr_returns_503_when_credentials_missing():
    _clear_bhashini_env()
    sample_b64 = base64.b64encode(b"RIFF0000WAVEfmt_dummy_audio").decode("ascii")
    req = VoiceAsrRequest(audio_base64=sample_b64, language="te", audio_format="wav")
    try:
        transcribe_speech(req)
        raise AssertionError("Expected HTTPException 503")
    except HTTPException as exc:
        assert exc.status_code == 503
        assert "BHASHINI" in exc.detail


def test_asr_rejects_short_or_invalid_audio_payload():
    try:
        VoiceAsrRequest(audio_base64="short", language="te")
        raise AssertionError("Expected ValidationError for short audio_base64")
    except ValidationError:
        pass

    os.environ["BHASHINI_USER_ID"] = "demo-user"
    os.environ["BHASHINI_ULCA_API_KEY"] = "demo-ulca-key"
    os.environ["BHASHINI_PIPELINE_ID"] = "demo-pipeline"
    try:
        bad_req = VoiceAsrRequest(
            audio_base64="!!!not_valid_base64_string!!!",
            language="te",
            audio_format="wav",
        )
        try:
            transcribe_speech(bad_req)
            raise AssertionError("Expected HTTPException 400 for invalid base64")
        except HTTPException as exc:
            assert exc.status_code == 400
    finally:
        _clear_bhashini_env()


def test_asr_handles_provider_timeout_and_upstream_errors():
    os.environ["BHASHINI_USER_ID"] = "demo-user"
    os.environ["BHASHINI_ULCA_API_KEY"] = "demo-ulca-key"
    os.environ["BHASHINI_PIPELINE_ID"] = "demo-pipeline"
    sample_b64 = base64.b64encode(b"RIFF0000WAVEfmt_dummy_audio_bytes").decode("ascii")
    req = VoiceAsrRequest(audio_base64=sample_b64, language="te", audio_format="wav")

    try:
        mock_client = MagicMock()
        mock_client.__enter__.return_value = mock_client
        mock_client.post.side_effect = httpx.TimeoutException("timed out")
        with patch("backend.app.routes.voice_routes.httpx.Client", return_value=mock_client):
            try:
                transcribe_speech(req)
                raise AssertionError("Expected HTTPException 504 on timeout")
            except HTTPException as exc:
                assert exc.status_code == 504

        bad_cfg_resp = MagicMock(status_code=500)
        mock_client.post.side_effect = None
        mock_client.post.return_value = bad_cfg_resp
        with patch("backend.app.routes.voice_routes.httpx.Client", return_value=mock_client):
            try:
                transcribe_speech(req)
                raise AssertionError("Expected HTTPException 502 on upstream failure")
            except HTTPException as exc:
                assert exc.status_code == 502
    finally:
        _clear_bhashini_env()


def test_asr_succeeds_with_mocked_bhashini_pipeline():
    os.environ["BHASHINI_USER_ID"] = "demo-user"
    os.environ["BHASHINI_ULCA_API_KEY"] = "demo-ulca-key"
    os.environ["BHASHINI_PIPELINE_ID"] = "demo-pipeline"
    sample_b64 = base64.b64encode(b"RIFF0000WAVEfmt_dummy_audio_bytes").decode("ascii")
    req = VoiceAsrRequest(audio_base64=sample_b64, language="te", audio_format="wav")

    cfg_resp = MagicMock(status_code=200)
    cfg_resp.json.return_value = {
        "pipelineInferenceAPIEndPoint": {
            "callbackUrl": "https://dhruva-api.bhashini.gov.in/services/inference/pipeline",
            "inferenceApiKey": {"name": "Authorization", "value": "mock-inf-key"},
        },
        "pipelineResponseConfig": [{"config": [{"serviceId": "ai4bharat/conformer-te"}]}],
    }
    compute_resp = MagicMock(status_code=200)
    compute_resp.json.return_value = {
        "pipelineResponse": [{"output": [{"source": "నా బ్యాలెన్స్ ఎంత"}]}]
    }

    mock_client = MagicMock()
    mock_client.__enter__.return_value = mock_client
    mock_client.post.side_effect = [cfg_resp, compute_resp]

    try:
        with patch("backend.app.routes.voice_routes.httpx.Client", return_value=mock_client):
            result = transcribe_speech(req)
            assert result["transcript"] == "నా బ్యాలెన్స్ ఎంత"
            assert result["language"] == "te"
            assert result["provider"] == "bhashini"
    finally:
        _clear_bhashini_env()


if __name__ == "__main__":
    test_voice_status_unconfigured()
    test_voice_status_configured()
    test_asr_returns_503_when_credentials_missing()
    test_asr_rejects_short_or_invalid_audio_payload()
    test_asr_handles_provider_timeout_and_upstream_errors()
    test_asr_succeeds_with_mocked_bhashini_pipeline()
    print("ALL_BACKEND_VOICE_TESTS_PASSED")
