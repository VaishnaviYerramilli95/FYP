import base64
import os
from unittest.mock import MagicMock, patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app.routes.voice_routes import (
    MAX_AUDIO_BYTES,
    require_voice_auth,
    reset_rate_limits_for_tests,
    router as voice_router,
)

test_app = FastAPI()
test_app.include_router(voice_router)


def _clear_bhashini_env():
    for key in (
        "BHASHINI_USER_ID",
        "BHASHINI_API_KEY",
        "BHASHINI_ULCA_API_KEY",
        "BHASHINI_INFERENCE_API_KEY",
        "BHASHINI_PIPELINE_ID",
    ):
        os.environ.pop(key, None)


def _make_valid_wav_bytes(payload_size: int = 128) -> bytes:
    # Minimal valid RIFF/WAVE header (44 bytes) + PCM bytes
    return b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00" + (b"\x01\x00" * (payload_size // 2))


def _auth_override():
    return {"_id": "test_user_123", "phone": "9876543210"}


def run_all_http_tests():
    client = TestClient(test_app)

    # 1. GET /voice/status without leaking secrets
    _clear_bhashini_env()
    status_resp = client.get("/voice/status")
    assert status_resp.status_code == 200
    status_body = status_resp.json()
    assert status_body["configured"] is False
    assert status_body["requires_auth"] is True
    assert status_body["provider"] == "bhashini"
    assert status_body["supported_languages"] == ["te", "en"]
    assert status_body["max_audio_bytes"] == MAX_AUDIO_BYTES

    # 2. POST /voice/asr MUST reject unauthenticated requests (401)
    wav_b64 = base64.b64encode(_make_valid_wav_bytes()).decode("ascii")
    unauth_resp = client.post(
        "/voice/asr",
        json={"audio_base64": wav_b64, "language": "te", "audio_format": "wav"},
    )
    assert unauth_resp.status_code == 401

    # Enable authenticated dependency override for remaining HTTP tests
    test_app.dependency_overrides[require_voice_auth] = _auth_override
    reset_rate_limits_for_tests()

    try:
        # 3. Missing BHASHINI credentials returns 503
        missing_creds_resp = client.post(
            "/voice/asr",
            json={"audio_base64": wav_b64, "language": "te", "audio_format": "wav"},
        )
        assert missing_creds_resp.status_code == 503
        assert "BHASHINI" in missing_creds_resp.json()["detail"]

        # 4. Short / schema-invalid payload returns 422
        short_resp = client.post(
            "/voice/asr",
            json={"audio_base64": "short", "language": "te"},
        )
        assert short_resp.status_code == 422

        # 5. Invalid base64 or invalid WAV header returns 400
        bad_b64_resp = client.post(
            "/voice/asr",
            json={
                "audio_base64": "!!!invalid_base64_payload!!!",
                "language": "te",
                "audio_format": "wav",
            },
        )
        assert bad_b64_resp.status_code == 400

        bad_wav_header = base64.b64encode(b"NOT_A_WAV_HEADER_" * 10).decode("ascii")
        bad_wav_resp = client.post(
            "/voice/asr",
            json={"audio_base64": bad_wav_header, "language": "te", "audio_format": "wav"},
        )
        assert bad_wav_resp.status_code == 400

        # 6. Oversized audio payload (> 5 MB) returns 413
        too_big_b64 = base64.b64encode(b"A" * (MAX_AUDIO_BYTES + 100)).decode("ascii")
        big_resp = client.post(
            "/voice/asr",
            json={"audio_base64": too_big_b64, "language": "te", "audio_format": "m4a"},
        )
        assert big_resp.status_code == 413

        # 7. Data URI prefix is normalized cleanly before forwarding to BHASHINI (200)
        os.environ["BHASHINI_USER_ID"] = "demo-user"
        os.environ["BHASHINI_ULCA_API_KEY"] = "demo-ulca-key"
        os.environ["BHASHINI_PIPELINE_ID"] = "demo-pipeline"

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

        data_uri_payload = f"data:audio/wav;base64,{wav_b64}"
        with patch("backend.app.routes.voice_routes.httpx.Client", return_value=mock_client):
            ok_resp = client.post(
                "/voice/asr",
                json={
                    "audio_base64": data_uri_payload,
                    "language": "te",
                    "audio_format": "wav",
                    "sampling_rate": 16000,
                },
            )
            assert ok_resp.status_code == 200
            assert ok_resp.json()["transcript"] == "నా బ్యాలెన్స్ ఎంత"
            assert ok_resp.json()["provider"] == "bhashini"
            # Verify data URI prefix was stripped before sending audioContent to BHASHINI
            forwarded_json = mock_client.post.call_args_list[1].kwargs["json"]
            assert forwarded_json["inputData"]["audio"][0]["audioContent"] == wav_b64

        # 8. Provider timeout -> 504, upstream error -> 502
        mock_client.post.side_effect = httpx.TimeoutException("timed out")
        with patch("backend.app.routes.voice_routes.httpx.Client", return_value=mock_client):
            timeout_resp = client.post(
                "/voice/asr",
                json={"audio_base64": wav_b64, "language": "te", "audio_format": "wav"},
            )
            assert timeout_resp.status_code == 504

        mock_client.post.side_effect = None
        mock_client.post.return_value = MagicMock(status_code=500)
        with patch("backend.app.routes.voice_routes.httpx.Client", return_value=mock_client):
            err_resp = client.post(
                "/voice/asr",
                json={"audio_base64": wav_b64, "language": "te", "audio_format": "wav"},
            )
            assert err_resp.status_code == 502

        # 9. Rate limit enforcement -> 429 after 20 requests
        reset_rate_limits_for_tests()
        _clear_bhashini_env()
        for _ in range(20):
            r = client.post(
                "/voice/asr",
                json={"audio_base64": wav_b64, "language": "te", "audio_format": "wav"},
            )
            assert r.status_code == 503
        limited_resp = client.post(
            "/voice/asr",
            json={"audio_base64": wav_b64, "language": "te", "audio_format": "wav"},
        )
        assert limited_resp.status_code == 429
    finally:
        test_app.dependency_overrides.clear()
        _clear_bhashini_env()
        reset_rate_limits_for_tests()

    print("ALL_FASTAPI_HTTP_VOICE_TESTS_PASSED")


if __name__ == "__main__":
    run_all_http_tests()
