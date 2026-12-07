# Crowkeet AI feature parity audit

Audit date: 2026-12-07. Baseline: Crowkeet AI 0.2.1 versus the retained analysis of the supplied ParakeetAI Desktop 3.10.43 artifact. Implementation update: 0.3.0.

The subsequent 0.3.1 release adds one-click **Take SS** screen answers from preparation, the workspace, overlay and minimized bar, including session-free use without audio. It hides Crowkeet's windows during capture and saves the screenshot/answer in history. This extends the screenshot workflow without changing the bounded parity counts below.

Version 0.4.0 adds saved OpenAI-compatible, Anthropic Messages and Gemini REST answer connections, plus independently selected Gemini Live or OpenAI-compatible Whisper transcription. These extend the independent implementation without changing the historical parity counts below. Actual endpoints/models determine streaming, image and transcription compatibility; this does not recreate the original private routing service.

**Version 0.3.0 closes 17 of the 26 recorded feature groups with independent local/Gemini implementations, improves four groups, and leaves five missing.** This is a bounded checklist, not exhaustive product coverage or a measured parity percentage. The requested same-to-same behavior is still incomplete.

## Current implementation: 0.3.0

| Groups | Current behavior | Status |
| --- | --- | --- |
| F01-F05 | Saved per-session model, length, language, format, tone, STAR and spoken-transition preferences. Session settings edit subsequent requests without changing other sessions. | Implemented |
| F06 | Company/role and job-description fields; user-triggered public job-page import with readable-text fallback errors. | Implemented |
| F07 | Local reusable resume/reference library, deduplicated imports, resume selection, all/none/custom references. Existing session document snapshots survive library deletion. Eight documents maximum per session. | Implemented |
| F08 | Gemini text-based mock interviewer, automatic candidate-turn responses, next-question/final-feedback controls and installed Windows speech synthesis. Microphone is muted during automatic question playback. This differs from the original full realtime voice path. | Improved; partial equivalence |
| F09-F10 | No enrolled voice identity, multi-speaker diarization or word-level transcript timing. Source labels remain microphone/system. | Missing |
| F11 | Vocabulary hints guide answers. Explicit `canonical = variant, variant` entries correct final transcript text with Unicode word boundaries. This does not bias the recognition model itself. | Improved; recognition bias missing |
| F12-F13 | No selectable native output endpoint or Sonora reference-audio processing. Chromium loopback and microphone processing remain. | Missing |
| F14 | Ended audio tracks trigger bounded source reacquisition; microphone device-change checks can trigger recovery. Permission/activation failures expose a manual resume action. Physical device and sustained hotplug behavior remain unverified. | Improved; device-dependent |
| F15 | Optional visible-window matching for Zoom, Teams, Webex and supported browser meeting titles, with reminder/notification. Never starts recording. This is best-effort detection of a meeting app window, not confirmed active microphone/call detection. | Improved; heuristic |
| F16 | Native overlay mouse passthrough, Ctrl+Shift+M toggle and tray recovery. The dock always remains clickable. | Implemented |
| F17-F18 | Saved answer-window placement/size, position anchors and selected display. Screen changes repair placement. | Implemented |
| F19-F20 | Workspace transcript show/hide/minimize, overlay transcript preference, answer-window height and workspace zoom. Overlay/dock retain native scale; answer font size is separate. | Implemented |
| F21 | Confirmed clear-transcript action pauses listening and clears transcript while retaining answers/notes. | Implemented |
| F22 | Optional Gemini structured output separates main answer, steps, code and explanation; bounded node/edge diagrams render as data-driven SVG. Markdown fallback remains supported. Copy/export include structured sections. | Implemented |
| F23 | Optional Gemini question detection skips non-questions and reports its result. Speech grouping/queue remain; manual answers enforce a five-second cooldown. Detection errors visibly fall back to answering speech. Detector requests incur provider usage. | Implemented independently |
| F24 | Ten-image request limit, aggregate size validation, local screenshot files and authorized history loading. Markdown/JSON exports include saved screenshots. | Implemented |
| F25 | Full transcript is the default request context for live and reopened sessions; recent context remains selectable. More than 2,000,000 transcript characters produces an explicit limit error. Model context/quota limits still apply. | Implemented within explicit limits |
| F26 | No update hosting/feed/signing infrastructure is configured; releases remain manual portable executables. | Missing |

Validation is recorded in [VERIFICATION.md](VERIFICATION.md), including source versus packaged targets and synthetic versus real-provider checks. The current implementation does not reuse original account credentials, private APIs or proprietary native binaries.

