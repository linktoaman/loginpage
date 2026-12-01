"""Exercise the preview host without a running server or frontend build."""

from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from api.main import create_app


@pytest.fixture
def anyio_backend() -> str:
    """Run the async HTTP checks on asyncio."""
    return "asyncio"


@pytest.mark.anyio
async def test_health_does_not_require_a_build(tmp_path: Path) -> None:
    """FEAT-001 TASK-001 AC-001: Health works without a build."""
    transport = ASGITransport(app=create_app(tmp_path / "missing-dist"))
    async with AsyncClient(
        transport=transport, base_url="http://test"
    ) as client:
        health = await client.get("/api/health")
        page = await client.get("/")

    if health.status_code != 200 or health.json() != {"status": "ok"}:
        pytest.fail(f"Unexpected health response: {health}")
    if page.status_code != 404:
        pytest.fail(f"Missing build returned {page.status_code}, expected 404")


@pytest.mark.anyio
async def test_serves_built_files_with_submission_blocked(
    tmp_path: Path,
) -> None:
    """FEAT-001 TASK-001 AC-002: Serve files with CSP and no login API."""
    assets_dir = tmp_path / "assets"
    assets_dir.mkdir()
    html = (
        '<script type="module" src="/assets/entry.js"></script>'
        '<link rel="stylesheet" href="/assets/entry.css">'
    )
    script = 'document.title = "Sign in";'
    (tmp_path / "index.html").write_text(html, encoding="utf-8")
    (assets_dir / "entry.js").write_text(script, encoding="utf-8")
    (assets_dir / "entry.css").write_text("main {}", encoding="utf-8")
    transport = ASGITransport(app=create_app(tmp_path))
    async with AsyncClient(
        transport=transport, base_url="http://test"
    ) as client:
        page = await client.get("/")
        asset = await client.get("/assets/entry.js")
        style = await client.get("/assets/entry.css")
        missing_asset = await client.get("/assets/missing.js")
        missing_page = await client.get("/post-login")
        missing_api = await client.post("/api/login")
        page_post = await client.post("/")

    if page.status_code != 200 or page.text != html:
        pytest.fail(f"Unexpected HTML response: {page}")
    if not page.headers["content-type"].startswith("text/html"):
        pytest.fail(f"Unexpected HTML content type: {page.headers}")
    policy = set(page.headers["content-security-policy"].split("; "))
    required_directives = {
        "form-action 'none'",
        "base-uri 'none'",
        "script-src 'self'",
    }
    if missing_directives := required_directives - policy:
        pytest.fail(f"Missing CSP directives: {missing_directives}")

    if asset.status_code != 200 or asset.text != script:
        pytest.fail(f"Unexpected JavaScript response: {asset}")
    if asset.headers["content-type"].split(";")[0] not in {
        "application/javascript",
        "text/javascript",
    }:
        pytest.fail(f"Unexpected JavaScript content type: {asset.headers}")
    if style.status_code != 200:
        pytest.fail(f"Unexpected stylesheet response: {style}")
    if not style.headers["content-type"].startswith("text/css"):
        pytest.fail(f"Unexpected stylesheet content type: {style.headers}")

    for response in (missing_asset, missing_page, missing_api):
        if response.status_code != 404:
            pytest.fail(f"Expected 404 from {response.url}, got {response}")
    if page_post.status_code != 405:
        pytest.fail(f"Expected 405 from POST /, got {page_post}")
