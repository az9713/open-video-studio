# Open Video Studio — Documentation

A local-first studio for generating and comparing AI videos through OpenRouter video models. Everything runs on your machine; no accounts, no cloud sync, no server infrastructure.

---

## Documentation

| Section | What's inside |
|---------|--------------|
| [What is this?](overview/what-is-this.md) | Mental model, architecture, how the parts fit together |
| [Key concepts](overview/key-concepts.md) | Definitions for every term used across the docs |
| [Prerequisites](getting-started/prerequisites.md) | Node 22, npm, OpenRouter API key |
| [Quickstart](getting-started/quickstart.md) | Running the app and generating your first video in under 10 minutes |
| [Generation modes](concepts/generation-modes.md) | Text-to-video, image-to-video, start+end-frame |
| [Job lifecycle](concepts/job-lifecycle.md) | Statuses, polling, downloading completed videos |
| [Batch jobs](concepts/batch-jobs.md) | Running the same prompt across multiple models simultaneously |
| [Generate your first video](guides/generate-your-first-video.md) | Step-by-step walkthrough |
| [Compare models](guides/compare-models.md) | Side-by-side playback of 2–4 completed videos |
| [Manage local data](guides/manage-local-data.md) | The `.ovstudio/` directory, outputs, and cleanup |
| [API reference](reference/api.md) | Every backend endpoint with request and response schemas |
| [Settings reference](reference/settings.md) | All configurable settings and their defaults |
| [Job statuses](reference/job-statuses.md) | Every status value and what it means |
| [Common issues](troubleshooting/common-issues.md) | Fixes for the most frequent problems |
| [Prompt enhancer](concepts/prompt-enhancer.md) | LLM-powered cinematic prompt rewriting |
| [Frame chaining](concepts/frame-chaining.md) | Extract frames from completed videos and start new generations |
| [Codebase tour](architecture/codebase-tour.md) | How the three backend files and single frontend file work together |
| [Parameter resolution](architecture/parameter-resolution.md) | How capability snapping works across frontend and backend |
| [Release checklist](RELEASE_CHECKLIST.md) | Pre-release verification steps |
