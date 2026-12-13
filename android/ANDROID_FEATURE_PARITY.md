# PeakCut Android feature parity programme

Goal: port the behavior of the open-source PeakCut repository to a native Android application. This is a tracking document, not a claim that listed features are already implemented.

## Product workflows to preserve

1. Import a local video with Android Storage Access Framework; preview metadata, duration, audio/video streams and selected time range.
2. Ingest supported YouTube, Twitch and Kick URLs with clear per-platform capability/error reporting; never silently pretend a URL is a local file.
3. Select AI provider, one or more ordered fallback models, endpoint and key; discover models; test; persist encrypted credentials; report token/request usage.
4. Select/download/remove speech model packs, report progress and integrity; transcribe supported languages locally with word-level timestamps; queue and cancel jobs.
5. Detect highlights using the source prompt/schema, title/channel context, campaign focus, game-specific rules, language rules, live-window rules, loudness/chat marks, score/category validation, retry/model fallback, timestamp repair, deduplication and overlap handling.
6. Review, edit, keep/drop, re-cut, re-analyse and export clips; retain user edits and avoid re-clipping manually kept moments.
7. Render vertical 9:16 clips with source layouts, crop/fill/blur/zoom/left/right/fit/split/gameplay/podcast modes, facecam detection and placement, logo/overlay, hook, emoji, templates, captions, fonts, word highlighting, caption language and output quality.
8. Maintain persistent, resumable jobs and a fair queue; expose real progress, stage, retry, cancellation and recovery after process death/reboot.
9. Maintain creator workspaces, per-platform channels, language, default options, templates, facecam position, recording settings, clip thresholds and activity log.
10. Run live recording/clipping through a foreground service where Android/platform policies permit: rolling video/audio buffers, timestamps, loudness, chat activity, reconnect/stall recovery, auto-record backoff, review batches and live clip queue.
11. Support campaigns with focus rules, logo/overlay, tags, links/rates, campaign selection, minimum score/gap, schedule, daily cap and optional auto-post.
12. Connect social accounts only after explicit user OAuth consent; support YouTube/Instagram/TikTok capabilities that their official APIs allow, post queue, scheduling, retry, privacy and post text.
13. Preserve supporting functions: game detection/tags, rising/trending discovery where source APIs permit, ad-skip detection, templates, feedback, quality review, updates, storage management, notices, usage/history and local privacy/security controls.

## Source-to-Android inventory

