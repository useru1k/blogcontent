import os
import random
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, HttpUrl

from feeds_manager import (
    load_sources,
    save_sources,
    test_feed,
    discover_feed_url,
    slugify
)
from feed_fetcher import get_aggregated_feed

app = FastAPI(
    title="BlogCollect - Security Feed Aggregator",
    description="Centralized Cybersecurity & CVE Feed Aggregator Dashboard",
    version="1.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PALETTE = [
    "#ef4444", "#f97316", "#f59e0b", "#10b981", "#06b6d4",
    "#0ea5e9", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899"
]

class SourceCreateRequest(BaseModel):
    name: str
    url: str
    category: Optional[str] = "General"
    application_name: Optional[str] = None
    color: Optional[str] = None

class SourceUpdateRequest(BaseModel):
    enabled: Optional[bool] = None
    name: Optional[str] = None
    category: Optional[str] = None

class TestFeedRequest(BaseModel):
    url: str

@app.get("/api/sources")
def get_sources():
    """List all configured news & CVE sources."""
    return load_sources()

@app.post("/api/sources/test")
async def test_source_endpoint(req: TestFeedRequest):
    """Test a website or RSS feed URL before adding it."""
    result = await test_feed(req.url)
    return result

@app.post("/api/sources")
async def add_source(req: SourceCreateRequest):
    """Add a new source. Automatically discovers RSS/Atom feed if a site URL is passed."""
    # Discover feed if not direct
    feed_url = await discover_feed_url(req.url)
    if not feed_url:
        # Test directly
        test_res = await test_feed(req.url)
        if not test_res.get("valid"):
            raise HTTPException(
                status_code=400,
                detail=f"Could not find a valid RSS/Atom feed for this URL: {test_res.get('error')}"
            )
        feed_url = req.url

    sources = load_sources()
    base_id = slugify(req.name)
    source_id = base_id
    counter = 1
    while any(s["id"] == source_id for s in sources):
        source_id = f"{base_id}-{counter}"
        counter += 1

    color = req.color or random.choice(PALETTE)

    new_source = {
        "id": source_id,
        "name": req.name,
        "url": feed_url,
        "site_url": req.url,
        "category": req.category or "General",
        "application_name": req.application_name.strip() if req.application_name else None,
        "enabled": True,
        "color": color
    }
    sources.append(new_source)
    save_sources(sources)
    return new_source

@app.patch("/api/sources/{source_id}")
def update_source(source_id: str, req: SourceUpdateRequest):
    """Toggle source enabled status or update details."""
    sources = load_sources()
    found = False
    for s in sources:
        if s["id"] == source_id:
            if req.enabled is not None:
                s["enabled"] = req.enabled
            if req.name is not None:
                s["name"] = req.name
            if req.category is not None:
                s["category"] = req.category
            found = True
            break
    if not found:
        raise HTTPException(status_code=404, detail="Source not found")
    save_sources(sources)
    return {"success": True, "source_id": source_id}

@app.delete("/api/sources/{source_id}")
def delete_source(source_id: str):
    """Delete a custom source."""
    sources = load_sources()
    filtered = [s for s in sources if s["id"] != source_id]
    if len(filtered) == len(sources):
        raise HTTPException(status_code=404, detail="Source not found")
    save_sources(filtered)
    return {"success": True, "deleted_id": source_id}

@app.get("/api/feed")
async def get_feed(
    hours: int = Query(24, description="Hours cutoff: 6, 12, 24, 72, 168, or 0 for all"),
    sources: Optional[str] = Query(None, description="Comma-separated source IDs"),
    query: Optional[str] = Query(None, description="Search query string"),
    cve_only: bool = Query(False, description="Filter only articles mentioning a CVE"),
    refresh: bool = Query(False, description="Force refresh cache"),
    start_date: Optional[str] = Query(None, description="Custom start date (ISO format, e.g. 2026-11-25)"),
    end_date: Optional[str] = Query(None, description="Custom end date (ISO format, e.g. 2026-11-28)")
):
    """Fetch live aggregated feed articles from enabled sources filtered by time range."""
    all_sources = load_sources()
    selected_source_ids = [s.strip() for s in sources.split(",") if s.strip()] if sources else None
    
    data = await get_aggregated_feed(
        sources=all_sources,
        hours=hours,
        source_ids=selected_source_ids,
        query=query,
        cve_only=cve_only,
        force_refresh=refresh,
        start_date=start_date,
        end_date=end_date
    )
    return data

# Mount static files if frontend is built
FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.exists(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        # Don't intercept API routes
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="API route not found")
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
