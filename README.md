# BlogCollect

BlogCollect is a self-hosted dashboard for collecting cybersecurity news, vulnerability reports, and CVE advisories from RSS and Atom feeds. Search recent articles, narrow the feed by publication date, manage sources, and keep a local reading list in your browser.

## Features

- Collects and normalizes articles from RSS and Atom feeds.
- Extracts CVE identifiers and links them to the NIST National Vulnerability Database.
- Filters by time range or custom dates, and searches article titles and content.
- Provides unread, bookmarked, and CVE-only views.
- Lets you add, test, enable, disable, and remove feed sources from the dashboard.
- Caches fetched feeds in memory for two minutes to reduce repeated requests.
- Stores read and bookmarked article IDs in browser `localStorage`; no user database is required.
- Includes a responsive React dashboard and a FastAPI JSON API.

## Requirements

- Python 3.9 or newer
- Node.js and npm (needed to build or develop the frontend)

## Quick start

From the repository root, install the backend dependencies and build the frontend:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt

cd frontend
npm install
npm run build
cd ..
```

Start the application:

```bash
python run.py
```

Open [http://localhost:8000](http://localhost:8000). The launcher serves the built dashboard and API from the same address. To use another port, pass it as an argument:

```bash
python run.py 8080
```

The launcher builds the frontend if `frontend/dist/index.html` is missing. It uses `venv/bin/python3` when that project-local environment exists, or otherwise the Python interpreter used to run `run.py`.

## Development

For frontend hot reload, run the backend and Vite development server in separate terminals.

Terminal 1, from the repository root:

```bash
source .venv/bin/activate
python -m uvicorn main:app --reload --app-dir backend --port 8000
```

Terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to the backend at `http://127.0.0.1:8000`.

Useful frontend commands (run inside `frontend/`):

```bash
npm run dev       # Start the Vite development server
npm run build     # Create the production bundle in frontend/dist
npm run preview   # Preview the production bundle with Vite
npm run lint      # Run Oxlint
```

## Feed sources

Default source definitions are stored in [`backend/sources.json`](backend/sources.json). Use the dashboard’s **Sources** control to manage feeds while the application is running. When adding a source, BlogCollect can try to discover an RSS or Atom feed from a website URL; you can also provide a feed URL directly.

Changes made through the dashboard are written to `backend/sources.json`. Back up this file if you want to preserve your source configuration. The default configuration includes The Hacker News, Cyber Security News, BleepingComputer, and CISA advisories (disabled by default).

## API

FastAPI serves interactive API documentation at [http://localhost:8000/docs](http://localhost:8000/docs) when the backend is running.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/sources` | List configured sources |
| `POST` | `/api/sources/test` | Test a feed URL |
| `POST` | `/api/sources` | Discover and add a source |
| `PATCH` | `/api/sources/{source_id}` | Change a source’s enabled state, name, or category |
| `DELETE` | `/api/sources/{source_id}` | Remove a source |
| `GET` | `/api/feed` | Fetch and filter aggregated articles |

The feed endpoint accepts `hours`, `query`, `cve_only`, `refresh`, `start_date`, and `end_date` query parameters. For example:

```text
/api/feed?hours=24
/api/feed?hours=0&start_date=2026-01-01&end_date=2026-01-07
/api/feed?hours=168&query=ransomware&cve_only=true&refresh=true
```

`hours=0` disables the hours-based cutoff. Custom ISO date boundaries can be supplied with `start_date` and `end_date`.

## Project layout

```text
backend/
  main.py            FastAPI application and API routes
  feed_fetcher.py    Feed fetching, parsing, caching, and filtering
  feeds_manager.py   Source configuration and feed discovery
  sources.json       Default and user-managed feed sources
frontend/
  src/               React dashboard and components
  vite.config.js     Vite configuration and local API proxy
run.py               Build-if-needed launcher for the full application
```

## Contributing

Contributions are welcome. To propose a change:

1. Fork the repository and create a focused branch.
2. Make the change and describe the motivation in your commit or pull request.
3. Run the relevant checks, such as `npm run lint` and `npm run build` for frontend changes.
4. Open a pull request with a summary and any setup or behavior changes reviewers should know about.

Please avoid including personal feed configuration, generated frontend build output, virtual environments, or credentials in a contribution.

## License

No license file is currently included in this repository. Until a license is added, standard copyright restrictions apply; contact the repository owner before redistributing or reusing the code.
