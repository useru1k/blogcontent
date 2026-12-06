import asyncio
import datetime
import re
import time
import urllib.request
from typing import List, Dict, Any, Optional
import feedparser
import httpx
from bs4 import BeautifulSoup
from dateutil import parser as date_parser

CVE_PATTERN = re.compile(r"\bCVE-\d{4}-\d{4,7}\b", re.IGNORECASE)

# In-memory cache: { source_id: { "timestamp": float, "articles": list } }
_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 120  # 2 minutes cache for speed

def extract_cves(text: str) -> List[str]:
    """Extract and normalize all CVE IDs from text."""
    if not text:
        return []
    matches = CVE_PATTERN.findall(text)
    return sorted(list({m.upper() for m in matches}))

def clean_html(html_content: str) -> str:
    """Strip HTML tags and excess whitespace to create a clean summary."""
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, "html.parser")
    for s in soup(["script", "style", "noscript", "iframe"]):
        s.decompose()
    text = soup.get_text(separator=" ")
    text = re.sub(r"\s+", " ", text).strip()
    return text

def extract_image(entry: Any, raw_content: str) -> Optional[str]:
    """Attempt to find thumbnail or featured image."""
    if hasattr(entry, "media_content") and entry.media_content:
        for m in entry.media_content:
            if m.get("url") and "image" in m.get("type", "image"):
                return m["url"]
    
    if hasattr(entry, "media_thumbnail") and entry.media_thumbnail:
        for m in entry.media_thumbnail:
            if m.get("url"):
                return m["url"]

    if hasattr(entry, "enclosures") and entry.enclosures:
        for enc in entry.enclosures:
            if enc.get("type", "").startswith("image/") and enc.get("href"):
                return enc["href"]

    if raw_content:
        soup = BeautifulSoup(raw_content, "html.parser")
        img = soup.find("img")
        if img and img.get("src") and not img["src"].endswith(".gif"):
            src = img["src"]
            if src.startswith("http://") or src.startswith("https://"):
                return src

    return None

def parse_entry_datetime(entry: Any) -> datetime.datetime:
    """Extract standardized UTC datetime from entry."""
    now = datetime.datetime.now(datetime.timezone.utc)
    
    for attr in ["published_parsed", "updated_parsed", "created_parsed"]:
        val = getattr(entry, attr, None)
        if val:
            try:
                dt = datetime.datetime(*val[:6], tzinfo=datetime.timezone.utc)
                return dt
            except Exception:
                pass

    for attr in ["published", "updated", "pubDate", "created"]:
        val = getattr(entry, attr, None)
        if val and isinstance(val, str):
            try:
                dt = date_parser.parse(val)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=datetime.timezone.utc)
                else:
                    dt = dt.astimezone(datetime.timezone.utc)
                return dt
            except Exception:
                pass

    return now

def fetch_feed_sync(url: str) -> Optional[bytes]:
    """Robust fallback sync fetcher using urllib with curl user-agent."""
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "curl/8.5.0",
                "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
            }
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            if resp.status == 200:
                return resp.read()
    except Exception as e:
        print(f"Sync fetch error for {url}: {e}")
    return None

async def fetch_source_feed(client: httpx.AsyncClient, source: Dict[str, Any], force_refresh: bool = False) -> List[Dict[str, Any]]:
    source_id = source["id"]
    now_ts = time.time()
    
    if not force_refresh and source_id in _CACHE:
        cache_entry = _CACHE[source_id]
        if now_ts - cache_entry["timestamp"] < CACHE_TTL_SECONDS:
            return cache_entry["articles"]

    articles: List[Dict[str, Any]] = []
    content: Optional[bytes] = None

    # First try with httpx
    try:
        headers = {
            "User-Agent": "curl/8.5.0",
            "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
        }
        resp = await client.get(source["url"], headers=headers)
        if resp.status_code == 200:
            content = resp.content
    except Exception:
        content = None

    # Fallback to urllib in thread if httpx disconnected
    if not content:
        content = await asyncio.to_thread(fetch_feed_sync, source["url"])

    if not content:
        print(f"Warning: Could not fetch content for {source['name']}")
        return _CACHE.get(source_id, {}).get("articles", [])

    try:
        parsed = feedparser.parse(content)
        
        for entry in parsed.entries:
            title = entry.get("title", "Untitled").strip()
            link = entry.get("link", "").strip()
            if not link:
                continue

            dt = parse_entry_datetime(entry)
            
            raw_summary = ""
            if hasattr(entry, "content") and entry.content:
                raw_summary = " ".join(item.get("value", "") for item in entry.content)
            elif hasattr(entry, "summary"):
                raw_summary = entry.summary
            elif hasattr(entry, "description"):
                raw_summary = entry.description

            summary = clean_html(raw_summary)
            if len(summary) > 280:
                summary = summary[:277] + "..."

            image_url = extract_image(entry, raw_summary)
            
            full_text = f"{title} {summary} {raw_summary}"
            cves = extract_cves(full_text)

            author = entry.get("author", "")
            tags = [t.term for t in entry.get("tags", []) if hasattr(t, "term") and t.term]

            article = {
                "id": f"{source_id}-{abs(hash(link))}",
                "title": title,
                "url": link,
                "source_id": source_id,
                "source_name": source["name"],
                "application_name": source.get("application_name"),
                "source_color": source.get("color", "#6366f1"),
                "source_category": source.get("category", "General"),
                "published_at": dt.isoformat(),
                "published_timestamp": int(dt.timestamp()),
                "summary": summary,
                "author": author,
                "image_url": image_url,
                "cves": cves,
                "tags": tags[:5],
                # Keep the full feed text in the server cache so search can match
                # content beyond the short summary shown in the UI.
                "_search_text": clean_html(
                    f"{full_text} {author} {' '.join(tags)} {source['name']}"
                )
            }
            articles.append(article)

        _CACHE[source_id] = {
            "timestamp": now_ts,
            "articles": articles
        }
        return articles

    except Exception as e:
        print(f"Error parsing feed for {source['name']}: {e}")
        return _CACHE.get(source_id, {}).get("articles", [])

