# API reference

The local backend listens on `http://127.0.0.1:4317` by default. All endpoints return JSON unless noted. Errors return `{ "error": "message", "details": ... }` with an appropriate HTTP status code.

Set the port with the `PORT` environment variable.

---

## Health

### `GET /api/health`

Returns `{ "ok": true }` if the server is running.

---

## Settings

### `GET /api/settings`

Returns the current settings.

**Response:**

```json
{
  "apiKey": "sk-or-...",
  "hasApiKey": true,
  "outputDir": "/path/to/.ovstudio/outputs",
  "pollIntervalSeconds": 15,
  "timeoutMinutes": 30,
  "requireExpensiveConfirmation": true
}
```

### `PATCH /api/settings`

Updates one or more settings. Send only the fields you want to change.

**Request body** (all fields optional):

```json
{
  "apiKey": "sk-or-...",
  "outputDir": "/Users/yourname/Videos/ovstudio",
  "pollIntervalSeconds": 20,
  "timeoutMinutes": 60,
  "requireExpensiveConfirmation": false
}
```

**Response:** Updated settings object (same shape as `GET /api/settings`).

### `POST /api/settings/test`

Tests an OpenRouter API key by fetching the model list.

**Request body** (optional — uses saved key if omitted):

```json
{ "apiKey": "sk-or-..." }
```

**Response:**

```json
{ "ok": true, "count": 11 }
```

**Errors:** `400` if no key is provided or saved; `401`/`403` if the key is invalid.

---

## Models

### `GET /api/models/video`

Returns the locally cached list of video models.

**Response:**

```json
{
  "data": [
    {
      "id": "google/veo-3.1",
      "name": "Veo 3.1",
      "supported_resolutions": ["720p", "1080p"],
      "supported_aspect_ratios": ["16:9", "9:16", "1:1"],
      "supported_durations": [5, 8, 10],
      "supported_frame_images": ["first_frame"],
      "generate_audio": true,
      "seed": false,
      "pricing": { ... },
      "synced_at": "2025-01-15T12:00:00.000Z"
    }
  ]
}
```

Returns an empty `data` array if models have not been synced.

### `POST /api/models/sync`

Fetches the current model list from OpenRouter and updates the local cache.

**Requires:** Saved API key.

**Response:** Same shape as `GET /api/models/video`, with updated data.

**Errors:** `400` if no API key is saved.

---

## Assets

### `POST /api/assets/upload`

Uploads a frame image. The image is stored locally and referenced by its ID in generation payloads.

**Request body:**

