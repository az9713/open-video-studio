# Codebase tour

Open Video Studio is small: three backend files, one frontend file, and a SQLite database. This doc walks through each file, explains how they connect, and surfaces the non-obvious decisions.

---

## File map

```
server/
  db.js                 ← SQLite schema, all read/write helpers
  openrouterClient.js   ← all outbound HTTP to api.openrouter.ai
  index.js              ← Express app, request handlers, business logic

src/
  main.tsx              ← entire React frontend (~2150 lines, single file)
  styles.css            ← global CSS

vite.config.ts          ← Vite + /api proxy config for dev mode
package.json            ← scripts: dev, build, start, check
```

Runtime data lives in `.ovstudio/` at the project root (SQLite DB, uploaded assets, downloaded videos). This directory is created automatically on first startup and is `.gitignore`d.

---

## The three backend files

### `server/db.js` — data layer

`db.js` owns the database. It creates the SQLite connection, defines the schema, and exports every read/write function the server uses.

**The SQLite choice:** Node 22's built-in `node:sqlite` module is used (`DatabaseSync` from `node:sqlite`) to avoid any native addon. This means `npm install` has zero native compilation steps, which is important for a tool that needs to work on any developer's machine without fuss. The trade-off is the experimental warning Node prints on startup — see [common issues](../troubleshooting/common-issues.md). The spec's rationale for choosing SQLite over JSON files is documented in [`openrouter-video-studio-spec.md`](../../openrouter-video-studio-spec.md#9-storage).

**Schema (`db.js:17-100`):**

| Table | Purpose |
|-------|---------|
| `settings` | Key-value store for all app configuration |
| `models_cache` | OpenRouter model metadata from the last sync |
| `jobs` | Every generation job — payload, status, response, result, local path, project |
| `batches` | Batch records linking related jobs |
| `assets` | Uploaded frame images (base64 data URL + local file path) |
| `prompts` | Prompt history with use counts and favorites |
| `presets` | Named sets of saved generation parameters |
| `projects` | Folder labels for organizing jobs |

`jobs` also has a `project_id TEXT` column added via `ensureColumn` migration (not in the initial `CREATE TABLE`) — see the schema migration pattern below.

**ID generation (`db.js:87-89`):**

```js
function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}
```

IDs are `job_<18 hex chars>`, `batch_<18 hex chars>`, `asset_<18 hex chars>`, or `draft_<18 hex chars>`. The prefix makes IDs self-identifying in logs and error messages.

**JSON column pattern:** `jobs.payload_json`, `jobs.response_json`, `jobs.result_json` store JSON as text. `rowToJob` (`db.js:191-198`) deserializes them on read. This keeps the schema simple while preserving structured data.

**Schema migration (`db.js:73-81`):** The `ensureColumn` helper adds missing columns to existing tables using `ALTER TABLE`. This is the entire migration system — no migration framework, no version table.

---

### `server/openrouterClient.js` — API client

Six functions, zero dependencies beyond Node's built-in `fetch`:

| Function | Endpoint |
|----------|----------|
| `listVideoModels(apiKey)` | `GET /api/v1/videos/models` |
| `createVideoJob(apiKey, payload)` | `POST /api/v1/videos` |
| `pollVideoJob(apiKey, jobIdOrUrl)` | `GET /api/v1/videos/{id}` |
| `downloadVideo(apiKey, jobId, index)` | `GET /api/v1/videos/{id}/content?index=N` |
| `getAccountInfo(apiKey)` | `GET /api/v1/auth/key` |
| `enhancePrompt(apiKey, text, model)` | `POST /api/v1/chat/completions` |

`enhancePrompt` is the only function that calls a non-video OpenRouter endpoint. It sends a fixed cinematographer system prompt plus the user's text to Claude Haiku (default `anthropic/claude-haiku-4-5`). The `model` parameter is passed directly into the JSON body — not interpolated into a URL — so there is no injection risk from caller-supplied model IDs.

`pollVideoJob` accepts either a job ID string or a full URL. OpenRouter sometimes returns a polling URL in the job response — this function handles both forms.

`parseJsonResponse` (`openrouterClient.js:13-26`) centralizes error handling: it reads the response body, and if the response is not `ok`, it extracts the error message from OpenRouter's `{ error: { message } }` structure and throws with the HTTP status attached.

**Headers (`openrouterClient.js:3-11`):** Every request sends `Authorization: Bearer <key>`, `X-OpenRouter-Title: OpenRouter Video Studio`, and `HTTP-Referer: http://localhost:5173`. The title and referer are OpenRouter conventions for identifying the calling app.

---

### `server/index.js` — Express app and business logic

`index.js` is the largest backend file. It imports from `db.js` and `openrouterClient.js` and owns all the HTTP routing and business logic.

**Startup:**

```js
const port = Number(process.env.PORT || 4317);
app.listen(port, '127.0.0.1', () => { ... });
```

The server binds to `127.0.0.1` (not `0.0.0.0`) so it is not accessible from other machines on the network. `PORT` overrides the default.

