# Compare models

The Compare view plays 2–4 completed videos side-by-side so you can evaluate how different models handle the same prompt or parameters.

## Prerequisites

You need at least 2 completed jobs with downloaded or previewable videos. Use [batch mode](../concepts/batch-jobs.md) to generate the same prompt across multiple models simultaneously, or manually generate jobs one at a time.

## Select videos to compare

From the **Gallery** tab:

1. Find a completed video you want to include in the comparison.
2. Click the **Compare** button on that video's card. A checkbox or indicator appears showing it is selected.
3. Repeat for 1–3 more videos.

The Compare selection persists while you navigate between tabs.

## Open the Compare view

Once you have 2–4 videos selected, a **Compare** button or badge appears in the navigation. Click it to open the Compare view.

The view shows each selected video in a column with:
- An inline video player
- The model name
- The prompt
- Generation parameters (duration, resolution, aspect ratio)
- The job ID and creation time

## Playing videos

Videos play independently by default. To start playback, click play on each video. The current interface does not synchronize playback across players automatically — click play on each column manually if you want to watch them in parallel.

## What to look for

When comparing models on the same prompt:

- **Motion quality** — smoothness, coherence of movement, avoidance of flickering or artifacts
- **Prompt adherence** — how closely the output matches the text description
- **Temporal consistency** — whether subjects maintain consistent appearance across frames
- **Style and aesthetics** — color grading, cinematographic style, detail level

## Clearing the selection

To deselect a video, click the **Compare** button on its gallery card again. To clear all selections at once, use the **Clear** control in the Compare view header.

## Tips

- Use batch mode with the same prompt and parameters (except model) to get the most direct comparison.
- Download all videos before comparing — streaming from OpenRouter's temporary URLs may expire.
- Duplicate a job from the gallery before modifying the prompt if you want a baseline comparison.