## Evidence and scope

The initial baseline was a static comparison using existing reports, recovered client modules and the 0.2.1 `src/` and `electron/` code. That audit did not repeat native analysis, start an application, access a user profile or call a provider. The subsequent 0.3.0 implementation uses separate tests, documented in `VERIFICATION.md`. Reference client code establishes shipped feature paths and contracts; it does not establish every production behavior.

Reference sources:

- **A**: [Audio, AI and session report](../analysis/audio-ai-review/REPORT.md), especially sections 3-7. Factory references such as `R:87929` resolve through its [source ledger](../analysis/audio-ai-review/SOURCES.md).
- **D**: [Desktop report](../analysis/desktop-review/REPORT.md), especially window construction, application channels, settings and updater behavior. `M` references identify main-process factories.
- **R**: [Artifact report](../analysis/REPORT.md), especially AI/context and meeting detection. Later native/runtime coverage supersedes its early investigation limits.
- **H**: [Native/runtime handoff](../analysis/native-runtime-review/HANDOFF.md), which records the later authenticated read-only queries and remaining end-to-end behavior gaps.

Current implementation sources:

- [Preparation](src/screens/Prepare.tsx), [settings](src/screens/Settings.tsx), [live workspace](src/screens/Live.tsx), [overlay](src/screens/Overlay.tsx), [history](src/screens/History.tsx).
- [Settings and session storage](electron/store.cjs), [Gemini request construction](electron/gemini.cjs), [automatic-answer queue](electron/auto-answer.cjs).
- [Native windows, IPC and screenshots](electron/main.cjs), [browser audio capture](src/audio.ts), [renderer orchestration](src/App.tsx), [types](src/types.ts).

`Missing` means no corresponding product control, stored field or execution path was found in these current source files. `Limited` means a related feature exists but differs materially. These statuses apply to the compared feature, not to the entire application.

## Original 0.2.1 baseline (historical)

| ID | Reference feature and evidence | Crowkeet AI 0.2.1 | Status |
| --- | --- | --- | --- |
| F01 | Per-session response length and model preferences; A section 6, `R:87929`, `R:44239`. | Length and model are global settings. Sessions do not retain their own choices. | Limited |
| F02 | Response format: bullets, balanced or paragraph; A section 6, `R:44239`, `R:63892`. | No format selector, stored preference or matching prompt setting. | Missing |
| F03 | Response tone; A section 6, `R:44239`, `R:63892`. | No tone selector or prompt preference. | Missing |
| F04 | STAR-method answer preference; A section 6, `R:87929`. | No STAR toggle, session field or request instruction. | Missing |
| F05 | Filler-word answer preference; A section 6, `R:87929`. | No filler-word toggle or request instruction. | Missing |
| F06 | Structured interview preparation includes company, description and job-post URL; A section 6, `R:87929`, `R:93639`; R describes job-post scraping. | One free-text context field and document attachments. No job URL import or separate company/job fields. | Limited |
| F07 | Resume selection and document-selection modes all/none/custom; A section 6, `R:87929`. | Documents attach separately to each session. No reusable document/resume library or those selection modes. | Limited |
| F08 | Mock interview with a conversational AI voice, remote audio and session lifecycle; A section 7, `R:32103`, `R:64614`. | Interview mode changes textual context. Read aloud uses operating-system speech synthesis and is not a mock interviewer. | Missing |
| F09 | Voice enrollment and saved speaker identifiers; A section 7, `R:82011`, `R:55014`. | No enrollment workflow or voice identity. | Missing |
| F10 | Transcription speaker diarization and speaker/word-time data; A sections 4-5, `R:72836`, `R:15008`. | Labels are assigned solely from microphone versus system source. All remote participants share one label; no word-time data. | Missing |
| F11 | Custom transcription vocabulary with optional pronunciation; A section 4, `R:44612`, `R:26241`. | Language selection exists; no vocabulary control or request field. | Missing |
| F12 | Pinned output device and native WASAPI loopback; A sections 1-2, `M:40566`, `R:50632`. | Browser display-media loopback only. Settings select a microphone, but not a system-output endpoint. | Missing |
| F13 | Sonora processing of microphone audio using system audio as reference; A section 3. | Chromium microphone echo cancellation/noise suppression only. No native reference-audio processor. | Missing |
| F14 | Source recovery after device changes or capture-track failure; A sections 2-4, `R:65559`, `R:39911`. | Provider sockets reconnect, but an ended capture track stops capture and requires manual restart. | Limited |
| F15 | Meeting-app detection, notification/readiness handling and detection-enabled background lifecycle; D startup/lifecycle, `M:18925`, `M:54654`; R meeting detection. | Tray recovery exists; no meeting-process detector or meeting-start notification path. | Missing |
| F16 | Mouse passthrough/forwarding for the desktop overlay; D window construction, `M:6586`. | Ordinary floating tool windows; no `setIgnoreMouseEvents` path. | Missing |
| F17 | Overlay location preference and saved offsets; D settings and settings-handler inventory. | User can drag the windows. Expanded bounds are remembered only in memory during dock transitions; no saved anchor/offset preferences. | Limited |
| F18 | Selected-display movement of the app overlay; D window construction/display listeners and settings handlers. | Screenshot display selector exists. No equivalent overlay display selector or move-to-display control. | Missing |
| F19 | Transcript open/minimized preferences and AI-panel height; D settings defaults/handlers. | Workspace transcript is always present. Overlay shows partial speech or the latest user question, with no transcript-panel visibility/minimize controls. | Missing |
| F20 | Application zoom adjustment; D settings edge cases. | Answer font-size control only; no app zoom control. | Missing |
| F21 | Clear-transcript action and a clear marker for subsequent context/hydration; A section 5, `R:15008`. | Can delete an entire session, but cannot clear its transcript independently. | Missing |
| F22 | Structured answer parser supports question, answer, key steps, code, explanation and diagram fields; A section 6, `R:47171`, `R:33386`. | Text/Markdown generation and rendering. No equivalent structured answer contract or diagram component. | Limited |
| F23 | Automatic-answer detection outcomes, source/turn handling and manual cooldown; A section 6, `R:58739`, `R:93384`, `R:83889`. | Selected-source speech pauses trigger generation after about 1.2 seconds. No equivalent detected/no-question/empty outcome protocol or five-second manual cooldown. | Limited |
| F24 | Screenshot composer allows ten attachments; persisted history resolves earlier screenshot URLs; A section 6. | Four attachments maximum. Images are transient main-process data; saved messages retain attachment count, not the screenshot itself. | Limited |
| F25 | Dedicated transcript-aware post-session chat path; A section 6, `R:69809`, `R:38252`. | Reopened sessions use the same recent-context request as live answers: last 140 transcript turns capped at 45,000 characters, plus bounded message history. Whole-session coverage is not established. | Limited |
| F26 | Update checking, download/install state and active-call handling; D updater behavior. | Portable manual releases only; no updater integration. | Missing |

