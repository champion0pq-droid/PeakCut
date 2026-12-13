# Source-to-Android feature map

This document records the original source areas that must be behaviorally preserved. It is based on the upstream source tree; it is not a claim that those features are already implemented on Android.

| Capability | Original implementation | Android port boundary |
|---|---|---|
| AI provider settings and model discovery | `studio/ai.py` | **Foundation implemented:** native provider registry, model listing and connection test; encrypted key storage. Prompt/schema execution and retry/fallback parity remain in progress |
| Highlight selection, scoring, hooks, titles, live judging, buffer review | `studio/brain.py` | **First Android analysis engine implemented:** timestamped transcript windows, source-derived selection rules, provider-neutral JSON generation, score/category/hook/title/description/tags/reason, basic timestamp snapping and overlap rejection. Loud/chat markers are passed through; live judging, audio loudness calculation, exact sentence-boundary snapping and retry/model-pool parity remain pending |
| Audio transcription, word timestamps, language model pool | `studio/transcribe.py`, `studio/fetch_model.py` | sherpa-onnx Android runtime, model packs, progress/cancel |
| Video/audio download, URL preview, probing, audio extraction | `studio/media.py` | Android SAF import first; URL ingestion adapter with per-source capability checks |
| Job queue, retries, cancellation, clip editing, render scheduling | `studio/jobs.py` | Room job database + WorkManager workers |
| Clip geometry, captions, hooks, fonts, facecam composition | `studio/render.py`, `studio/facecam.py` | Native render pipeline; preserve caption timing/style/layout settings |
| Live stream sessions, rolling buffers, chat signals, recovery | `studio/live.py`, `studio/recorder.py` | Foreground service and resumable segment store; validate source/platform limits |
| Creator profiles, channel settings, workspaces | `studio/creators.py`, `studio/profiles.py` | Local creator/profile database |
| Social connections, publishing queue, schedule and retry | `studio/posting.py` | OAuth and provider APIs; user-controlled opt-in and confirmation |
| Campaigns, rules, auto-post behavior | `studio/campaigns.py` | Campaign/rules engine and scheduler |
| Usage, feedback, quality review, history | `studio/usage.py`, `studio/feedback.py`, `studio/quality.py` | Local usage ledger and review screens |

## Port order

1. Native shell, video import, persistent project/job models.
2. AI provider settings and provider-neutral request/response adapter.
3. ASR model download/selection, transcription and word-level timestamps.
4. Highlight analysis, clip candidates, score/review/edit.
5. Media rendering, caption styles, hook overlay and export.
6. Creator profiles, URL ingestion and batch queue.
7. Live capture/clipping and recovery.
8. OAuth/social publishing, campaign automation and usage dashboard.

## Parity safeguards

- Keep source-derived prompt templates and output JSON schemas under versioned fixtures.
- Build golden tests for clip timestamps, overlap handling, word timing and caption line breaks.
- Compare exported sample clips against the original renderer for aspect ratio, crop, hook placement, caption timing and font behavior.
- Keep a capability matrix per Android API level and source platform.
- A UI control must not imply a feature works until its engine is implemented and tested.
- Prefer Android platform media APIs where equivalent; use an FFmpeg-based engine only for unsupported filters, codecs or exact rendering parity.
- Live capture and background processing must use Android foreground-service rules and visible user controls.
