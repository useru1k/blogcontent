import json
import os
import re
import urllib.request
from typing import List, Optional, Dict, Any
import httpx
import feedparser
from bs4 import BeautifulSoup
from pydantic import BaseModel

SOURCES_FILE = os.path.join(os.path.dirname(__file__), "sources.json")

class Source(BaseModel):
    id: str
    name: str
    url: str
    site_url: Optional[str] = None
    category: Optional[str] = "General"
    enabled: bool = True
    color: Optional[str] = "#6366f1"

def load_sources() -> List[Dict[str, Any]]:
    if not os.path.exists(SOURCES_FILE):
        return []
    try:
        with open(SOURCES_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"Error loading sources: {e}")
        return []

def save_sources(sources: List[Dict[str, Any]]) -> None:
    with open(SOURCES_FILE, "w", encoding="utf-8") as f:
        json.dump(sources, f, indent=2, ensure_ascii=False)

def fetch_url_bytes(url: str) -> Optional[bytes]:
    """Fetch URL with curl User-Agent."""
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "curl/8.5.0",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
            }
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            if resp.status == 200:
                return resp.read()
    except Exception as e:
        print(f"Fetch bytes error for {url}: {e}")
    return None

async def discover_feed_url(url: str) -> Optional[str]:
    """Given a URL, check if it's an RSS feed or find the RSS link tag in HTML."""
    content = fetch_url_bytes(url)
    if not content:
        return None

    # 1. Check if the content is already XML/RSS/Atom
    try:
        parsed = feedparser.parse(content)
        if parsed.version and parsed.entries:
            return url
    except Exception:
        pass

    # 2. Parse HTML looking for <link rel="alternate" type="application/rss+xml" ...>
    try:
        soup = BeautifulSoup(content, "html.parser")
        rss_link = soup.find(
            "link",
            rel=lambda x: x and "alternate" in x.lower(),
            type=lambda t: t and ("rss" in t.lower() or "atom" in t.lower() or "xml" in t.lower())
        )
        if rss_link and rss_link.get("href"):
            href = rss_link["href"]
            if href.startswith("http://") or href.startswith("https://"):
                full_url = href
            else:
                full_url = url.rstrip("/") + "/" + href.lstrip("/")
            
            test_content = fetch_url_bytes(full_url)
            if test_content:
                test_parsed = feedparser.parse(test_content)
                if test_parsed.entries:
                    return full_url
    except Exception as e:
        print(f"Error parsing HTML for RSS link: {e}")

    # 3. Try common suffixes
    clean_base = url.rstrip("/")
    for suffix in ["/feed", "/feed/", "/rss", "/rss.xml", "/feed.xml", "/index.xml"]:
        candidate = clean_base + suffix
        cand_content = fetch_url_bytes(candidate)
        if cand_content:
            try:
                c_parsed = feedparser.parse(cand_content)
                if c_parsed.entries:
                    return candidate
            except Exception:
                continue

    return None

async def test_feed(url: str) -> Dict[str, Any]:
    """Test a feed URL and return its title, sample count, and latest item."""
    feed_url = await discover_feed_url(url)
    if not feed_url:
        feed_url = url

    content = fetch_url_bytes(feed_url)
    if not content:
        return {"valid": False, "error": "Unable to connect or fetch content from URL"}

    try:
        parsed = feedparser.parse(content)
        if not parsed.entries:
            return {"valid": False, "error": "No articles or entries found in feed"}
        
        feed_title = parsed.feed.get("title", "Untitled Feed") if hasattr(parsed, "feed") else "Untitled Feed"
        latest_entry = parsed.entries[0]
        
        return {
            "valid": True,
            "feed_url": feed_url,
            "title": feed_title,
            "entry_count": len(parsed.entries),
            "sample_title": latest_entry.get("title", ""),
            "sample_link": latest_entry.get("link", "")
        }
    except Exception as e:
        return {"valid": False, "error": str(e)}

def slugify(text: str) -> str:
    text = re.sub(r"[^\w\s-]", "", text.lower())
    return re.sub(r"[-\s]+", "-", text).strip("-")
