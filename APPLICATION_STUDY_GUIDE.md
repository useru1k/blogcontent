# BlogCollect: Application and Architecture Study Guide

This guide explains how BlogCollect is structured, how a feed item travels from a publisher to the browser, and which technologies are used at each step. It reflects the implementation in this repository, including full-text search over the text provided by RSS or Atom feeds.

## 1. What the application does

BlogCollect is a cybersecurity news dashboard. It reads configured RSS or Atom feeds, converts their entries into a common article format, extracts CVE identifiers, and presents the results in a React interface. Readers can filter by time, source, application name, CVE presence, read state, and starred state. Search is sent to the backend and can match the full article text supplied by a feed.

The application does not download and parse the publisher's full web page for every article. The available text depends on what each RSS or Atom feed publishes. The article card and preview show the feed's title and summary; the link opens the publisher's page for the full article.

## 2. Technology map

| Area | Technology | Role |
| --- | --- | --- |
| Browser application | React 19 | Components, view state, interaction |
| Frontend build and development server | Vite | Local development, proxy, production bundle |
| Styling | Tailwind CSS | Utility-based layout and visual styling |
| Icons | Lucide React | Interface icons |
| HTTP API | FastAPI | REST endpoints and API documentation |
| ASGI server | Uvicorn | Runs the FastAPI application |
| Feed parsing | feedparser | Reads RSS and Atom XML entries |
| HTML text cleanup | Beautiful Soup | Removes markup from feed summaries/content |
| HTTP fetching | httpx, with urllib fallback | Downloads feed documents |
| Date parsing | python-dateutil | Interprets varied publication date formats |
| Source configuration | `backend/sources.json` | Stores feed URLs, source metadata, and optional application names as JSON |
| Read/star preferences | Browser `localStorage` | Persists per-browser article state without a database |

There is no database in the current design. Sources are written to a JSON file. Feed articles and the feed cache live in backend process memory. Read and starred IDs live in each user's browser storage.

## 3. High-level architecture

```mermaid
flowchart LR
  Browser[React UI in browser] -->|HTTP /api requests| API[FastAPI application]
  API --> Sources[backend/sources.json]
  API --> Fetcher[Feed fetch and aggregation]
  Fetcher -->|HTTP GET| Publishers[RSS / Atom publishers]
  Fetcher -->|parsed and normalized entries| Cache[In-memory per-source cache]
  Fetcher -->|filtered JSON articles| API
  API --> Browser
  Browser -->|read/star IDs| LocalStorage[Browser localStorage]
  API -->|production static files| Browser
```

In production, FastAPI can serve the built frontend files from `frontend/dist` as well as the API. During development, Vite serves the frontend separately and proxies `/api` requests to FastAPI on port 8000.

## 4. Repository map

```text
backend/
  main.py             FastAPI app, endpoints, production static-file serving
  feed_fetcher.py     Feed downloads, parsing, cache, article normalization/filtering
  feeds_manager.py    Source JSON persistence, feed discovery, source tests
  sources.json        Configured RSS/Atom sources
  requirements.txt   Python dependencies
frontend/
  src/App.jsx         Application state, API calls, client-side filters
  src/main.jsx        React entry point
  src/components/     Header, filters, source UI, cards, article preview
  vite.config.js      Vite configuration and development API proxy
  package.json        Frontend scripts and dependencies
run.py                One-command production-style launcher
```

## 5. What happens when the app starts

### One-command mode

Run from the repository root:

```bash
./venv/bin/python3 run.py
```

`run.py` checks whether `frontend/dist/index.html` exists. If it does not, it calls `npm run build` in `frontend/`. It then launches Uvicorn with `backend/main.py` as the application module. The default port is 8000; an optional numeric argument changes it, for example `./venv/bin/python3 run.py 8080`.

FastAPI mounts the compiled assets under `/assets` and serves the frontend's `index.html` for non-API page paths when the build directory exists. API routes remain under `/api`.

### Development mode

Use two terminals:

```bash
python -m uvicorn main:app --reload --app-dir backend --port 8000
```

```bash
cd frontend
npm run dev
```

Vite listens on port 5173. Its `/api` proxy forwards requests to `http://127.0.0.1:8000`, avoiding a separate API URL in local development. The backend also enables CORS for cross-origin development requests.

## 6. Request-to-result flow

When the React application mounts, `App.jsx` requests `/api/sources` and `/api/feed`. The browser then renders the returned article objects through `ArticleCard` components.

```mermaid
sequenceDiagram
  participant UI as React UI
  participant API as FastAPI
  participant Manager as feeds_manager
  participant Fetcher as feed_fetcher
  participant Feed as RSS/Atom publisher

  UI->>API: GET /api/sources
  API->>Manager: load_sources()
  Manager-->>API: source records from JSON
  API-->>UI: source list
  UI->>API: GET /api/feed?hours=24
  API->>Manager: load_sources()
  API->>Fetcher: get_aggregated_feed(sources, filters)
  Fetcher->>Feed: GET each enabled feed (in parallel)
  Feed-->>Fetcher: RSS/Atom XML
  Fetcher->>Fetcher: parse, normalize, extract CVEs, cache
  Fetcher->>Fetcher: deduplicate and apply filters
  Fetcher-->>API: article JSON
  API-->>UI: feed response
  UI->>UI: apply source/read/star/CVE view filters and render
```

