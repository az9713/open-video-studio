# Quickstart

Generate your first AI video in under 10 minutes.

## 1. Install dependencies

```bash
npm install
```

## 2. Build the frontend

```bash
npm run build
```

This compiles the React app into `dist/`. The backend serves these files.

## 3. Start the server

```bash
npm start
```

Expected output:

```
Open Video Studio API listening on http://127.0.0.1:4317
```

## 4. Open the app

Navigate to:

```
http://127.0.0.1:4317
```

You should see the Open Video Studio interface with five tabs: Generate, Jobs, Gallery, Models, and Settings.

## 5. Save your OpenRouter API key

1. Click the **Settings** tab.
2. Paste your OpenRouter API key into the **API key** field.
3. Click **Save**.
4. Click **Test connection** to verify the key works. A success message shows how many video models are available.

## 6. Sync video models

1. Click the **Models** tab.
2. Click **Sync models**.

The app fetches the current model list from OpenRouter and caches it locally. You should see models like `google/veo-3.1`, `bytedance/seedance-2.0`, `kwaivgi/kling-video-o1`, and others.

You only need to sync models when OpenRouter adds new models or you want the latest capability metadata.

## 7. Generate a video

1. Click the **Generate** tab.
2. Make sure **Mode** is set to **Text to video**.
3. Select a model from the **Model** dropdown (e.g. `google/veo-3.1`).
4. Type a prompt, for example:

   ```
   A golden retriever running across a beach at sunset, cinematic slow motion.
   ```

5. Choose a duration, resolution, and aspect ratio from the dropdowns. Only values supported by the selected model are shown.
6. Click **Generate**.

The app submits the job and switches to the **Jobs** tab automatically.

## 8. Wait for the job to complete

The Jobs tab shows the job with its current status (`queued` or `processing`). The app polls OpenRouter automatically every 15 seconds. Generation typically takes 1–5 minutes depending on the model.

When the status changes to `completed`, a **Download** button appears.

## 9. Download and preview the video

1. Click **Download** on the completed job.
2. The video is saved to `.ovstudio/outputs/` and a preview player appears.
3. Switch to the **Gallery** tab to see all completed videos.

---

## Development mode

For active development with hot-reload:

```bash
npm run dev
```

This starts both the frontend dev server (Vite, port 5173) and the backend (port 4317) concurrently.

Open:

```
http://127.0.0.1:5173
```

Changes to `src/main.tsx` or `src/styles.css` reload instantly. Backend changes (`server/`) restart the Node process automatically via `--watch`.

---

## Next steps

- [Generation modes](../concepts/generation-modes.md) — image-to-video and start+end-frame
- [Batch jobs](../concepts/batch-jobs.md) — run the same prompt across multiple models
- [Compare models](../guides/compare-models.md) — side-by-side video comparison
