# Common issues

Fixes for the most frequent problems.

---

## The server won't start

**Symptom:** `npm start` exits immediately or throws an error about `node:sqlite`.

**Cause:** Node version is below 22. The `node:sqlite` built-in module was added in Node 22.

**Fix:**

```bash
node --version
```

If the version is below `22.0.0`, install Node 22:

```bash
# nvm
nvm install 22
nvm use 22

# fnm
fnm install 22
fnm use 22
```

---

## "OpenRouter API key is not configured"

**Symptom:** Every API call returns `400 OpenRouter API key is not configured.`

**Cause:** No API key has been saved in Settings.

**Fix:** Open `http://127.0.0.1:4317`, go to **Settings**, enter your OpenRouter API key, and click **Save**.

---

## "Test connection" fails

**Symptom:** Clicking **Test connection** returns an authentication error or says zero models are available.

**Causes and fixes:**

- **Invalid key:** Verify the key in your [OpenRouter dashboard](https://openrouter.ai/keys). Copy-paste it fresh — leading/trailing whitespace can cause failures.
- **No video models visible:** Your OpenRouter account may not have access to video models. Check your account tier.
- **Network error:** The backend cannot reach `openrouter.ai`. Check your internet connection and any firewall rules.

---

## Models list is empty

**Symptom:** The Models tab shows no models.

**Cause:** Models have not been synced yet, or the sync failed.

**Fix:** Go to the **Models** tab and click **Sync models**. Check the status message for errors. A working API key is required.

---

## Jobs are stuck in "queued" or "processing"

**Symptom:** A job has been in an active status for more than 10 minutes.

**Causes:**
- OpenRouter is under load and processing is delayed.
- The automatic polling interval has not fired yet (check Settings → Poll interval).
- The poll-active call is failing silently.

**Fix:**

1. Click **Refresh** on the specific job in the Jobs tab to force an immediate poll.
2. If the status still doesn't update, check the browser console for errors from `/api/jobs/poll-active`.
3. If OpenRouter's API is having issues, wait and retry later. Check [status.openrouter.ai](https://status.openrouter.ai) for incidents.

---

## Job failed with "does not support first-frame image generation"

**Symptom:** An image-to-video or start+end-frame job fails immediately with this error.

**Cause:** The selected model does not have `first_frame` (or `last_frame`) in its `supported_frame_images` metadata. This can happen if the model was selected before the last sync and its capabilities have changed, or if the model cache is stale.

**Fix:** Sync models (Models tab → **Sync models**), then re-select a model that shows frame conditioning support.

---

## "Download" button does nothing / video file is missing after download

**Symptom:** Clicking **Download** shows a success message but no file appears in the output directory.

**Causes:**
- The output directory path is incorrect or doesn't exist.
- The backend process doesn't have write permission to the output directory.

**Fix:**

1. Check the output directory in **Settings**. Make sure it is an absolute path to a directory you own.
2. Verify the directory exists and is writable:

   ```bash
   ls -la /path/to/your/output/dir
   ```

3. If the path is correct, check the backend terminal for filesystem errors.

---

## Videos won't play in the browser

**Symptom:** The inline video player shows a broken/empty state.

**Causes:**
- The video file was deleted from the output directory after download.
- The temporary preview URL from OpenRouter has expired (unsigned URLs typically expire within hours).
- The browser doesn't support the MP4 codec used by the model.

**Fix:**
- If the file was deleted, the job can no longer be previewed locally. You can attempt a re-download if the OpenRouter job is still accessible.
- For codec issues, open the file directly in VLC or another media player to confirm the video itself is valid.

---

## The app loads but shows a blank page

**Symptom:** The browser shows a white screen at `http://127.0.0.1:4317`.

**Cause:** The frontend has not been built, so `dist/index.html` doesn't exist.

**Fix:**

```bash
npm run build
npm start
```

For development without building, use `npm run dev` and open `http://127.0.0.1:5173` instead.

---

## Node prints "ExperimentalWarning: SQLite is an experimental feature"

**Symptom:** The server starts with a warning about experimental SQLite.

**Cause:** Node 22's `node:sqlite` module is marked experimental.

**Fix:** None needed. The warning is informational. The module is stable enough for local use. Suppress it with:

```bash
node --no-warnings server/index.js
```

Or update the `start` script in `package.json`:

```json
"start": "node --no-warnings server/index.js"
```

---

## Batch cost estimate shows "—" for some models

**Symptom:** The batch cost estimate table shows `—` instead of a dollar amount for one or more models.

**Cause:** OpenRouter's pricing metadata for that model doesn't include enough information to calculate a cost estimate. The estimate confidence is `unknown`.

**Fix:** This is expected for some models. Proceed with caution — check OpenRouter's pricing page for the model directly. The job will still be submitted successfully.
