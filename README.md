# Open Video Studio

A local-first studio for generating and comparing AI videos through OpenRouter video models.

## What Works

- Save an OpenRouter API key locally.
- Sync video model metadata from OpenRouter.
- Generate text-to-video, image-to-video, and start+end-frame jobs.
- Persist jobs, prompts, payloads, model settings, and statuses in SQLite.
- Poll async jobs and save completed videos to a local output directory.
- Browse jobs, gallery items, and compare 2–4 completed local videos.
- Submit controlled batches with up to 3 selected models and up to 3 videos per model.
- **Enhance prompts** with LLM rewriting via OpenRouter chat completions (Claude Haiku).
- **Chain generations** — extract the last or first frame of a completed video and use it as the start frame of a new generation.
- Search and filter the Jobs list by prompt, model, status, or project.
- Drag-and-drop or paste images into frame upload zones.
- Bulk select, download, and delete jobs.
- View OpenRouter credit balance in Settings.
- Auto-download completed videos on poll.
- Track actual spend by model in Settings.
- Prompt history with favorites.
- Save and load model presets.
- Organize jobs into projects/folders.

## Run Locally

```bash
npm install
npm run build
npm start
```

Open:

```text
http://127.0.0.1:4317
```

For development with Vite and the local API:

```bash
npm run dev
```

Then open:

```text
http://127.0.0.1:5173
```

## Local Data

Runtime data is stored under `.ovstudio/`:

- `studio.sqlite` for settings, model cache, jobs, batches, assets, prompt history, presets, and projects
- `assets/` for uploaded frame images
- `outputs/` for downloaded videos unless changed in Settings

The app is designed for local use. Do not host it publicly with a saved API key.

## API Surface

The local backend exposes:

- `GET /api/settings`
- `PATCH /api/settings`
- `POST /api/settings/test`
- `GET /api/models/video`
- `POST /api/models/sync`
- `POST /api/assets/upload`
- `POST /api/jobs`
- `POST /api/batches`
- `GET /api/jobs`
- `GET /api/jobs/:id`
- `POST /api/jobs/:id/poll`
- `POST /api/jobs/poll-active`
- `POST /api/jobs/:id/download`
- `POST /api/jobs/:id/retry`
- `POST /api/jobs/:id/duplicate`
- `PATCH /api/jobs/:id/project`
- `DELETE /api/jobs/:id`
- `GET /api/gallery`
- `GET /api/account`
- `GET /api/stats/spend`
- `POST /api/prompts/enhance`
- `GET /api/prompts`
- `POST /api/prompts/use`
- `PATCH /api/prompts/:id/favorite`
- `DELETE /api/prompts/:id`
- `GET /api/presets`
- `POST /api/presets`
- `DELETE /api/presets/:id`
- `GET /api/projects`
- `POST /api/projects`
- `DELETE /api/projects/:id`

## Notes

Node 22's built-in SQLite module is used to avoid a native SQLite dependency. It may print an experimental warning depending on the installed Node build.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

See [SECURITY.md](SECURITY.md). This app stores API keys locally and should not be hosted publicly with a saved key.

## License

MIT. See [LICENSE](LICENSE).
