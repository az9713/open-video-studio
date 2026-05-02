# Generate your first video

A step-by-step walkthrough of the full generation workflow, from API key to downloaded video.

## Prerequisites

- Node 22 installed and `npm` available
- An OpenRouter API key with video credits
- The app installed (`npm install`) and built (`npm run build`)

## 1. Start the server

```bash
npm start
```

Open `http://127.0.0.1:4317` in your browser.

## 2. Configure your API key

1. Click **Settings** in the top navigation.
2. Paste your OpenRouter API key into the **API key** field.
3. Click **Save**.
4. Click **Test connection**.

You should see a message like: `Connection OK. 11 video models available.`

If you see an error, double-check the key in your OpenRouter dashboard.

## 3. Sync video models

1. Click **Models** in the top navigation.
2. Click **Sync models**.

The app loads the current model list. You can filter models by capability (text-to-video, image-to-video, audio support, resolution, aspect ratio) using the filters at the top of the Models tab.

## 4. Choose a model

For a first test, pick a model you are comfortable paying for. The Models tab shows pricing information. `google/veo-3.1-fast` and `bytedance/seedance-2.0-fast` are typically faster and cheaper than their full-quality counterparts.

## 5. Write a prompt

Click **Generate** in the navigation. Type a descriptive prompt. Good prompts are specific about the subject, action, setting, and visual style:

```
A wide shot of ocean waves crashing against rocky cliffs at golden hour,
cinematic handheld camera, shallow depth of field, mist in the air.
```

Vague prompts like "a nice beach" produce generic results. More detail gives the model more to work with.

## 6. Set generation parameters

**Duration:** Start with the model's default (usually 5–8 seconds). Longer duration costs more.

**Resolution:** `720p` is sufficient for testing. Use `1080p` for quality evaluations.

**Aspect ratio:** `16:9` for landscape, `9:16` for vertical/social media, `1:1` for square.

**Generate audio:** Enable if the model supports it and you want ambient sound. Not all models support this.

The dropdowns only show values supported by the selected model. If a value you enter is not supported, the backend automatically selects the closest match.

## 7. Submit the job

Click **Generate**. The app submits the job and switches to the **Jobs** tab. You will see the job appear with status `queued` or `processing`.

## 8. Wait for completion

The app polls automatically every 15 seconds. Most jobs complete in 1–5 minutes. The status updates to `completed` when the video is ready.

If a job fails, the error message from OpenRouter is shown in the job card. Common causes: unsupported parameter combination, insufficient credits, or temporary OpenRouter service issues.

## 9. Download and view the video

1. Click **Download** on the completed job.
2. The video saves to `.ovstudio/outputs/`. The filename includes the timestamp, model name, and job ID.
3. A video player appears inline. You can also open the file directly from your file system.

## 10. Browse the gallery

Click **Gallery** to see all completed videos with their prompts and settings. From the gallery you can:
- Play videos inline
- Download videos not yet saved locally
- Duplicate a job to re-run it with modified parameters

## Next steps

- **Enhance your prompt** — type a rough idea and click **✨ Enhance** to have Claude Haiku rewrite it with cinematic detail. See [Prompt enhancer](../concepts/prompt-enhancer.md).
- **Chain a sequence** — once you have a completed downloaded video, click **↗ Chain** on its job card to extract the last frame and start a new generation from it. See [Frame chaining](../concepts/frame-chaining.md).
- Try [image-to-video](../concepts/generation-modes.md) by uploading a first-frame image
- Run a [batch job](../concepts/batch-jobs.md) to compare the same prompt across multiple models
- Use the [Compare view](compare-models.md) to evaluate model quality side-by-side