**Static file serving (`index.js:538-544`):** After all API routes are registered, the server checks for a compiled `dist/` directory and serves it as static files. The catch-all `GET /.*` returns `dist/index.html` for any non-API path — this is the SPA fallback. If `dist/` doesn't exist (no build), those lines are skipped and the server still handles API calls.

**The `toClientJob` transform (`index.js:53-74`):**

This function is the single contract between the database schema and the frontend. It translates every job from the DB's snake_case column names to camelCase for the client:

```
DB column           → Client field
──────────────────────────────────
openrouter_job_id   → openrouterJobId
batch_id            → batchId
batch_index         → batchIndex
local_video_path    → localVideoPath
project_id          → projectId
created_at          → createdAt
updated_at          → updatedAt
completed_at        → completedAt
```

It also synthesizes `contentUrl`: if the job is `completed`, `contentUrl` is set to `/api/jobs/{id}/preview`; otherwise it is `null`. The frontend uses `contentUrl` directly as the `<video src>`.

**The two-ID system:**

Every job has two IDs:

1. **Local ID** (`job.id`, e.g. `job_a1b2c3d4e5f6...`) — created by `makeId` in `db.js` when the job record is first inserted.
2. **OpenRouter ID** (`job.openrouter_job_id`, e.g. `gen_...`) — returned by OpenRouter in the `POST /api/v1/videos` response, stored in `jobs.openrouter_job_id`.

The local ID is used for all frontend API calls (`/api/jobs/:id`). The OpenRouter ID is used for all outbound polling and download calls.

**Submitting a job (`submitJob`, `index.js:234-263`):**

```
submitJob(body)
  ├── requireApiKey()              — throws 400 if no key saved
  ├── sanitizeBodyForModel(body)   — snaps values to model capabilities
  ├── buildPayload(sanitizedBody)  — constructs OpenRouter payload
  ├── createJob({ status: 'submitting' })  — write to SQLite immediately
  ├── openrouter.createVideoJob(...)       — outbound API call
  └── updateJob({ openrouter_job_id, status })  — store response
```

The job is written to SQLite *before* the OpenRouter call, with status `submitting`. If the API call throws, the job is updated to `failed`. This means every submitted job always has a local record, even if it never reaches OpenRouter.

**Status normalization (`normalizeRemoteStatus`, `index.js:39-43`):**

OpenRouter uses `pending` and `in_progress`. The app displays `queued` and `processing`. This mapping happens in `normalizeRemoteStatus` and is applied every time a poll result is saved.

**Preview fallback chain (`/api/jobs/:id/preview`, `index.js:466-493`):**

Three fallbacks, tried in order:

1. **Local file** — if `job.local_video_path` is set and the file exists, serve it directly.
2. **Unsigned URL redirect** — if the poll result includes `result.unsigned_urls[0]`, redirect the browser there. These URLs are temporary (expire within hours).
3. **Proxy download** — call `downloadVideo` and stream the bytes directly. This is the most expensive path; it fetches the whole video from OpenRouter on every preview.

The frontend always uses `/api/jobs/:id/preview` as the video `src`. After download, path 1 kicks in and the video is served locally.

---

## The frontend: `src/main.tsx`

The entire frontend is one file (~2150 lines). This is intentional — it keeps the project approachable: one `import` for each external dependency, one place to look for any frontend behavior, and no module graph to navigate. The trade-off is that `main.tsx` cannot be tree-shaken by component, but for a local tool with no size budget, this is irrelevant.

**Structure (top to bottom):**

1. **Type definitions** (lines 20–119) — `Tab`, `VideoModel`, `Job`, `SettingsState`, `UploadedAsset`, `CostEstimate`, `BatchCostEstimate`, `GenerateForm`
2. **`api` object** (lines 121–135) — thin wrapper around `fetch` that parses JSON and throws on non-OK responses
3. **`App` component** (lines 154–460) — root component; owns all state
4. **Tab views** (lines 462–891) — `GenerateView`, `JobsView`, `GalleryView`, `ModelsView`, `SettingsView`
5. **Shared components** (lines 893–1132) — `JobCard`, `CompareTray`, `FrameUpload`, `SmartInput`, `ModelCapability`, `CostEstimatePanel`, `BatchCostEstimatePanel`, `StatusBadge`, `TabButton`, `EmptyState`
6. **Pure functions** (lines 1134–1504) — all state-free logic: serialization, cost estimation, parameter resolution, helpers
7. **Mount** (line 1526) — `ReactDOM.createRoot(...).render(...)`

**Application state (`App`, lines 155–162):**

```ts
const [tab, setTab] = React.useState<Tab>('generate');
const [settings, setSettings] = React.useState<SettingsState | null>(null);
const [models, setModels] = React.useState<VideoModel[]>([]);
const [jobs, setJobs] = React.useState<Job[]>([]);
const [selectedCompare, setSelectedCompare] = React.useState<string[]>([]);
const [message, setMessage] = React.useState('');
const [busy, setBusy] = React.useState(false);
const [form, setForm] = React.useState<GenerateForm>(...)
```

All state lives in `App`. Tab views receive it as props and callbacks — no context, no store.

**Polling timer (`App`, lines 179–186):**

