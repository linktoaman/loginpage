"""Serve the built React preview without handling sign-in requests."""

from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict

ARTIFACT_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"
CONTENT_SECURITY_POLICY = (
    "default-src 'none'; script-src 'self'; style-src 'self'; "
    "img-src 'self'; form-action 'none'; base-uri 'none'"
)


class PreviewSettings(BaseSettings):
    """Configure the private preview through environment variables."""

    model_config = SettingsConfigDict(env_prefix="PREVIEW_")

    docs_enabled: bool = False


class HealthStatus(BaseModel):
    """Report preview availability independently of the frontend build."""

    status: Literal["ok"] = "ok"


def _artifact_file(directory: Path, relative_path: str) -> Path:
    try:
        path = (directory / relative_path).resolve()
    except (OSError, RuntimeError, ValueError) as error:
        raise HTTPException(status_code=404, detail="Not found") from error
    if not path.is_relative_to(directory) or not path.is_file():
        raise HTTPException(status_code=404, detail="Not found")
    return path


def create_app(artifact_dir: Path = ARTIFACT_DIR) -> FastAPI:
    """Create the preview host for a frontend build directory."""
    docs_enabled = PreviewSettings().docs_enabled
    preview = FastAPI(
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
        openapi_url="/openapi.json" if docs_enabled else None,
    )
    artifact_dir = artifact_dir.resolve()
    assets_dir = artifact_dir / "assets"

    @preview.get("/api/health", response_model=HealthStatus)
    async def health() -> HealthStatus:
        return HealthStatus()

    @preview.get("/", response_class=FileResponse)
    def index() -> FileResponse:
        return FileResponse(
            _artifact_file(artifact_dir, "index.html"),
            media_type="text/html",
            headers={"Content-Security-Policy": CONTENT_SECURITY_POLICY},
        )

    @preview.get("/assets/{asset_path:path}", response_class=FileResponse)
    def asset(asset_path: str) -> FileResponse:
        return FileResponse(_artifact_file(assets_dir, asset_path))

    return preview


app = create_app()