| Source | Responsibilities to port | Android boundary |
|---|---|---|
| studio/ai.py | Provider registry, model fallback, JSON/schema requests, image/audio requests where supported, caption correction, usage/token accounting | Kotlin provider adapters; encrypted keys; provider capability matrix |
| studio/brain.py | Highlight prompts, live judging, quality review, hook/title writing, caption repair, timestamp/word-time handling, language/Arabic/Hindi/Urdu rules, game/campaign context, sanitization | Kotlin analysis domain with golden prompt/response fixtures |
| studio/transcribe.py | Local ASR runtime, pools, concurrency, unload/idle behavior, word timestamps | sherpa-onnx Android AAR/JNI and model lifecycle |
| studio/fetch_model.py | Model catalogue, downloads, integrity, progress, install/remove | resumable model-pack downloader with checksums and storage UI |
| studio/media.py | URL resolution/download, probing, audio extraction, stream formats and friendly errors | SAF + Media3; URL resolver/backend adapter; platform capability reporting |
| studio/jobs.py | Pipeline, fair queue, options validation, state, retries, cancellation, recovery, clip CRUD and export | Room + WorkManager; foreground service for active capture |
| studio/render.py | Video cutting, dimensions, layouts, captions, hook, fonts, emoji, logos, overlays, templates, output quality | Media3/MediaCodec first; FFmpeg fallback for parity-only filters |
| studio/facecam.py | Face detection, camera bounds, auto/manual placement, layout switching | On-device face detection + editable normalized coordinates |
| studio/live.py | Stream resolution, rolling buffer, transcript, chat, loudness, trigger logic, AI checks, buffered review, reconnect/recovery | Foreground service, bounded segment storage, Android network/background constraints |
| studio/recorder.py and studio/capture.py | Recording process, stream capture, audio/video synchronization, segment recovery | Android capture service and platform-permitted source adapters |
| studio/creators.py and studio/profiles.py | Creator workspace, channel normalization, settings, logs, templates, campaign association | Room entities/repositories and Compose screens |
| studio/campaigns.py | Campaign CRUD, rules, per-campaign creative assets and selection | Campaign domain and scheduler |
| studio/posting.py and studio/accounts.py | OAuth connections, posting, queue, scheduling, account capability/errors | Official provider APIs and explicit user consent |
| studio/auth.py, account.py, admin.py, db.py | Local ownership, optional accounts, persistence, permissions, admin functions | Local-first profile/security model; no server admin UI unless a backend mode is chosen |
| studio/quality.py and studio/review.py | Buffered quality review, manual review, quality thresholds | Review queue and image-capable AI adapter |
| studio/hashtags.py, games.py, discover.py, rising.py | Game context, hashtag generation, discovery and rising signals | Local metadata + optional remote discovery adapters |
| studio/adskip.py | Ad segment detection/skip behavior | Media timeline analysis; validate source parity |
| studio/templates.py, shortcut.py, split.py, roman.py | Presets, shortcuts, split layouts, script conversion | Native settings and rendering utilities |
| studio/usage.py, feedback.py, alerts.py, notices.py, updates.py | Usage ledger, feedback, notices, update checks | Local analytics/history and safe update UX |
| studio/storage.py, load.py, safe.py, config.py, ctx.py | Storage limits/migration, resource pressure, error safety, configuration, user context | Android storage quotas, thermal/memory-aware scheduler, typed config and safe errors |
| studio/server.py, web/* | Dashboard workflows, navigation, settings, review UI, admin/auth pages | Native Compose UI; do not embed web dashboard in WebView |

## Porting order and gates

- A: Finish core pipeline parity: ASR/model packs -> analysis parity -> persistent queue -> render/captions -> review/export.
- B: Finish local project workflows: profiles/creators -> presets/templates -> URL ingestion -> batch processing -> history/usage/storage.
- C: Finish live workflows: capture -> rolling buffer -> ASR/chat/loudness -> trigger/review -> recovery.
- D: Finish publishing workflows: OAuth -> provider capability checks -> post queue/schedule/retry -> campaigns/auto-post.
- E: Finish supporting features: facecam, game context, hashtags/discovery, ad-skip, feedback/notices/updates.

Each feature is complete only when: its UI is connected to a real engine; state survives process restart where appropriate; errors/cancel/retry work; source-derived behavior has fixtures/tests; APK builds; and the feature is exercised on a real Android device. A successful Gradle build alone is not feature validation.

## Android constraints and honest fallbacks

- Android cannot promise uninterrupted background capture; live work must use a user-visible foreground service and obey current platform rules.
- YouTube/Twitch/Kick access and social publishing depend on each platform's official APIs, authentication, region and account permissions. Unsupported routes must be clearly reported, not bypassed.
- Some source FFmpeg filters and arbitrary codecs may require an FFmpeg Android build; Media3 is preferred when output parity is sufficient.
- Large ASR models are optional downloads, not bundled in the base APK. Device storage, RAM, thermal state and ABI support must be checked before enabling a model.
- Server-only admin/multi-user deployment behavior is not automatically meaningful in a single-user local app; preserve it only through a documented optional backend mode.

## Current known implementation status

- Native Compose project and GitHub Actions debug build: scaffold exists.
- AI provider registry/settings and encrypted key storage: foundation exists.
- Provider-neutral text generation: recently added; requires compile/runtime and provider protocol tests.
- Transcript-driven highlight analysis: first-pass implementation exists; not yet full source parity and not yet wired to ASR/video import.
- ASR, model manager, persistent queue, rendering, captions, creators, live capture, OAuth/publishing, campaigns, usage/history and supporting tools: not yet implemented in the Android app.