## Existing core workflows

Current source contains Gemini key connection and encrypted persistence, session preparation, PDF/DOCX/TXT/Markdown import, microphone/system transcription, streamed answers, pause/resume, automatic answering, screenshots, notes, local session history, copy/export, global shortcuts, themes, capture protection, floating answers, minimized logo bar and tray recovery.

These are implemented workflows, not proof of exact equivalence. For existing test results and device/provider limits, use [VERIFICATION.md](VERIFICATION.md). This audit did not rerun them.

## Intentional differences and unresolved equivalence

- No login/signup and direct use of the user's configured APIs are intentional. ParakeetAI accounts, subscriptions and original private API access are not parity defects to restore.
- Version 0.4.0 routes requests through separately saved API connections. This replaces the earlier Gemini-only limitation without claiming equivalence to the original private multi-provider service.
- Local history exists. The original cloud session/document services are not implemented; reproducing cloud sync would require a separate service design.
- Original private prompts, backend routing, question detection, billing and storage behavior are not recovered from the client. An independent equivalent needs its own implementation and validation.
- Reference authenticated end-to-end audio, AI and mock voice behavior remains incompletely verified in the retained investigation. Later read-only authenticated queries do not fill that gap.
- Current capture-protection evidence is specific to the checks in `VERIFICATION.md`; it does not prove parity across every sharing app.

## Original implementation plan (historical)

1. Close preparation and answer-control gaps: F01-F07. Persist choices per session and apply them to real Gemini requests.
2. Close desktop workflow gaps: F16-F21, then screenshot history/limits in F24.
3. Improve automatic-answer decisions and structured output: F22-F23; define transcript-aware history behavior for F25.
4. Add explicit designs for capture recovery, output devices, meeting detection, mock voice and speaker features: F08-F15. Gemini capability limits and native Windows work must be checked before promising equivalents.
5. Design an independent release/update path for F26 if automatic updates are required.

The table at the top records the later implementation status. The original baseline and plan remain as provenance; their missing/limited labels are not the current 0.3.0 result.
