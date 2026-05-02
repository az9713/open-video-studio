# Key concepts

Every term used across the Open Video Studio docs, in one place.

---

**API key** — Your OpenRouter API key, stored in `.ovstudio/studio.sqlite`.

**Auto-download** — A setting that, when enabled, automatically downloads completed videos to the output directory as soon as a poll cycle detects them as `completed`. No manual Download click required. Toggle in Settings → Local Files. Required before any model sync or video generation. See [Settings reference](../reference/settings.md).

**Asset** — An uploaded image stored locally in `.ovstudio/assets/`. Assets are created when you upload a first-frame or last-frame image in the Generate form. Each asset has a unique ID (`asset_<hex>`) and is referenced by jobs that use it.

**Aspect ratio** — The width-to-height ratio of the generated video, e.g. `16:9` (landscape), `9:16` (vertical), `1:1` (square). Available aspect ratios depend on the selected model.

**Batch** — A group of related jobs that share the same prompt but run across multiple models and/or produce multiple copies per model. A batch can include up to 3 models and up to 3 videos per model (9 jobs maximum). See [Batch jobs](../concepts/batch-jobs.md).

**Batch index** — The position of a job within a batch (1, 2, 3, ...). Used to identify individual jobs in the Jobs tab when they were submitted together.

**Content URL** — The local URL the frontend uses to play or preview a completed video.

**Credit balance** — Your remaining OpenRouter account credits, shown in the Settings tab. Fetched from `GET /api/v1/auth/key` when the app loads. Requires a saved API key. For downloaded videos this is `/api/jobs/:id/content`; for videos not yet downloaded it proxies from OpenRouter.

**Draft** — A job that was created locally (e.g. by duplicating an existing job) but has not been submitted to OpenRouter yet. Draft jobs have no OpenRouter job ID. Status: `draft`.

**Duration** — The length of the generated video in seconds, e.g. `5`, `8`, `10`. Available durations depend on the selected model.

**First frame** — An image uploaded as the starting frame of an image-to-video or start+end-frame generation.

**Frame chaining** — Extracting a frame from a completed, downloaded video and using it as the first frame of a new generation. The "↗ Chain" button on job cards extracts the last frame; "↺ Reuse frame" extracts the first. See [Frame chaining](../concepts/frame-chaining.md). The model animates forward from this image.

**Frame conditioning** — Using uploaded images to guide the start and/or end of a generated video. Also called image-to-video or image conditioning. Requires a model that supports `first_frame` and/or `last_frame` in its `supported_frame_images` metadata.

**Gallery** — The **Gallery** tab, which shows all completed jobs with video previews, prompt details, and download/duplicate controls.

**Generation ID** — An identifier returned by OpenRouter alongside the job ID, used for billing attribution.

**Generation mode** — One of three modes for video generation: `text` (text-to-video), `image` (image-to-video), or `start_end` (start+end-frame). The selected mode determines which form fields are shown and which models are compatible. See [Generation modes](../concepts/generation-modes.md).

**Job** — A single video generation request. A job has a unique local ID (`job_<hex>`), an OpenRouter job ID, a generation mode, a model, a prompt, a payload, and a status. Jobs are persisted in SQLite and survive restarts. See [Job lifecycle](../concepts/job-lifecycle.md).

**Job ID (local)** — The app's internal identifier for a job, in the form `job_<18 hex characters>`. This is separate from the OpenRouter job ID.

**Job ID (OpenRouter)** — The identifier returned by OpenRouter when a job is submitted. Used to poll for status and download the result.

**Last frame** — An image uploaded as the final frame of a start+end-frame generation. The model transitions from the first frame to this image.

**Model preset** — A named set of generation parameters (model, duration, resolution, aspect ratio, size, audio, seed) saved locally. Load a preset in the Generate form controls panel to fill all fields in one click. Stored in the `presets` table in SQLite.

**Model** — An OpenRouter video generation model, e.g. `google/veo-3.1` or `bytedance/seedance-2.0`. Each model has a set of supported durations, resolutions, aspect ratios, frame image types, and pricing. The **Models** tab shows the full current list.

**Model cache** — The locally stored copy of OpenRouter's model metadata. Updated by clicking **Sync models** in the Models or Settings tab. Stored in the `models_cache` table in SQLite.

**OpenRouter** — The AI API gateway that provides access to multiple video generation models under a single API key. Open Video Studio uses OpenRouter's video generation endpoints exclusively.

**Output directory** — The local directory where completed videos are saved after download. Defaults to `.ovstudio/outputs/`. Configurable in Settings.

**Payload** — The exact JSON body sent to OpenRouter's video generation API. Stored with each job so you can see exactly what parameters were used.

**Poll** — The process of checking OpenRouter's API for an update on a job's status.

**Project** — An optional label assigned to jobs for organization. Jobs can be filtered by project in the Jobs and Gallery tabs. A colored badge appears on each job card. Stored in the `projects` table in SQLite.

**Prompt enhancer** — A feature that rewrites a rough prompt into a detailed cinematic video generation prompt using an LLM (Claude Haiku via OpenRouter). Accessed via the "✨ Enhance" button in the Generate form. See [Prompt enhancer](../concepts/prompt-enhancer.md).

**Prompt history** — A persistent list of prompts used in previous generations, stored in the `prompts` table in SQLite. Accessed via the "History (N)" button below the prompt textarea. Prompts can be starred as favorites (pinned to the top) or deleted. The app polls automatically every N seconds (default 15) while any jobs are active. You can also manually poll a single job from the Jobs tab.

**Poll interval** — How often (in seconds) the app polls OpenRouter for updates on active jobs. Default: 15 seconds. Configurable in Settings.

**Resolution** — The vertical resolution of the generated video, e.g. `720p`, `1080p`, `4K`. Available resolutions depend on the selected model.

**Seed** — An optional integer that makes generation deterministic. When supported by the model, using the same seed with the same prompt and settings should produce similar output. Not all models support seeds.

**Size** — An explicit pixel dimension string, e.g. `1280x720`. Some models use `size` instead of (or in addition to) separate `resolution` and `aspect_ratio` fields. The backend reconciles these automatically.

**Status** — The current state of a job. See [Job statuses](../reference/job-statuses.md) for the full list.

**Timeout** — The maximum time (in minutes) the app will poll a job before marking it as `timeout`. Default: 30 minutes. Configurable in Settings.

**Spend tracking** — A breakdown of actual costs incurred by completed jobs, aggregated from the `usage.cost` field in poll results. Shown in Settings as a total and per-model breakdown. Only jobs that returned cost data are included.

**`.ovstudio/`** — The local data directory created at the project root when the app first starts. Contains `studio.sqlite`, `assets/`, and `outputs/`. See [Manage local data](../guides/manage-local-data.md).
