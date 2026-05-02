# Prerequisites

Everything you need before installing Open Video Studio.

## Node.js 22 or later

Open Video Studio uses Node 22's built-in `node:sqlite` module. Node 21 and earlier will not work.

Check your version:

```bash
node --version
```

Expected output (22.x or later):

```
v22.5.0
```

If you need to install or upgrade Node, use the [official installer](https://nodejs.org) or a version manager like `nvm` or `fnm`:

```bash
# nvm
nvm install 22
nvm use 22

# fnm
fnm install 22
fnm use 22
```

> **Note:** Node 22 may print an experimental warning when the app starts (`ExperimentalWarning: SQLite is an experimental feature`). This is expected and harmless — it reflects the built-in SQLite module's current status in Node.

## npm

npm ships with Node. Verify it is available:

```bash
npm --version
```

Any version ≥ 8 works.

## An OpenRouter account and API key

Open Video Studio calls OpenRouter's video generation API. You need:

1. An account at [openrouter.ai](https://openrouter.ai).
2. An API key from the OpenRouter dashboard.
3. Credits on your OpenRouter account — video generation is a paid operation. Check pricing for each model in the **Models** tab after setup.

> **Warning:** Keep your API key private. Do not commit `.ovstudio/` to version control, and do not deploy this app on a public server with a saved key.

## Supported operating systems

Any OS that can run Node 22: macOS, Linux, or Windows. The app has been tested on macOS and Linux. Windows support relies on Node's cross-platform path handling.
