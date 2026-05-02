# Manage local data

All persistent data is stored in the `.ovstudio/` directory at the project root. Nothing is sent to any external service other than your OpenRouter API requests.

## Directory structure

```
.ovstudio/
├── studio.sqlite     ← all settings, model cache, jobs, assets, and batches
├── assets/           ← uploaded frame images (PNG/JPEG/WebP)
└── outputs/          ← downloaded video files (MP4)
```

`.ovstudio/` is created automatically on first startup. It is listed in `.gitignore`.

## SQLite database

`studio.sqlite` contains eight tables:

| Table | Contents |
|-------|----------|
| `settings` | Key-value store for app configuration (API key, output directory, poll interval, timeout, auto-download flag, etc.) |
| `models_cache` | Cached OpenRouter model metadata from the last sync |
| `jobs` | All generation jobs with payloads, statuses, responses, video paths, and project assignment |
| `batches` | Batch records linking related jobs |
| `assets` | Uploaded frame images (stored as both local file path and base64 data URL) |
| `prompts` | Prompt history with use counts and favorites (up to 50 entries) |
| `presets` | Named sets of saved generation parameters (model, duration, resolution, etc.) |
| `projects` | Folder labels for organizing jobs, each with a display color |

The database uses WAL journal mode for reliability. Node 22's built-in `node:sqlite` module is used — no native addon required.

## Changing the output directory

By default, downloaded videos go to `.ovstudio/outputs/`. To use a different directory:

1. Click **Settings**.
2. Update the **Output directory** field to an absolute path, e.g. `/Users/yourname/Videos/ovstudio`.
3. Click **Save**.

The backend creates the directory if it doesn't exist. New downloads go to the new path; previously downloaded videos stay where they are.

## Backing up your data

To back up all jobs, settings, and videos:

```bash
cp -r .ovstudio/ .ovstudio-backup-$(date +%Y%m%d)/
```

To back up only the database (not video files):

```bash
cp .ovstudio/studio.sqlite .ovstudio/studio.sqlite.bak
```

## Resetting the app

To start fresh (delete all jobs, settings, and videos):

```bash
rm -rf .ovstudio/
```

The app recreates `.ovstudio/` with an empty database on next startup.

To reset only jobs while keeping settings and the model cache:

```bash
sqlite3 .ovstudio/studio.sqlite "DELETE FROM jobs; DELETE FROM batches; DELETE FROM assets;"
```

> **Warning:** Deleting jobs is irreversible. If you have videos saved in `.ovstudio/outputs/`, copy them elsewhere first.

## Clearing the API key

To clear your API key without resetting all data:

1. Click **Settings**.
2. Click **Clear key**.

Or directly in SQLite:

```bash
sqlite3 .ovstudio/studio.sqlite "DELETE FROM settings WHERE key = 'apiKey';"
```

## Storage usage

Video files are the largest consumers. A 5–8 second MP4 at 720p–1080p is typically 10–50 MB.

To see what is using space:

```bash
du -sh .ovstudio/
du -sh .ovstudio/outputs/
du -sh .ovstudio/assets/
du -sh .ovstudio/studio.sqlite
```

To delete all downloaded videos while keeping the job history:

```bash
rm .ovstudio/outputs/*.mp4
```

Job records remain in the database; the `local_video_path` field will point to files that no longer exist. You can re-download any completed job from OpenRouter as long as the job's content URL has not expired.

## Security

The SQLite database stores your OpenRouter API key in plaintext. Do not:
- Commit `.ovstudio/` to version control
- Share the `.ovstudio/` directory
- Deploy this app on a server others can access

See [SECURITY.md](../../SECURITY.md) for the full security policy.
