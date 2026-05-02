# Prompt enhancer

The prompt enhancer rewrites a rough description into a detailed, cinematic video generation prompt using an LLM. One click replaces "dog on beach" with something like "A golden retriever races along the shoreline at magic hour, wide tracking shot with shallow depth of field, warm backlit haze and soft ocean spray."

## How to use it

1. Type any prompt into the **Prompt** textarea in the Generate tab.
2. Click **✨ Enhance**.
3. The button shows `...` while the LLM processes (~1–2 seconds).
4. The textarea updates with the rewritten prompt.
5. Edit the result freely before generating.

The button is disabled when the textarea is empty or an enhancement is already in progress.

## What the LLM adds

The enhancer instructs the LLM to add:

- **Shot type** — close-up, wide shot, aerial, over-the-shoulder
- **Camera movement** — dolly, pan, handheld, static
- **Lighting quality** — golden hour, overcast, neon, candlelit
- **Mood and pacing** — slow-motion, time-lapse, kinetic, contemplative
- **Visual style** — cinematic, documentary, dreamlike

The result is kept under 120 words and returned as a plain prompt with no preamble or explanation.

## Model and cost

The enhancer defaults to `anthropic/claude-haiku-4-5` via OpenRouter. This model is fast (~1–2 seconds) and costs approximately $0.001 per enhancement. The model can be overridden per-request via the `POST /api/prompts/enhance` endpoint's optional `model` field — the UI always uses the default.

Enhancements require a saved OpenRouter API key. Without one, the button returns a `400` error.

## The backend endpoint

`POST /api/prompts/enhance` — see [API reference](../reference/api.md) for the full request and response schema.

## Limitations

- The result reflects the LLM's general knowledge of cinematography, not the specific capabilities of the selected video model. An enhanced prompt may describe features (e.g. a specific lens focal length) that the model ignores.
- Some video models respond better to concise prompts. If the enhanced prompt is too detailed, try editing it down before generating.
- The enhancer has no memory of previous generations — each call is independent.
