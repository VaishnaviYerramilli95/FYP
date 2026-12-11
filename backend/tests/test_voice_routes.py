import base64
import os
import struct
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


def _make_valid_wav_bytes(
    sample_rate: int = 16000,
    num_channels: int = 1,
    bits_per_sample: int = 16,
    num_samples: int = 64,
) -> bytes:
    """Build a complete, spec-compliant 16-bit PCM WAV fixture."""
    block_align = num_channels * (bits_per_sample // 8)
    byte_rate = sample_rate * block_align
    pcm_data = b"\x01\x00" * (num_samples * num_channels)
    data_chunk_size = len(pcm_data)
    riff_chunk_size = 36 + data_chunk_size

    riff_header = struct.pack("<4sI4s", b"RIFF", riff_chunk_size, b"WAVE")
    fmt_chunk = struct.pack(
        "<4sIHHIIHH",
        b"fmt ",
        16,
        1,  # PCM
        num_channels,
        sample_rate,
        byte_rate,
        block_align,
        bits_per_sample,
    )
    data_chunk = struct.pack("<4sI", b"data", data_chunk_size) + pcm_data
    return riff_header + fmt_chunk + data_chunk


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
    valid_wav = _make_valid_wav_bytes()
    assert len(valid_wav) == 44 + 128
    assert struct.unpack_from("<I", valid_wav, 4)[0] == len(valid_wav) - 8
    wav_b64 = base64.b64encode(valid_wav).decode("ascii")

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

        # 5. Invalid base64 & malformed WAV containers return 400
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
        assert (
            client.post(
                "/voice/asr",
                json={"audio_base64": bad_wav_header, "language": "te", "audio_format": "wav"},
            ).status_code
            == 400
        )

        # Mismatched RIFF chunk size
        mismatched_riff = bytearray(valid_wav)
        struct.pack_into("<I", mismatched_riff, 4, 9999)
        assert (
            client.post(
                "/voice/asr",
                json={
                    "audio_base64": base64.b64encode(bytes(mismatched_riff)).decode("ascii"),
                    "language": "te",
                    "audio_format": "wav",
                },
            ).status_code
            == 400
        )

        # Empty data chunk (0 bytes)
        empty_data_wav = _make_valid_wav_bytes(num_samples=0)
        assert (
            client.post(
                "/voice/asr",
                json={
                    "audio_base64": base64.b64encode(empty_data_wav).decode("ascii"),
                    "language": "te",
                    "audio_format": "wav",
                },
            ).status_code
            == 400
        )

        # Inconsistent byte_rate in fmt chunk
        bad_fmt_wav = bytearray(valid_wav)
        struct.pack_into("<I", bad_fmt_wav, 28, 12345)  # corrupt byte_rate
        assert (
            client.post(
                "/voice/asr",
                json={
                    "audio_base64": base64.b64encode(bytes(bad_fmt_wav)).decode("ascii"),
                    "language": "te",
                    "audio_format": "wav",
                },
            ).status_code
            == 400
        )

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
