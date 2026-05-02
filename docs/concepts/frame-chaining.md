# Frame chaining

Frame chaining extracts a frame from a completed, downloaded video and uses it as the first frame of a new generation. This lets you build a continuous narrative sequence — each shot begins exactly where the previous one ended.

## The two buttons

Completed jobs that have a downloaded local file show two buttons in their actions row:

| Button | Extracts | Use case |
|--------|----------|----------|
| **↗ Chain** | Last frame | Continue the motion — the next generation picks up where this one ended |
| **↺ Reuse frame** | First frame | Re-run from the same starting image to get a different motion interpretation |

Both buttons are hidden on jobs that have not been downloaded. Download the video first (click **Save**), then chain from it.

## What happens when you click

1. The app shows "Extracting frame…" in the status bar.
2. The browser loads the video via `/api/jobs/:id/content`, seeks to the target timestamp, and captures the frame using the Canvas API — no server-side processing.
3. The extracted PNG is uploaded to `/api/assets/upload` and stored as a local asset.
4. The app navigates to the **Generate** tab with:
   - Mode set to **Image** (image-to-video)
   - The extracted frame pre-loaded in the First frame upload zone
   - Model set to the current form model (or the source job's model if none is selected)
5. Write a prompt describing what happens next and click **Generate**.

## Building a sequence

A typical chaining workflow:

1. Generate a landscape establishing shot with `google/veo-3.1`.
2. Download it. Click **↗ Chain**.
3. In the Generate tab, write "The camera pushes forward into the scene as a figure enters from the left."
4. Generate. Download. Chain again.
5. Repeat to build a multi-shot sequence.

Each generation is independent — the model sees only the first frame and the new prompt. For consistent subjects and style, keep the prompt style and model consistent across the chain.

## Technical detail

Frame extraction uses the browser's `<video>` and `<canvas>` APIs. The video is served from the same origin so no CORS configuration is needed. Extraction typically takes 200–800 ms depending on video length.

The last frame is captured at `duration - 0.05 seconds` (50 ms before the end). The first frame is captured at `0.001 seconds` rather than `0` — this ensures the browser's `seeked` event fires reliably even when the video is already at the start position.

See [Generation modes](generation-modes.md) for context on image-to-video generation. See the [Codebase tour](../architecture/codebase-tour.md) for the implementation details of `extractVideoFrame`.
