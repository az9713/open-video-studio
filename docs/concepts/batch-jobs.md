# Batch jobs

Batch mode submits the same prompt to multiple models in a single action. Use it when you want to compare how different models handle the same prompt without submitting each job manually.

## What a batch is

A batch groups up to 9 jobs:
- Up to **3 models**
- Up to **3 videos per model**

All jobs in a batch share the same prompt, mode, and generation parameters. Each job is submitted to OpenRouter independently and tracked individually.

## Enabling batch mode

In the **Generate** tab, toggle the **Batch** switch. The model selector changes to a multi-select that lets you pick up to 3 models. A **Videos per model** counter (1–3) appears below.

All selected models must support the chosen generation mode. If any selected model is incompatible (e.g. a model that doesn't support `first_frame` when mode is `image`), the form shows an error before submission.

## Cost estimation

Before submitting, the form shows a cost estimate table. For each selected model, it displays:

| Column | Description |
|--------|-------------|
| Model | The model ID |
| Videos | The number of videos for this model |
| Duration | Effective duration (may differ from your input if the model doesn't support that value exactly) |
| Resolution | Effective resolution |
| Aspect ratio | Effective aspect ratio |
| Size | Effective size (for models that use pixel dimensions) |
| Estimated cost | Cost per video and total for this model |
| Adjustments | Any parameters that were automatically snapped to the model's nearest supported value |

When the backend sanitizes parameters per-model, the effective values may differ from what you entered. The cost estimate reflects the actual values that will be sent.

> **Note:** Cost estimates are based on OpenRouter's pricing metadata and may not match the exact billed amount. Models with `unknown` confidence in their pricing return `—` in the cost column.

## Batch submission

When you click **Generate** in batch mode:

1. The frontend calls `POST /api/batches` with the prompt, mode, model list, videos-per-model count, per-model effective settings, and an optional `projectId` if a project is selected in the Generate form.
2. The backend creates a `batch` record in SQLite, then submits each job individually to OpenRouter.
3. Each job is linked to the batch via `batch_id` and a `batch_index` (1, 2, 3, ...).
4. The backend returns a batch status of `submitted`, `partial` (some jobs failed), or `failed` (all jobs failed).
5. The frontend switches to the **Jobs** tab showing all submitted jobs.

## Tracking batch jobs

In the **Jobs** tab, batch jobs show their batch ID and batch index. You can manage each job individually — poll, download, retry, or delete.

There is no separate "batch view" in the current version. All batch jobs appear in the main job list.

## Limitations

- Maximum 3 models per batch.
- Maximum 3 videos per model (9 total jobs).
- All jobs in a batch use the same prompt, mode, and generation parameters (except per-model capability adjustments).
- Batch jobs cannot be re-submitted as a group after the initial submission. Retry or duplicate jobs individually.
