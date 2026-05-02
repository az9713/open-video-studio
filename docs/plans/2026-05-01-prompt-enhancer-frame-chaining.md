# Prompt Enhancer + Frame Chaining Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add two content-creation features — an LLM-powered prompt enhancer and a one-click frame chaining tool that turns the last frame of a completed video into the first frame of a new generation.

**Architecture:** Prompt Enhancer adds one new function to `openrouterClient.js`, one endpoint to `index.js`, and one button + loading state to the Generate form in `main.tsx`. Frame Chaining is entirely frontend: it uses the browser's `<video>` + `<canvas>` API to extract a frame, posts it to the existing `/api/assets/upload` endpoint, and navigates to the Generate tab with the form pre-populated.

**Tech Stack:** Node 22 + Express 5, React 19 + TypeScript, OpenRouter chat completions API, browser Canvas API

**No test framework.** Verification is via `npm run dev` + browser at `http://127.0.0.1:5173`.

---

## Critical files

| File | Role |
|------|------|
| `server/openrouterClient.js` | Add `enhancePrompt` — the only outbound call for the enhancer |
| `server/index.js` | Add `POST /api/prompts/enhance` endpoint |
| `src/main.tsx` | All UI changes for both features |
| `src/styles.css` | Loading shimmer on Enhance button |

## Existing patterns to reuse

- `buildHeaders(apiKey)` — `openrouterClient.js:3` — adds auth + title headers
- `parseJsonResponse(response)` — `openrouterClient.js:13` — handles OpenRouter errors
- `requireApiKey()` — `index.js:29` — throws 400 if no key saved
- `api.request<T>(url, options)` — `main.tsx:122` — typed fetch wrapper
- `uploadFrame(file, frame)` — `main.tsx:458` — uploads a File to `/api/assets/upload` and sets `form.firstFrame`/`form.lastFrame`
- `setForm(...)` + `setTab('generate')` — used by `duplicateJob` — same pattern for chaining

---

## Task 1: Prompt Enhancer — backend

**Files:**
- Modify: `server/openrouterClient.js`
- Modify: `server/index.js`

### Step 1: Add `enhancePrompt` to `server/openrouterClient.js`

Add this function before `module.exports`:

```js
const ENHANCE_SYSTEM_PROMPT = `You are a professional cinematographer writing AI video generation prompts.
Transform the user's rough description into a vivid, cinematic prompt.
Add: specific shot type (close-up, wide, aerial), camera movement (dolly, pan, handheld), lighting quality, mood, and pacing.
Keep the result under 120 words. Return only the enhanced prompt — no explanation, no preamble, no quotes.`;

async function enhancePrompt(apiKey, text, model = 'anthropic/claude-haiku-4-5') {
  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: ENHANCE_SYSTEM_PROMPT },
        { role: 'user', content: text }
      ],
      max_tokens: 250,
      temperature: 0.7
    })
  });
  const result = await parseJsonResponse(response);
  return result.choices?.[0]?.message?.content?.trim() || text;
}
```

Add `enhancePrompt` to `module.exports`.

### Step 2: Add `POST /api/prompts/enhance` to `server/index.js`

Import `enhancePrompt` in the destructured require at the top:
```js
const { listVideoModels, createVideoJob, pollVideoJob, downloadVideo, getAccountInfo, enhancePrompt } = require('./openrouterClient');
```

Add the endpoint after the `/api/prompts/use` endpoint:
```js
app.post('/api/prompts/enhance', async (req, res, next) => {
  try {
    const { text, model } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'text is required.' });
    const apiKey = requireApiKey();
    const enhanced = await enhancePrompt(apiKey, text.trim(), model);
    res.json({ enhanced });
  } catch (error) {
    next(error);
  }
});
```

### Step 3: Verify the endpoint

Start the server and test:
```bash
cd "C:\Users\simon\Downloads\collections\onchain_collection\open_video_studio_onchain"
node server/index.js
```

In a second terminal (with a real API key saved):
```bash
curl -s -X POST http://127.0.0.1:4317/api/prompts/enhance \
  -H "Content-Type: application/json" \
  -d "{\"text\": \"dog on beach\"}" | node -e "process.stdin.resume(); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>console.log(JSON.parse(d)))"
```

Expected: `{ enhanced: "A golden retriever gallops along the shoreline at magic hour..." }`

Without an API key: Expected `400 { error: "OpenRouter API key is not configured." }`

### Step 4: Commit

```bash
git add server/openrouterClient.js server/index.js
git commit -m "feat: add prompt enhancer via OpenRouter chat completions"
```

---

## Task 2: Prompt Enhancer — frontend