```ts
React.useEffect(() => {
  const interval = window.setInterval(() => {
    if (!jobs.some((job) => activeStatus(job.status))) return;
    void pollActiveJobs(false);
  }, Math.max(10, settings?.pollIntervalSeconds || 15) * 1000);
  return () => window.clearInterval(interval);
}, [jobs, settings?.pollIntervalSeconds]);
```

The interval recreates itself whenever `jobs` or `pollIntervalSeconds` changes. It only fires a `/api/jobs/poll-active` call when at least one active job exists. Minimum interval is 10 seconds regardless of what Settings says.

**Frame extraction (`extractVideoFrame`, `main.tsx:~1724`):**

Frame chaining uses the browser's native `<video>` and `<canvas>` APIs — no backend call needed. `extractVideoFrame(videoSrc, frameType)` creates an off-DOM video element, seeks to the desired timestamp, draws a frame to a canvas, and converts it to a PNG `File` via `canvas.toBlob`. That `File` is then passed to the existing `uploadFrame()` function, which POSTs it to `/api/assets/upload` and sets `form.firstFrame`.

One non-obvious detail: assigning `currentTime = 0` to a video already at position 0 does not fire a `seeked` event in Chrome. The function works around this by seeking to `0.001` (1 ms) even for first-frame extraction — visually identical to frame 0 but guarantees the `seeked` event fires reliably.

**`SmartInput` (`main.tsx:1006-1020`):**

Controls that show known model-capability values render as `<select>` dropdowns; controls where no values are known (e.g. model not synced yet) fall back to `<input>` free-text. This single component handles both cases.

**Vite dev proxy (`vite.config.ts:7-9`):**

```ts
server: {
  proxy: { '/api': 'http://127.0.0.1:4317' }
}
```

In dev mode, the Vite dev server (port 5173) proxies all `/api/*` requests to the Express backend (port 4317). In production (`npm start`), both are served from the same Express process on port 4317 — no proxy needed.

---

## Cost estimation

Cost estimation lives entirely in the frontend and is read-only — it never affects what gets submitted. See `estimateVideoCost` (`main.tsx:1390-1450`) and `estimateBatchCost` (`main.tsx:1266-1309`).

**How it works:**

1. OpenRouter model metadata includes a `pricing_skus` (or `pricing`) object. Keys are SKU strings like `per-video-second`, `per-video-second-720p`, `per-video-second-1080p-with_audio`. Values are unit prices in USD.
2. `normalizePricingEntries` filters to numeric entries. `isSupportedPricingSku` recognizes `per-video-second`, `duration_seconds`, and `per-video` SKUs.
3. When multiple SKUs match, `specificityScore` picks the most specific one: size match > resolution match > audio match > mode match > per-second > flat.
4. For per-second SKUs, cost = `unitPrice × duration`. For flat SKUs, cost = `unitPrice`.
5. Confidence is `high` when the SKU matches the selected resolution exactly, `medium` when it's an approximation, `unknown` when no pricing data exists.

The actual billed amount is shown on completed jobs from `job.result.usage.cost` (`JobCard`, `main.tsx:931-934`).

---

## Data flow summary

```
User action (e.g. click Generate)
    │
    ▼
App state update + api.request('/api/jobs', POST ...)
    │
    ▼
server/index.js: POST /api/jobs handler
    ├── sanitizeBodyForModel()   [server/index.js]
    ├── buildPayload()           [server/index.js]
    ├── db.createJob()           [server/db.js] → SQLite INSERT
    └── openrouter.createVideoJob()  [server/openrouterClient.js] → OpenRouter API
            │
            ▼
        db.updateJob()           [server/db.js] → SQLite UPDATE
            │
            ▼
    toClientJob(job)             [server/index.js] → camelCase job
    │
    ▼
setJobs([newJob, ...jobs])      [App state]
    │
    ▼
setInterval fires every 15s → pollActiveJobs() → /api/jobs/poll-active
    └── for each active job:
        └── openrouter.pollVideoJob() → db.updateJob() → toClientJob()
    │
    ▼
User clicks Download → api.request('/api/jobs/:id/download', POST)
    └── openrouter.downloadVideo() → fs.writeFileSync() → db.updateJob(local_video_path)
    │
    ▼
Video plays from /api/jobs/:id/preview → local file served
```

---

## Design decisions worth knowing

**No auth, no multi-user:** The app binds to `127.0.0.1` and has no concept of users, sessions, or permissions. The API key is stored in plaintext in SQLite. This is intentional — it is a local tool. See [SECURITY.md](../../SECURITY.md).

**No background worker:** Polling happens only while a browser tab has the app open. If you close the tab while jobs are running, no polling occurs. The jobs remain in SQLite and will be picked up when you reopen the app and polling resumes.

**Why no MCP integration yet:** The spec explicitly defers MCP to v2. The local API is already clean enough for future CLI/MCP use. See [`openrouter-video-studio-spec.md §13`](../../openrouter-video-studio-spec.md#13-future-mcp-integration).

**The OpenRouter client is intentionally isolated:** All outbound API calls go through `server/openrouterClient.js`. No other file calls `fetch` with an OpenRouter URL. This means API changes or auth changes require edits to one file.
