from pathlib import Path

from api.main import create_app


def create_preview():
    return create_app(Path(__file__).resolve().parents[1] / ".tmp" / "dist")