```json
{
  "kind": "firstFrame",
  "name": "my-image.png",
  "mimeType": "image/png",
  "dataUrl": "data:image/png;base64,..."
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `kind` | No | `"frame"` (default), `"firstFrame"`, or `"lastFrame"` |
| `name` | Yes | Original filename |
| `mimeType` | Yes | `image/png`, `image/jpeg`, or `image/webp` |
| `dataUrl` | Yes | Base64-encoded data URL |

**Response:** `201` with the asset record:

```json
{
  "id": "asset_abc123",
  "kind": "firstFrame",
  "name": "my-image.png",
  "mime_type": "image/png",
  "local_path": "/path/to/.ovstudio/assets/asset_abc123.png",
  "data_url": "data:image/png;base64,...",
  "created_at": "2025-01-15T12:00:00.000Z"
}
```

### `GET /api/assets/:id/content`

Serves the raw image file for a given asset ID.

**Response:** The image file with the appropriate `Content-Type` header, or `404` if not found.

---

## Jobs

### `POST /api/jobs`

Submits a single video generation job.

**Requires:** Saved API key.

**Request body:**

```json
{
  "mode": "text",
  "model": "google/veo-3.1",
  "prompt": "A golden retriever running across a beach at sunset.",
  "duration": 8,
  "resolution": "1080p",
  "aspectRatio": "16:9",
  "generateAudio": true,
  "seed": null,
  "frameImages": []
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `mode` | Yes | `"text"`, `"image"`, or `"start_end"` |
| `model` | Yes | OpenRouter model ID |
| `prompt` | Yes | Generation prompt |
| `duration` | No | Video duration in seconds |
| `resolution` | No | `"720p"`, `"1080p"`, `"4K"` |
| `aspectRatio` | No | e.g. `"16:9"`, `"9:16"`, `"1:1"` |
| `size` | No | Explicit pixel dimensions e.g. `"1280x720"` |
| `generateAudio` | No | `true`/`false` |
| `seed` | No | Integer seed, or empty string / null for random |
| `frameImages` | No | Array of `{ assetId, frameType }` objects |

**`frameImages` item:**

```json
{
  "assetId": "asset_abc123",
  "frameType": "first_frame"
}
```

**Response:** `201` with the job object (see [Job object](#job-object)).

**Errors:** `400` if required fields are missing or model doesn't support the mode.

### `GET /api/jobs`

Returns all jobs, newest first.

**Response:**

```json
{
  "data": [ /* array of job objects */ ]
}
```

### `GET /api/jobs/:id`

Returns a single job by local ID.

**Response:** Job object or `404`.

### `POST /api/jobs/:id/poll`

Polls OpenRouter for the current status of a single job and updates the local record.

**Requires:** Saved API key.

**Response:** Updated job object.

**Errors:** `400` if the job has not been submitted (no OpenRouter job ID); `404` if the job doesn't exist.

### `POST /api/jobs/poll-active`

Polls OpenRouter for all active jobs (status `submitting`, `queued`, `processing`) and returns the full updated job list. Called automatically by the frontend on the poll interval.

**Requires:** Saved API key.

**Response:**

```json
{
  "data": [ /* all jobs, updated */ ]
}
```

### `POST /api/jobs/:id/download`

Downloads the completed video from OpenRouter and saves it locally.

**Requires:** Job must have status `completed`. Saved API key.

**Request body** (optional):

```json
{ "index": 0 }
```

`index` selects which video to download when a job produces multiple outputs (default `0`).

**Response:** Updated job object with `localVideoPath` set.

**Errors:** `400` if job is not completed; `404` if job doesn't exist.

### `GET /api/jobs/:id/content`

Serves the locally downloaded video file.

**Response:** `video/mp4` file, or `404` if not downloaded.

### `GET /api/jobs/:id/preview`

Serves the video for preview. Falls back gracefully:
1. If the video is downloaded locally, serves the file.
2. If not downloaded but a temporary unsigned URL exists in the job result, redirects to it.
3. Otherwise, downloads and streams the video from OpenRouter.

**Requires:** Saved API key (for the fallback download path).

**Response:** `video/mp4` stream or redirect.

### `POST /api/jobs/:id/retry`

Re-submits the job's original payload as a new job.

**Requires:** Saved API key.

**Response:** `201` with the new job object.

**Errors:** `404` if the original job doesn't exist.

### `POST /api/jobs/:id/duplicate`

Creates a `draft` copy of the job with the same mode, model, prompt, and payload. The draft is not submitted to OpenRouter.

**Response:** `201` with the new draft job object.

**Errors:** `404` if the original job doesn't exist.

### `DELETE /api/jobs/:id`

Deletes a job from the database. Does not delete the downloaded video file.

**Response:** `204 No Content`.

---

## Batches

### `POST /api/batches`

Submits a batch of jobs across multiple models.

**Requires:** Saved API key.

**Request body:**

```json
{
  "mode": "text",
  "models": ["google/veo-3.1", "bytedance/seedance-2.0"],
  "videosPerModel": 2,
  "prompt": "A golden retriever running across a beach at sunset.",
  "duration": 8,
  "resolution": "1080p",
  "aspectRatio": "16:9",
  "generateAudio": false,
  "seed": null,
  "frameImages": [],
  "modelSettings": {
    "google/veo-3.1": { "duration": "8", "resolution": "1080p", "aspectRatio": "16:9", "size": "" },
    "bytedance/seedance-2.0": { "duration": "5", "resolution": "720p", "aspectRatio": "16:9", "size": "" }
  },
  "estimatedCost": 1.25
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `mode` | Yes | Generation mode (`"text"`, `"image"`, `"start_end"`) |
| `models` | Yes | Array of model IDs (1–3) |
| `videosPerModel` | No | Integer 1–3 (default 1) |
| `prompt` | Yes | Prompt for all jobs |
| `modelSettings` | No | Per-model capability overrides from the cost estimate |
| `estimatedCost` | No | Frontend-calculated cost estimate for record-keeping |

Other fields (`duration`, `resolution`, etc.) follow the same shape as `POST /api/jobs`.

**Response:** `201`:

```json
{
  "batch": {
    "id": "batch_abc123",
    "status": "submitted",
    "prompt": "...",
    "estimated_cost": 1.25,
    "created_at": "...",
    "updated_at": "..."
  },
  "data": [ /* array of job objects */ ]
}
```

Batch status values: `submitted` (all jobs OK), `partial` (some jobs failed), `failed` (all jobs failed).

**Errors:** `400` if no models selected, more than 3 models, `videosPerModel` out of range, or required fields missing.

---

## Account

### `GET /api/account`

Returns OpenRouter account info including credit balance. Proxies `GET https://openrouter.ai/api/v1/auth/key`.

**Requires:** Saved API key.

**Response:**

```json
{
  "data": {
    "label": "My key",
    "usage": 1.23,
    "limit_remaining": 48.77
  }
}
```

**Errors:** `400` if no API key saved.

---

## Stats

### `GET /api/stats/spend`

Returns aggregated actual spend from completed jobs that include `usage.cost` in their poll result.

**Response:**

```json
{
  "total": 1.234,
  "jobCount": 12,
  "byModel": { "google/veo-3.1": 0.80, "bytedance/seedance-2.0": 0.43 },
  "byDate": { "2025-01-15": 0.60, "2025-01-16": 0.63 }
}
```

---

## Prompt history

### `GET /api/prompts`

Returns prompt history sorted favorites-first, then by `use_count` descending. Limited to 50 entries.

**Response:** `{ "data": [ { "id": "prompt_...", "text": "...", "is_favorite": 0, "use_count": 3, "last_used_at": "..." } ] }`

### `POST /api/prompts/use`

Records a prompt use. Upserts by `text` (unique), incrementing `use_count` if it already exists.

**Request body:** `{ "text": "A golden retriever..." }`

**Response:** Updated prompt list (same shape as `GET /api/prompts`).

**Errors:** `400` if `text` is missing.

### `POST /api/prompts/enhance`

Rewrites a rough prompt into a detailed cinematic prompt using an LLM via OpenRouter chat completions.

**Requires:** Saved API key.

**Request body:**

```json
{ "text": "dog on beach", "model": "anthropic/claude-haiku-4-5" }
```

| Field | Required | Description |
|-------|----------|-------------|
| `text` | Yes | The prompt to enhance |
| `model` | No | OpenRouter model ID for the LLM. Default: `anthropic/claude-haiku-4-5` |

**Response:** `{ "enhanced": "A golden retriever races along the shoreline at magic hour..." }`

**Errors:** `400` if `text` is empty or no API key is saved.

### `PATCH /api/prompts/:id/favorite`

Toggles the `is_favorite` flag (0 → 1 or 1 → 0).

**Response:** Updated prompt list.

### `DELETE /api/prompts/:id`

Deletes a prompt from history.

**Response:** `204 No Content`.

---

## Presets

### `GET /api/presets`

Returns all saved model presets, alphabetically ordered.

**Response:**

```json
{
  "data": [
    {
      "id": "preset_...",
      "name": "Veo cinematic",
      "model": "google/veo-3.1",
      "duration": "8",
      "resolution": "1080p",
      "aspect_ratio": "16:9",
      "size": null,
      "generate_audio": 1,
      "seed": null
    }
  ]
}
```

### `POST /api/presets`

Creates a new preset.

**Request body:**

```json
{
  "name": "Veo cinematic",
  "model": "google/veo-3.1",
  "duration": "8",
  "resolution": "1080p",
  "aspectRatio": "16:9",
  "generateAudio": true,
  "seed": ""
}
```

**Response:** `201` with the created preset object.

**Errors:** `400` if `name` or `model` is missing.

### `DELETE /api/presets/:id`

Deletes a preset.

**Response:** `204 No Content`.

---

## Projects

### `GET /api/projects`

Returns all projects alphabetically.

**Response:** `{ "data": [ { "id": "project_...", "name": "Beach Experiments", "color": "#6366f1" } ] }`

### `POST /api/projects`

Creates a new project.

**Request body:** `{ "name": "Beach Experiments", "color": "#6366f1" }`

`color` defaults to `#6366f1` if omitted.

**Response:** `201` with the project object.

**Errors:** `400` if `name` is missing.

### `DELETE /api/projects/:id`

Deletes a project. Does not delete or modify associated jobs.

**Response:** `204 No Content`.

### `PATCH /api/jobs/:id/project`

Assigns or unassigns a job to a project.

**Request body:** `{ "projectId": "project_abc123" }` — pass `null` to unassign.

**Response:** Updated job object.

**Errors:** `404` if the job doesn't exist.

---

## Gallery

### `GET /api/gallery`

Returns all completed jobs.

**Response:**

```json
{
  "data": [ /* completed job objects */ ]
}
```

---

## Job object

Every job endpoint returns this shape:

```json
{
  "id": "job_abc123def456789",
  "batchId": "batch_xyz789",
  "batchIndex": 1,
  "openrouterJobId": "gen_...",
  "generationId": "...",
  "status": "completed",
  "mode": "text",
  "model": "google/veo-3.1",
  "prompt": "A golden retriever running across a beach at sunset.",
  "payload": { /* exact payload sent to OpenRouter */ },
  "response": { /* raw OpenRouter submission response */ },
  "result": { /* raw OpenRouter poll result */ },
  "error": null,
  "localVideoPath": "/path/to/.ovstudio/outputs/2025-01-15T12-30-00_google_veo-3.1_job_abc123.mp4",
  "createdAt": "2025-01-15T12:00:00.000Z",
  "updatedAt": "2025-01-15T12:05:00.000Z",
  "completedAt": "2025-01-15T12:05:00.000Z",
  "contentUrl": "/api/jobs/job_abc123def456789/preview",
  "projectId": null
}
```

`contentUrl` is `null` for non-completed jobs. `batchId` and `batchIndex` are `null` for jobs not part of a batch. `projectId` is `null` for unassigned jobs.
