# Settings reference

All configurable settings, their defaults, and how they affect the app.

Configure settings via the **Settings** tab or `PATCH /api/settings`. Settings are stored in `.ovstudio/studio.sqlite`.

---

## `apiKey`

**Type:** string  
**Default:** `""` (empty)  
**UI label:** API key

Your OpenRouter API key. Required before syncing models or submitting jobs.

The key is stored in plaintext in the local SQLite database. Do not commit `.ovstudio/` to version control. See [Security](../../SECURITY.md).

To clear the key, click **Clear key** in the Settings tab, or send `PATCH /api/settings` with `{ "apiKey": "" }`.

---

## `outputDir`

**Type:** string (absolute path)  
**Default:** `.ovstudio/outputs/` (relative to the project root, resolved to an absolute path at startup)  
**UI label:** Output directory

The directory where downloaded videos are saved. The backend creates this directory if it doesn't exist.

Videos already downloaded to the old path are not moved when you change this setting.

---

## `pollIntervalSeconds`

**Type:** integer (seconds)  
**Default:** `15`  
**UI label:** Poll interval

How often the frontend polls the backend for job status updates while any jobs are active. The frontend enforces a minimum of 10 seconds regardless of this value.

Lower values mean faster status updates but more API calls to OpenRouter. The default of 15 seconds is a reasonable balance for most models.

---

## `timeoutMinutes`

**Type:** integer (minutes)  
**Default:** `30`  
**UI label:** Job timeout

How long the app continues polling a job before marking it as `timeout`. Generation that takes longer than this value results in a `timeout` status rather than continuing indefinitely.

Most models complete well within 10 minutes. The 30-minute default accounts for slower models and temporary OpenRouter delays.

---

## `autoDownload`

**Type:** boolean
**Default:** `false`
**UI label:** Auto-download completed videos

When enabled, the frontend automatically calls `POST /api/jobs/:id/download` for any job that transitions from an active status to `completed` during a poll cycle. The video saves to the output directory without requiring a manual Download click.

Disabled by default to avoid unexpected disk writes. Enable it in Settings → Local Files.

---

## `requireExpensiveConfirmation`

**Type:** boolean  
**Default:** `true`  
**UI label:** Confirm expensive jobs

When enabled, the frontend prompts for confirmation before submitting jobs on models where the estimated cost exceeds a threshold. This prevents accidental expensive submissions.

Set to `false` to disable the confirmation prompt for all jobs.

---

## Environment variables

**`PORT`**

Sets the backend server port. Default: `4317`.

```bash
PORT=8080 npm start
```

The frontend dev server always runs on `5173`. The backend port must be consistent between the server start command and any direct API calls.
