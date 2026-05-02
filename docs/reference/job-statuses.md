# Job statuses

Every status a job can have, what it means, and what actions are available.

## Status values

| Status | Type | Description |
|--------|------|-------------|
| `draft` | local | Job created locally (by duplicating) but not yet submitted to OpenRouter. |
| `submitting` | active | Job is being submitted to the OpenRouter API. |
| `queued` | active | OpenRouter has accepted the job and it is waiting to be processed. Mapped from OpenRouter's `pending` status. |
| `processing` | active | OpenRouter is actively generating the video. Mapped from OpenRouter's `in_progress` status. |
| `completed` | terminal | Generation succeeded. The video is available for preview and download. |
| `failed` | terminal | Generation failed. The `error` field contains the reason. |
| `cancelled` | terminal | The job was cancelled by OpenRouter. |
| `expired` | terminal | OpenRouter's job record expired before the video was retrieved. |
| `timeout` | terminal | The app stopped polling after exceeding `timeoutMinutes`. The job may still be processing at OpenRouter. |
| `unknown` | — | An unrecognized status was returned by OpenRouter. |

## Terminal vs. active

**Active** statuses (`submitting`, `queued`, `processing`) are polled automatically. The app calls `POST /api/jobs/poll-active` on the configured interval while any active jobs exist.

**Terminal** statuses (`completed`, `failed`, `cancelled`, `expired`, `timeout`) are never polled again. The job record is final.

## Available actions per status

| Status | Poll | Download | Retry | Duplicate | Delete |
|--------|------|----------|-------|-----------|--------|
| `draft` | — | — | — | Yes | Yes |
| `submitting` | — | — | — | Yes | Yes |
| `queued` | Yes | — | — | Yes | Yes |
| `processing` | Yes | — | — | Yes | Yes |
| `completed` | — | Yes | Yes | Yes | Yes |
| `failed` | — | — | Yes | Yes | Yes |
| `cancelled` | — | — | Yes | Yes | Yes |
| `expired` | — | — | Yes | Yes | Yes |
| `timeout` | Yes | — | Yes | Yes | Yes |

> **Note:** `timeout` jobs can be polled manually in case the video completed after the local timeout. If it has completed at OpenRouter, polling will update the status to `completed`.

## Status mapping from OpenRouter

OpenRouter uses different status names than the app displays:

| OpenRouter status | App status |
|-------------------|------------|
| `pending` | `queued` |
| `in_progress` | `processing` |
| `completed` | `completed` |
| `failed` | `failed` |
| `cancelled` | `cancelled` |
| `expired` | `expired` |

Any other value is stored as-is and displayed as `unknown`.

## Draft jobs

Drafts are created by the **Duplicate** action. A draft job has the same mode, model, prompt, and payload as the original. Duplicate loads it into the Generate form so you can modify it before submitting.

A draft's local ID uses the prefix `draft_` instead of `job_`.
