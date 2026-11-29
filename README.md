# BlogCollect 🛡️
### Centralized Cybersecurity, Vulnerability & CVE Aggregator Dashboard

A lightweight, modern dashboard to gather, monitor, and read the latest cybersecurity news, advisories, and CVE vulnerabilities across your favorite websites within configurable timeframes (past 6h, 12h, 24h, 3d, 7d, or all recent).

---

## ⚡ Quick Start (Single Command)

```bash
# Make sure virtualenv is activated or run:
./venv/bin/python3 run.py
```
Open **[http://localhost:8000](http://localhost:8000)** in your browser!

To run on a different port:
```bash
./venv/bin/python3 run.py 8080
```

---

## ✨ Features

- **Configurable Time-Range Filtering:**
  - One-click filters: `6h`, `12h`, `24h`, `3d`, `7d`, and `All`.
  - Articles are filtered by their actual publication timestamps.
- **Direct Redirect on Click:**
  - Clicking any article title or card opens the original article on the source website in a new tab.
- **Automatic CVE Extraction & Highlights:**
  - Detects CVE identifiers (e.g., `CVE-2026-124286`) in titles and text.
  - Generates clickable badges that link straight to the NIST National Vulnerability Database (NVD).
- **Default Sources:**
  - **The Hacker News** (Enabled)
  - **Cyber Security News** (Enabled)
  - **BleepingComputer** (Toggleable)
  - **CISA Advisories** (Toggleable)
- **Add Any Website or Feed:**
  - Click **Sources** ➔ enter the website name and URL (e.g., `https://krebsonsecurity.com/feed/`).
  - Built-in **Test** button checks the feed and verifies connection before adding.
- **Read / Unread & Starred Bookmarks:**
  - Mark articles as read or star them for later.
  - Automatically saved in browser `localStorage` (zero database configuration needed).
- **Fast In-Memory Cache:**
  - Feeds are cached for 2 minutes to make switching filters instantaneous.
  - Click **Sync Now** anytime to force an immediate fresh fetch.
- **Fast Full-Text Search:**
  - Instant keyword filter across titles, summaries, CVEs, and source names.

---

## 📂 Architecture

- **Backend:** Python + FastAPI (`backend/main.py`, `backend/feed_fetcher.py`, `backend/feeds_manager.py`)
- **Frontend:** React + Tailwind CSS + Lucide Icons (`frontend/src/`)
- **Single Service:** FastAPI serves the compiled React app as static files, running everything on a single port (`8000`).

---

## 🛠️ Development Mode (Optional)

If you wish to edit the frontend with Hot Module Replacement (HMR):
```bash
# Terminal 1: Backend
./venv/bin/python3 -m uvicorn main:app --reload --app-dir backend --port 8000

# Terminal 2: Frontend
cd frontend
npm run dev
# Opens on http://localhost:5173 with proxy to backend
```
