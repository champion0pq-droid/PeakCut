# PeakCut Android port

## Goal
Build a real Android application. Do not embed the web dashboard in a WebView. Keep the original Python implementation intact and port behavior behind Android-native interfaces.

## Baseline
- Upstream-derived source: `champion0pq-droid/PeakCut`
- Base branch: `main`
- Port branch: `android-port-foundation`
- Initial base commit: `79221a9b7fdb6d2a9c7d4f1072d4bb29af4d91cd`
- Original application remains untouched on `main`.

## Feature parity matrix

| Original feature | Android strategy | Status |
|---|---|---|
| Local video import | Storage Access Framework | Foundation added |
| AI provider selection and JSON responses | OkHttp client + secure key storage | Planned |
| Speech transcription | sherpa-onnx Android native runtime | Planned; verify ABI/model compatibility |
| Highlight detection, scoring, hooks, titles | Port prompt/schema behavior from `studio/brain.py` | Planned |
| Clip queue and cancellation | WorkManager + persistent Room queue | Planned |
| Video cutting and 9:16 rendering | Media3 Transformer first; FFmpeg only where required | Planned |
| Word-by-word captions and styles | Native subtitle timeline + renderer | Planned |
| Creator workspaces and presets | Room-backed local profiles | Planned |
| Live stream capture and live clipping | Android foreground service; source/platform limits apply | Later phase |
| YouTube/Twitch/Kick ingestion | Android-compatible URL ingestion/backend adapter | Planned |
| Social account connection and posting | OAuth + provider APIs, opt-in | Later phase |
| Campaigns, scheduling, usage, history | Native screens and persistence | Later phase |

## Architecture
- UI: Kotlin + Jetpack Compose.
- Background jobs: WorkManager; foreground service only for user-visible long-running capture.
- Media: Media3/MediaCodec for supported transforms; evaluate an FFmpeg Android distribution for filters/codecs that Media3 cannot reproduce.
- ASR: sherpa-onnx Android AAR/JNI with downloadable model packs; do not bundle a large model in the base APK.
- AI: provider-neutral HTTP adapter preserving PeakCut's JSON contract and prompt behavior.
- Persistence: Room for projects, jobs, clips, settings and migration-safe history.
- Secrets: Android Keystore-backed encrypted storage; never commit API keys.
- Storage: Storage Access Framework and app-specific output directory.

## Porting rules
1. Preserve original source and tests; never delete or rewrite Python files as part of this port.
2. Port behavior, not Python syntax. Record every intentional platform limitation.
3. Keep feature parity tests and sample fixtures for prompts, timestamps, caption segmentation and render settings.
4. No fake progress or placeholder success states in production flows.
5. Validate each engine on real Android hardware, including low-memory and thermal behavior.
6. Do not enable social posting without explicit user connection and confirmation.

## Current foundation
The `android/` directory contains the initial Gradle project, a Compose import screen, core clip/options models, and engine interfaces. The app is a scaffold only; AI analysis, transcription and rendering are not yet implemented.
