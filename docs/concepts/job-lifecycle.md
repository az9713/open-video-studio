# Job lifecycle

A job moves through a series of statuses from creation to completion. Understanding the lifecycle helps you know what the app is doing at each stage.

## Status flow

```
[Generate clicked]
       │
       ▼
   submitting  ──(OpenRouter call fails)──▶  failed
       │
       │  (OpenRouter returns job ID)
       ▼
    queued
       │
       │  (OpenRouter starts processing)
       ▼
  processing
       │
       │  (generation completes)
       ▼
  completed  ──▶  [Download available]
```

A draft job (created by duplicating) sits outside this flow until you submit it:

```
   draft  ──[Submit]──▶  submitting  ──▶  ...
```

See [Job statuses](../reference/job-statuses.md) for the complete list including terminal failure states.

## Submission

When you click **Generate**, the backend:

1. Validates required fields (`mode`, `model`, `prompt`).
2. Looks up the selected model's capabilities and sanitizes the request (e.g. snapping duration to the nearest supported value).
3. Builds the OpenRouter payload.
4. Creates a local job record in SQLite with status `submitting`.
5. Calls `POST https://openrouter.ai/api/v1/videos`.
6. If the call succeeds, updates the job with the OpenRouter job ID and normalizes the returned status (`pending` → `queued`, `in_progress` → `processing`).
7. If the call fails, marks the job `failed` and stores the error message.

The frontend receives the new job and switches to the Jobs tab.

## Polling

Active jobs (`queued` or `processing`) are polled automatically. Two mechanisms run in parallel:

**Automatic polling (frontend timer):** Every N seconds (default 15, configurable in Settings), the frontend calls `POST /api/jobs/poll-active`. The backend polls OpenRouter for every active job and updates SQLite.

**Manual polling:** Click **Refresh** on any individual job in the Jobs tab to force an immediate status check.

The backend calls `GET https://openrouter.ai/api/v1/videos/{openrouterJobId}` for each active job. When the status changes, the job record is updated in SQLite.

## Downloading

When a job reaches `completed` status, click **Download** to save the video locally:

1. The frontend calls `POST /api/jobs/:id/download`.
2. The backend fetches the video from `GET https://openrouter.ai/api/v1/videos/{jobId}/content`.
3. The video is written to the output directory (default `.ovstudio/outputs/`) with a filename like `2025-01-15T12-30-00_google_veo-3.1_job_abc123.mp4`.
4. The job record is updated with `local_video_path`.

After download, the video is available for playback locally. You can also preview a completed job before downloading — the backend will proxy from OpenRouter's temporary unsigned URL.

## Retrying and duplicating

**Retry** re-submits the exact same payload to OpenRouter. Use this when a job fails due to a transient error or when you want another attempt with the same parameters.

**Duplicate** creates a `draft` job with the same mode, model, prompt, and payload. Duplicates load into the Generate form so you can modify them before re-submitting. This is useful for iterating on a prompt or trying the same settings on a different model.

## Persistence

All job data is stored in SQLite. Restarting the app, closing the browser, or reloading the page does not lose jobs. The Jobs tab loads all jobs from the database on startup.

The job record includes:
- The full request payload sent to OpenRouter
- The raw OpenRouter response
- The poll result (from the last status check)
- The local video path (after download)
- Timestamps: `created_at`, `updated_at`, `completed_at`