### Feed retrieval details

1. `GET /api/feed` loads configured sources from `backend/sources.json` and reads query parameters such as `hours`, `query`, and date range.
2. Disabled sources are skipped. If source IDs are supplied, the backend also limits to those IDs.
3. `get_aggregated_feed` asks for feeds from active sources concurrently using `asyncio.gather` and a shared `httpx.AsyncClient`.
4. For each source, `fetch_source_feed` checks the in-memory cache. A cache entry younger than 120 seconds is reused unless `refresh=true` is requested.
5. If the HTTP request fails or returns no content, a synchronous `urllib` fetch runs in a worker thread as a fallback.
6. `feedparser` parses RSS/Atom entries. Entries without a link are skipped. Titles, links, dates, summaries, authors, tags, image URLs, and CVE IDs are normalized into article records.
7. The backend removes duplicate articles by URL, applies time/date and CVE filters, applies a search query if present, sorts newest first, and returns JSON.

The cache is process-local. Restarting the server clears it. It is keyed by source ID, so the parsed content can be reused across different search queries and time ranges.

## 7. Article normalization and CVE extraction

The feed format varies between publishers, so the backend converts entries into a common shape:

```json
{
  "id": "source-id-generated-from-link",
  "title": "Article headline",
  "url": "https://publisher.example/article",
  "source_id": "publisher-id",
  "source_name": "Publisher",
  "application_name": "Example Product",
  "published_at": "2026-12-05T10:00:00+00:00",
  "published_timestamp": 1796464800,
  "summary": "Short feed text used by the UI",
  "author": "Author name",
  "image_url": null,
  "cves": ["CVE-2026-12345"],
  "tags": ["security"]
}
```

`application_name` is optional and comes from the source configuration. The actual response may include additional source display fields. The internal `_search_text` field is kept in the backend cache and omitted from the API response.

`clean_html` uses Beautiful Soup to remove script/style-like elements, convert markup to text, and collapse whitespace. The visible summary is capped at 280 characters. The backend keeps a separate full-text search field from the feed-provided title and content/summary, author, tags, and source name. This lets a search find a keyword later in a long feed entry even when it falls outside the visible summary. It does not search text that the publisher omitted from the feed.

The CVE regular expression looks for identifiers shaped like `CVE-YYYY-NNNN` (with four to seven digits in the final section), case-insensitively. Matches are normalized to uppercase, deduplicated, and sorted. The UI displays CVEs as links to the NIST NVD record.

Publication dates are taken from parsed RSS date fields where available. If no usable date is found, the backend uses the current UTC time. Article IDs combine the source ID and a Python hash of the article URL; they are useful for the current process/session but are not a durable database identifier across Python processes.

## 8. Search and filtering behavior

### Search

The search box is in `FilterBar.jsx`. `App.jsx` waits 300 milliseconds after typing stops, trims the query, and calls the feed endpoint with `query=<text>`. The backend does a case-insensitive substring match against its cached `_search_text`. Search therefore happens before the browser receives the filtered results.

Example:

```text
GET /api/feed?hours=24&query=python
```

This returns matching feed entries within the selected time window. Since a result may match text beyond its displayed summary, the visible card may not show the matching word; the card's preview is also limited to feed text, and the link opens the source article.

The React request counter ignores stale responses. If a slower older query finishes after a newer one, its response does not replace the newer results.

### Time and date filters

The time presets send `hours` values. `hours=0` means no hours-based lower cutoff. A custom date range sends `hours=0`, `start_date`, and optionally `end_date`. The backend parses dates and compares them to article publication timestamps in UTC. A date-only end date is extended to the end of that day.

### Browser-side filters

After the API response, `App.jsx` applies selected-source, selected-application, unread/starred view mode, and CVE-only filtering. Application names are assigned to sources when a feed is added; articles inherit their source's application name. `FilterBar.jsx` displays one selectable pill for each distinct application name among enabled sources. Selecting application pills narrows the visible feed to articles with those labels. As with the source filter, an empty selection means no restriction. Read and starred IDs are stored in `localStorage` under `blogcollect_read_ids` and `blogcollect_starred_ids`. These are browser-specific preferences; they are not shared across devices or users.

The source filter affects which visible cards are shown. The backend also supports a `sources` query parameter, but the current main UI filters sources in the browser.

## 9. API endpoints

| Method and path | Purpose |
| --- | --- |
| `GET /api/sources` | List configured sources |
| `POST /api/sources/test` | Discover or test a feed URL and return sample feed information |
| `POST /api/sources` | Discover a feed URL if needed, validate it, and add a source to JSON configuration |
| `PATCH /api/sources/{source_id}` | Update enabled state, name, or category |
| `DELETE /api/sources/{source_id}` | Remove a source from JSON configuration |
| `GET /api/feed` | Fetch/aggregate article entries and apply server-side filters |

