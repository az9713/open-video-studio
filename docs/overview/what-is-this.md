# What is Open Video Studio?

Open Video Studio is a local web app for generating AI videos through [OpenRouter](https://openrouter.ai)'s video generation API. You run it on your own machine, it stores everything in a local SQLite database, and your OpenRouter API key never leaves your computer.

## The mental model

Think of it as a local production studio for AI video models. You pick a model, write a prompt (and optionally upload reference images), submit the job, and the app polls until the video is ready. Completed videos are saved to your local disk.

The app does seven things:

1. **Browse models** — fetch the current list of OpenRouter video models, see what each one supports (resolutions, aspect ratios, durations, frame conditioning).
2. **Generate videos** — submit generation jobs in three modes: text-to-video, image-to-video, and start+end-frame. Enhance rough prompts with a single click using an LLM.
3. **Track jobs** — every job is persisted in SQLite with its full request payload, status, and result. Jobs survive page reloads. Search, filter, and manage jobs in bulk.
4. **Browse the gallery** — preview and download completed videos. Organize jobs into projects.
5. **Compare outputs** — play 2–4 completed videos side-by-side to evaluate model quality.
6. **Enhance prompts** — rewrite a rough description into a detailed cinematic prompt using Claude Haiku via OpenRouter's chat completions API. See [Prompt enhancer](prompt-enhancer.md).
7. **Chain generations** — extract the last (or first) frame of a completed video and feed it directly into a new generation, enabling shot-by-shot narrative sequences. See [Frame chaining](frame-chaining.md).

## Architecture

Open Video Studio has two parts that work together:

```
Browser (React SPA)          Node.js backend (Express)
──────────────────           ──────────────────────────
  Generate tab       →  POST /api/jobs  →  OpenRouter API
  Jobs tab           →  GET  /api/jobs  →  SQLite
  Gallery tab        →  GET  /api/gallery
  Models tab         →  GET  /api/models/video
  Settings tab       →  PATCH /api/settings
```

The **backend** (`server/index.js`) is a local Express server that:
- stores settings, model metadata, jobs, assets, batches, prompts, presets, and projects in a single SQLite file at `.ovstudio/studio.sqlite`
- proxies generation requests to the OpenRouter video API
- calls OpenRouter's chat completions API for prompt enhancement
- polls OpenRouter for job status updates
- saves completed videos to `.ovstudio/outputs/` (configurable)
- serves the compiled React frontend as static files

The **frontend** (`src/main.tsx`) is a single-file React app that:
- talks exclusively to the local backend over `localhost`
- polls the backend's `/api/jobs/poll-active` endpoint on a configurable interval
- renders all five tabs: Generate, Jobs, Gallery, Models, Settings

The **OpenRouter client** (`server/openrouterClient.js`) is an isolated module that handles all outbound API calls. Keeping it isolated means OpenRouter API changes only affect one file.

## How it all fits together

When you click **Generate**:

1. The frontend POSTs to `/api/jobs` (or `/api/batches` for batch mode).
2. The backend validates the request, sanitizes parameters to match model capabilities, builds the OpenRouter payload, and calls `POST https://openrouter.ai/api/v1/videos`.
3. OpenRouter returns a job ID and an initial status.
4. The backend persists the job in SQLite and returns it to the frontend.
5. The frontend adds the job to the Jobs tab and starts polling.
6. Every N seconds (default 15), the frontend calls `/api/jobs/poll-active`, which polls OpenRouter for each active job and updates SQLite.
7. When a job reaches `completed` status, a **Download** button appears. Clicking it fetches the video from OpenRouter and saves it locally.

> **Note:** The app intentionally has no concept of users, authentication, teams, or cloud storage. It is designed to run on one machine for one person.

See [key concepts](key-concepts.md) for definitions of all terms.