**Files:**
- Modify: `src/main.tsx`
- Modify: `src/styles.css`

### Step 1: Add `enhancing` state and `enhanceCurrentPrompt` function to `App`

Add state after `busy`:
```tsx
const [enhancing, setEnhancing] = React.useState(false);
```

Add function after `recordPromptUse`:
```tsx
async function enhanceCurrentPrompt() {
  if (!form.prompt.trim()) return;
  setEnhancing(true);
  try {
    const result = await api.request<{ enhanced: string }>('/api/prompts/enhance', {
      method: 'POST',
      body: JSON.stringify({ text: form.prompt })
    });
    setForm(current => ({ ...current, prompt: result.enhanced }));
    setMessage('Prompt enhanced.');
  } catch (error) {
    setMessage(getError(error));
  } finally {
    setEnhancing(false);
  }
}
```

### Step 2: Pass `enhancing` and `onEnhancePrompt` to `GenerateView`

In the `<GenerateView>` JSX call in `App`, add:
```tsx
enhancing={enhancing}
onEnhancePrompt={enhanceCurrentPrompt}
```

### Step 3: Update `GenerateView` props and add the Enhance button

Add to the `GenerateView` props type:
```tsx
enhancing: boolean;
onEnhancePrompt: () => void;
```

Add to the destructured parameters of `GenerateView`.

In the `GenerateView` JSX, find the prompt `<label>` / `<textarea>` block. Add a toolbar row between `<h2>Prompt</h2>` and the textarea — or replace the existing `panel-toolbar` div to include the button:

```tsx
<div className="panel-toolbar">
  <h2>Prompt</h2>
  <div className="prompt-actions">
    <button
      className={`secondary enhance-btn ${enhancing ? 'loading' : ''}`}
      onClick={onEnhancePrompt}
      disabled={enhancing || !form.prompt.trim()}
      title="Rewrite prompt with cinematic detail using AI"
    >
      {enhancing ? '...' : '✨ Enhance'}
    </button>
    <button className="secondary" onClick={onClear} disabled={busy}>
      Clear
    </button>
  </div>
</div>
```

### Step 4: Add CSS to `src/styles.css`

```css
.prompt-actions { display: flex; gap: 6px; align-items: center; }
.enhance-btn { font-size: 13px; }
.enhance-btn.loading { opacity: 0.6; cursor: wait; }
```

### Step 5: Verify in browser

```bash
npm run dev
```

Open `http://127.0.0.1:5173`. With an API key saved:
1. Type "dog on beach" in the prompt textarea.
2. Click "✨ Enhance".
3. Button shows "..." while loading.
4. Textarea updates with a rich cinematic prompt.
5. Without any text, the button is disabled.

Without an API key: button stays active but shows the error message from the backend.

### Step 6: Commit

```bash
git add src/main.tsx src/styles.css
git commit -m "feat: enhance prompt button with LLM rewrite"
```

---

## Task 3: Frame Chaining — frame extractor utility

**Files:**
- Modify: `src/main.tsx` (add `extractVideoFrame` pure function near the bottom utility functions)

### Step 1: Add the `extractVideoFrame` utility function

Add near the other pure utility functions (around line 1640, near `buildFrameImages`):

```tsx
function extractVideoFrame(videoSrc: string, frameType: 'first_frame' | 'last_frame'): Promise<File> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';

    video.addEventListener('error', () => reject(new Error('Failed to load video for frame extraction.')));

    video.addEventListener('loadedmetadata', () => {
      video.currentTime = frameType === 'last_frame'
        ? Math.max(0, video.duration - 0.05)
        : 0;
    });

    video.addEventListener('seeked', () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas context unavailable.'));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => {
          if (!blob) return reject(new Error('Failed to capture frame.'));
          const fileName = frameType === 'last_frame' ? 'last-frame.png' : 'first-frame.png';
          resolve(new File([blob], fileName, { type: 'image/png' }));
        }, 'image/png');
      } catch (error) {
        reject(error);
      }
    }, { once: true });

    video.src = videoSrc;
  });
}
```

### Step 2: Verify the function compiles

```bash
npm run build 2>&1 | head -20
```

Expected: clean build, `✓ built in X.XXs`

---

## Task 4: Frame Chaining — App handler + JobCard button

**Files:**
- Modify: `src/main.tsx`

### Step 1: Add `chainFromJob` handler to `App`

Add after the `duplicateJob` function (around line 510):