async def get_aggregated_feed(
    sources: List[Dict[str, Any]],
    hours: int = 24,
    source_ids: Optional[List[str]] = None,
    query: Optional[str] = None,
    cve_only: bool = False,
    force_refresh: bool = False,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
) -> Dict[str, Any]:
    """Fetch feeds in parallel and filter by time range and criteria.
    
    If start_date/end_date are provided (ISO format strings), they take priority
    over the hours parameter for filtering.
    """
    active_sources = [s for s in sources if s.get("enabled", True)]
    if source_ids:
        active_sources = [s for s in active_sources if s["id"] in source_ids]

    if not active_sources:
        return {
            "count": 0,
            "hours": hours,
            "articles": [],
            "sources_queried": 0
        }

    async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
        tasks = [fetch_source_feed(client, s, force_refresh) for s in active_sources]
        results = await asyncio.gather(*tasks, return_exceptions=True)

    all_articles: List[Dict[str, Any]] = []
    seen_urls = set()

    now_utc = datetime.datetime.now(datetime.timezone.utc)

    # Determine cutoff boundaries
    cutoff_start = None
    cutoff_end = None

    if start_date:
        try:
            cutoff_start = date_parser.parse(start_date)
            if cutoff_start.tzinfo is None:
                cutoff_start = cutoff_start.replace(tzinfo=datetime.timezone.utc)
            else:
                cutoff_start = cutoff_start.astimezone(datetime.timezone.utc)
        except Exception:
            cutoff_start = None

    if end_date:
        try:
            cutoff_end = date_parser.parse(end_date)
            if cutoff_end.tzinfo is None:
                # Set end of day for the end date
                cutoff_end = cutoff_end.replace(hour=23, minute=59, second=59, tzinfo=datetime.timezone.utc)
            else:
                cutoff_end = cutoff_end.astimezone(datetime.timezone.utc)
        except Exception:
            cutoff_end = None

    # Fall back to hours-based cutoff if no custom dates provided
    if not cutoff_start and not cutoff_end and hours > 0:
        cutoff_start = now_utc - datetime.timedelta(hours=hours)

    for res in results:
        if isinstance(res, list):
            for article in res:
                if article["url"] in seen_urls:
                    continue
                seen_urls.add(article["url"])

                # Apply date range filtering
                if cutoff_start or cutoff_end:
                    try:
                        art_dt = datetime.datetime.fromisoformat(article["published_at"])
                        if cutoff_start and art_dt < cutoff_start:
                            continue
                        if cutoff_end and art_dt > cutoff_end:
                            continue
                    except Exception:
                        pass

                if cve_only and not article["cves"]:
                    continue

                if query and query.strip():
                    q_lower = query.casefold().strip()
                    searchable_fields = (
                        article.get("_search_text", ""),
                        article.get("source_name", ""),
                        article.get("author", ""),
                        " ".join(article.get("tags", [])),
                    )
                    if not any(q_lower in field.casefold() for field in searchable_fields):
                        continue

                # Search metadata stays server-side and is not part of the API response.
                all_articles.append({key: value for key, value in article.items() if key != "_search_text"})

    all_articles.sort(key=lambda a: a["published_timestamp"], reverse=True)

    return {
        "count": len(all_articles),
        "hours": hours,
        "articles": all_articles,
        "sources_queried": len(active_sources)
    }
