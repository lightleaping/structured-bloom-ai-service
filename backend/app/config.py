import os
from datetime import datetime, timezone

FRONTEND_BASELINE_SHA = "aff0d70fecfe2969421d8895c30985ef497fae98"
BACKEND_BASELINE_SHA = "f86f4fcb389ade069d6098bde0657c7b1cd2175b"
SCHEMA_VERSION = "2.0"

RELEASE = os.getenv("RELEASE_TAG", "wellbeing-mvp-local")
RELEASE_COMMIT_SHA = os.getenv("RELEASE_COMMIT_SHA", "working-tree")
BUILD_TIME_UTC = os.getenv("BUILD_TIME_UTC", datetime.now(timezone.utc).isoformat())
ALLOWED_ORIGINS = tuple(
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "https://s23.aiweb2026.site,http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
)


def version_payload() -> dict[str, str]:
    return {
        "service": "structured-bloom-api",
        "release": RELEASE,
        "release_commit": RELEASE_COMMIT_SHA,
        "schema_version": SCHEMA_VERSION,
        "frontend_baseline_sha": FRONTEND_BASELINE_SHA,
        "backend_baseline_sha": BACKEND_BASELINE_SHA,
        "built_at": BUILD_TIME_UTC,
    }