```tsx
async function chainFromJob(job: Job, frameType: 'first_frame' | 'last_frame') {
  if (!job.localVideoPath) {
    setMessage('Download the video first before chaining.');
    return;
  }
  setMessage('Extracting frame…');
  try {
    const videoSrc = `/api/jobs/${job.id}/content`;
    const file = await extractVideoFrame(videoSrc, frameType);
    // Reuse existing uploadFrame which posts to /api/assets/upload
    await uploadFrame(file, frameType === 'first_frame' ? 'firstFrame' : 'lastFrame');
    setForm(current => ({
      ...current,
      mode: 'image',
      model: current.model || job.model
    }));
    setTab('generate');
    setMessage(`${frameType === 'last_frame' ? 'Last' : 'First'} frame loaded — ready to chain.`);
  } catch (error) {
    setMessage(getError(error));
  }
}
```

### Step 2: Pass `onChainFrom` to `JobsView`, `GalleryView`, and `JobCard`

In the `<JobsView>` and `<GalleryView>` JSX calls in `App`, add:
```tsx
onChainFrom={chainFromJob}
```

Update both view function signatures to accept and thread `onChainFrom` down to `<JobCard>`.

### Step 3: Add the Chain button to `JobCard`

Add `onChainFrom?: (job: Job, frameType: 'first_frame' | 'last_frame') => void` to the `JobCard` props type.

In the `JobCard` actions div, after the existing "Save" button (only show when job is completed AND has a local file):

```tsx
{job.status === 'completed' && job.localVideoPath && onChainFrom && (
  <button
    className="secondary"
    onClick={() => onChainFrom(job, 'last_frame')}
    title="Extract last frame and start a new generation from it"
  >
    ↗ Chain
  </button>
)}
```

### Step 4: Verify in browser

```bash
npm run dev
```

With a completed, downloaded job in the Jobs or Gallery tab:
1. A "↗ Chain" button appears on the card.
2. Clicking it shows "Extracting frame…" in the status bar.
3. After extraction, the app navigates to the Generate tab.
4. Mode switches to "Image".
5. The "First frame" upload zone shows the extracted filename (e.g. `last-frame.png`).
6. The form is ready to generate — pick a prompt and click Generate.

Edge cases to verify:
- Job with no `localVideoPath` (not downloaded): Chain button is hidden.
- Video with very short duration: the `Math.max(0, duration - 0.05)` prevents seeking past 0.

### Step 5: Commit

```bash
git add src/main.tsx
git commit -m "feat: chain last frame of completed video into new generation"
```

---

## Task 5: Polish — chaining from first frame too

The "Chain" button above only extracts the last frame (for creating a continuation). Add a second button to extract the first frame (useful for re-running a generation from the same starting image).

In `JobCard`, update the chain buttons section:

```tsx
{job.status === 'completed' && job.localVideoPath && onChainFrom && (
  <>
    <button
      className="secondary"
      onClick={() => onChainFrom(job, 'last_frame')}
      title="Use last frame as start of a new generation"
    >
      ↗ Chain
    </button>
    <button
      className="secondary"
      onClick={() => onChainFrom(job, 'first_frame')}
      title="Re-use first frame as start of a new generation"
    >
      ↺ Reuse frame
    </button>
  </>
)}
```

### Commit

```bash
git add src/main.tsx
git commit -m "feat: add reuse-first-frame button alongside chain button"
```

---

## Task 6: Final build verification

```bash
npm run build
```

Expected output:
```
✓ built in ~2s
dist/assets/index-*.js   ~240 kB
```

Then:
```bash
npm start
```

Open `http://127.0.0.1:4317` and run through the full verification:

| Check | How |
|-------|-----|
| Enhance button visible | Generate tab, next to Clear |
| Enhance disabled on empty prompt | Clear the textarea, button greys out |
| Enhance rewrites the prompt | Type "volcano at night", click Enhance |
| Chain button on downloaded job | Jobs tab, completed job with local path |
| Chain extracts and loads frame | Click Chain, switch to Generate tab |
| Mode switches to Image | Generate form shows Image tab active + frame zone |
| Frame zone shows filename | `last-frame.png` or `first-frame.png` visible |
| End-to-end generation | Only testable with real API key |

---

## Notes

**LLM model choice:** The enhancer defaults to `anthropic/claude-haiku-4-5` — fast (~1–2s), cheap (~$0.001 per enhance), and consistently good at cinematic rewrites. This is hardcoded in `ENHANCE_SYSTEM_PROMPT` constant but easy to change or make configurable later.

**Frame extraction latency:** Seeking in a browser video element takes 200–800ms depending on video length and codec. The "Extracting frame…" message covers this. For very long videos the last-frame seek may take a few seconds.

**CORS:** Since the video is served from the same origin (`/api/jobs/:id/content`), `crossOrigin = 'anonymous'` is not strictly required but is set for correctness in case the origin policy changes.
