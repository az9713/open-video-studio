# Generation modes

Open Video Studio supports three generation modes. The mode determines which inputs are required and which OpenRouter API payload shape is used.

## Text to video

**Mode identifier:** `text`

Generate a video from a text prompt alone. This is the simplest mode and is supported by all models.

**Required inputs:**
- Prompt

**Optional inputs:**
- Duration
- Resolution
- Aspect ratio
- Size (for models that use explicit pixel dimensions)
- Generate audio (if the model supports it)
- Seed (if the model supports it)

**OpenRouter payload shape:**

```json
{
  "model": "google/veo-3.1",
  "prompt": "A cinematic shot of a golden retriever running across a beach at sunset.",
  "duration": 8,
  "resolution": "1080p",
  "aspect_ratio": "16:9",
  "generate_audio": true
}
```

## Image to video (first frame)

**Mode identifier:** `image`

Upload an image as the first frame, then let the model animate forward from it. The app uploads the image as an asset and sends it as a base64 data URL in the payload.

**Required inputs:**
- First-frame image (PNG, JPEG, or WebP)
- Prompt

**Optional inputs:** same as text-to-video

**Only available when:** the selected model lists `first_frame` in its `supported_frame_images` field. The form hides this mode for incompatible models.

**OpenRouter payload shape:**

```json
{
  "model": "google/veo-3.1",
  "prompt": "The subject slowly turns toward the camera as the background comes alive.",
  "duration": 8,
  "resolution": "1080p",
  "aspect_ratio": "16:9",
  "frame_images": [
    {
      "type": "image_url",
      "frame_type": "first_frame",
      "image_url": { "url": "data:image/png;base64,..." }
    }
  ]
}
```

## Start + end frame

**Mode identifier:** `start_end`

Upload both a first frame and a last frame. The model generates a video that transitions between them. This mode enables precise control over the beginning and end of the clip.

**Required inputs:**
- First-frame image
- Last-frame image
- Prompt

**Optional inputs:** same as text-to-video (audio generation is not available in this mode)

**Only available when:** the selected model lists both `first_frame` and `last_frame` in its `supported_frame_images` field. As of 2025, Kling (`kwaivgi/kling-video-o1`) is one of the few models that supports both.

**OpenRouter payload shape:**

```json
{
  "model": "kwaivgi/kling-video-o1",
  "prompt": "Smooth cinematic motion from the first image to the final image.",
  "duration": 5,
  "resolution": "720p",
  "aspect_ratio": "16:9",
  "frame_images": [
    {
      "type": "image_url",
      "frame_type": "first_frame",
      "image_url": { "url": "data:image/png;base64,..." }
    },
    {
      "type": "image_url",
      "frame_type": "last_frame",
      "image_url": { "url": "data:image/png;base64,..." }
    }
  ]
}
```

## Capability-aware controls

The Generate form only shows controls that the selected model supports:

- Duration, resolution, and aspect ratio dropdowns are populated from the model's `supported_durations`, `supported_resolutions`, and `supported_aspect_ratios` fields.
- If you request a value that the model doesn't support exactly, the backend automatically selects the closest supported value.
- The **Image to video** and **Start + end frame** mode buttons are only enabled for compatible models.
- The **Generate audio** toggle only appears for models with `generate_audio: true`.
- The **Seed** field only appears for models with `seed: true`.

## Image upload limits

Uploaded frame images are stored as base64 data URLs and included in the API payload. Keep source images under a few megabytes. Very large images increase payload size and may be rejected by OpenRouter.

The upload endpoint accepts: `image/png`, `image/jpeg`, `image/webp`.