FastAPI's interactive API explorer is available at `/docs` while the backend is running.

### Important `/api/feed` parameters

| Parameter | Meaning |
| --- | --- |
| `hours` | Lower time bound in hours; `0` disables the hours cutoff |
| `sources` | Optional comma-separated source IDs |
| `query` | Case-insensitive content substring search |
| `cve_only` | Return entries that contain extracted CVE identifiers |
| `refresh` | `true` bypasses the two-minute cache for requested feeds |
| `start_date` | Optional date lower bound, e.g. `2026-12-01` |
| `end_date` | Optional date upper bound, inclusive through end of day when date-only |

## 10. Source management

`feeds_manager.py` owns the source configuration file. It can:

- Read and write source records in `backend/sources.json`.
- Check whether a given URL itself is a valid feed.
- Look for an RSS/Atom `<link rel="alternate">` in a website's HTML.
- Try common feed paths such as `/feed`, `/rss.xml`, and `/feed.xml`.
- Return a sample title and entry count when testing a feed.
- Build a slug ID from a source name and add a numeric suffix if that ID already exists.

Adding, enabling, disabling, or deleting a source changes the JSON file on the backend host. A source can be assigned an optional application name when it is added; the label is saved on that source and copied onto its articles during feed normalization. Sources with the same application name share one filter pill. The feed cache is keyed by source ID; source management triggers a refresh from the UI after changes.

## 11. Frontend component responsibilities

| Component/file | Responsibility |
| --- | --- |
| `src/main.jsx` | Mounts React and imports global CSS |
| `src/App.jsx` | Owns application state, API requests, filters, empty/loading/error states, and dialogs |
| `components/Header.jsx` | Branding, source management entry point, sync action, last-updated label |
| `components/FilterBar.jsx` | Time presets, custom date range, search input, view/CVE/source/application controls |
| `components/ArticleCard.jsx` | Article summary, source/date labels, read/star actions, copy and open links |
| `components/ArticleModal.jsx` | In-app article preview and link to the publisher's full article |
| `components/SourceModal.jsx` | List/toggle/delete sources, test and add a feed with an optional application name |

Styling is primarily Tailwind utility classes. `frontend/src/index.css` and `App.css` provide global and app-specific styles.

## 12. Build and run commands

### Frontend production build

```bash
cd frontend
npm install
npm run build
```

Vite writes static production files to `frontend/dist`. The launcher builds this directory automatically when it is missing.

### Backend dependencies

```bash
python -m venv venv
./venv/bin/pip install -r backend/requirements.txt
```

Then launch with `./venv/bin/python3 run.py`. If no project virtual environment exists, `run.py` falls back to the Python interpreter used to launch it.

### Development frontend scripts

From `frontend/`:

```bash
npm run dev      # Vite development server
npm run build    # Production bundle
npm run preview  # Serve the built bundle for local preview
npm run lint     # Run oxlint
```

## 13. Design tradeoffs and current limits

- **RSS/Atom is the data source.** A feed may publish a full article, a short excerpt, or just metadata. Search cannot find words that are absent from the feed; the application does not scrape each linked article page.
- **No persistent article database.** The backend cache lasts two minutes and disappears on restart. Old articles depend on what publishers keep in their feeds.
- **Per-process cache.** Multiple backend workers do not share cache entries. Each worker can make its own publisher requests.
- **File-backed source settings.** The JSON file is simple to inspect and edit, but it is not a multi-user or transactional configuration store.
- **Local read/star preferences.** Browser storage makes setup simple, but state is specific to that browser profile.
- **Substring search.** Search is case-insensitive substring matching, not ranked search, stemming, typo tolerance, or a separate search index.
- **Feed network variability.** Slow or unavailable feeds can fail; HTTP requests have timeouts and a fallback fetcher. Individual feed errors are isolated from the overall aggregation using `asyncio.gather(..., return_exceptions=True)`.
- **Date quality varies.** Missing or malformed publisher dates fall back to the current time, which may affect date filtering.

## 14. A useful way to study the code

Read the code in this order to follow one feature end to end:

1. `frontend/src/main.jsx` — React bootstrap.
2. `frontend/src/App.jsx` — initial source/feed requests and application state.
3. `frontend/src/components/FilterBar.jsx` — how controls call their handlers.
4. `backend/main.py` — the HTTP endpoint receiving the feed request.
5. `backend/feeds_manager.py` — source config and feed discovery.
6. `backend/feed_fetcher.py` — network fetch, parsing, normalization, caching, and filters.
7. `frontend/src/components/ArticleCard.jsx` and `ArticleModal.jsx` — how returned data is presented.
8. `run.py` and `frontend/vite.config.js` — production launcher versus development setup.

For a focused search walkthrough, follow `FilterBar`'s `onSearchChange`, the 300 ms debounce in `App.jsx`, the `query` URL parameter, the `query` argument in `backend/main.py`, and the `_search_text` match in `get_aggregated_feed`.
