# Parameter resolution

Video models have strict capability constraints: a given model may only support specific durations, resolutions, aspect ratios, and sizes. When a user selects values that don't exactly match a model's capabilities, the app snaps them to the closest supported value rather than rejecting the request.

This snapping logic runs in **two places**:

- **Frontend** — for immediate UI feedback: populates dropdowns, updates cost estimates, and shows per-model effective settings in batch mode.
- **Backend** — as a safety gate: re-applies the same snapping before building the OpenRouter payload, regardless of what the client sent.

This duplication is intentional. The frontend snaps for UX; the backend snaps for correctness. The client is never trusted to have applied the snapping correctly.

---

## Frontend functions (`src/main.tsx`)

### `sanitizeFormForCapabilities(form, models)` — line 1209

Called on every `models` or `form.model` change via `useEffect`. Re-snaps the form's duration, resolution, aspect ratio, and size to values the selected model (or intersection of selected models in batch mode) actually supports.

Returns the original `form` reference unchanged if nothing would change (via `shallowEqualForm`) — this avoids unnecessary re-renders.

**Batch mode:** computes the *intersection* of supported values across all selected models. Only values every selected model supports appear in the dropdowns.

### `intersectModelValues(modelList, key)` — line 1238

Given a list of models and a capability key (e.g. `'supported_durations'`), returns the intersection of all models' supported values. Models with an empty array for that key are excluded from the intersection (treated as "supports any").

Values are sorted with `numericAwareSort` — so `5, 8, 10` sorts numerically, not lexicographically.

### `getEffectiveModelValue(model, key, requestedValue)` — line 1311

Returns the best supported value for a given request:

1. If the requested value is in the supported list, return it exactly.
2. If the requested value is a number, return the closest supported number by absolute difference.
3. Otherwise, return the first supported value.
4. If the supported list is empty, return the requested value unchanged (no constraint).

### `getEffectiveSize(model, requestedSize, aspectRatio, resolution)` — line 1324

Size strings (e.g. `1280x720`) are validated against the current aspect ratio and resolution before selecting the closest match. A size that doesn't match the current aspect ratio or resolution is treated as incompatible and replaced.

### `sizeMatchesSettings(size, aspectRatio, resolution)` — line 1346

Returns `true` if `size` is compatible with both `aspectRatio` and `resolution`. Used to filter the size dropdown to only show compatible options.

- `sizeMatchesAspect` — checks `width × aspectHeight === height × aspectWidth` using integer cross-multiplication (avoids float comparison errors).
- `sizeMatchesResolution` — checks that the shorter side of the size equals the resolution's pixel count (e.g. `1280x720` has a shorter side of 720, matching `720p`).

---

## Backend functions (`server/index.js`)

The backend mirrors the frontend logic with identical semantics. The implementations differ slightly (JavaScript vs TypeScript, some helper naming) but produce the same outputs.

### `sanitizeBodyForModel(body)` — line 123

Entry point called inside `submitJob` before any database write. Validates frame conditioning support first (throws `400` if the model doesn't support the requested mode), then snaps duration, resolution, aspect ratio, size, audio, and seed.

```js
next.duration    = getEffectiveModelValue(model.supported_durations,    next.duration);
next.resolution  = getEffectiveModelValue(model.supported_resolutions,  next.resolution);
next.aspectRatio = getEffectiveModelValue(model.supported_aspect_ratios, next.aspectRatio);
next.size        = getEffectiveSize(model.supported_sizes, next.size, next.aspectRatio, next.resolution);
```

Fields not supported by the model are cleared: `generateAudio` → `false` if `!model.generate_audio`; `seed` deleted if `!model.seed`.

### `getEffectiveModelValue(supportedValues, requestedValue)` — line 154

Same algorithm as the frontend: exact match → closest numeric → first value → passthrough if no constraints.

### `getEffectiveSize(supportedSizes, requestedSize, aspectRatio, resolution)` — line 174

Filters the supported sizes by compatibility with `aspectRatio` and `resolution` first, then applies the same closest-match logic as the frontend.

---

## Frontend vs. backend comparison

| Concern | Frontend | Backend |
|---------|----------|---------|
| When it runs | On model change, form update | On every `POST /api/jobs` or `/api/batches` |
| Purpose | Update UI controls, compute cost estimate | Validate and build the final OpenRouter payload |
| Source of truth | `VideoModel.supported_*` from cached model list | Same fields from `listModels()` in SQLite |
| On mismatch | Snaps silently, shows adjusted values in batch UI | Snaps silently, stores actual snapped value in `payload_json` |
| Hard failure | None — always resolves | `400` if model doesn't support the requested frame mode |

---

## Why values can differ between form and payload

When you look at a job's stored `payload` and compare it to what you entered in the form, the values may differ. This happens when:

1. You changed the model after entering values and the new model has different constraints.
2. You submitted a batch with different models — each model gets its own effective settings in the payload.
3. The model cache was stale at submit time and the cached capabilities didn't match what OpenRouter expected.

The stored `payload` is always what was actually sent to OpenRouter. It is the authoritative record of what was requested.

---

## The size / resolution / aspect ratio triangle

Some models use `resolution` + `aspect_ratio` (e.g. `1080p` + `16:9`). Others use an explicit `size` string (e.g. `1920x1080`). Some use both.

The backend's `buildPayload` (`index.js:84-121`) passes all three to OpenRouter when present. OpenRouter ignores fields it doesn't use for a given model.

The size compatibility checks exist to keep the three fields consistent: a `1920x1080` size with a `9:16` aspect ratio is contradictory and should not be sent. `sizeMatchesSettings` enforces this consistency by treating incompatible combinations as absent.
