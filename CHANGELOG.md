# Changelog

## 0.4.1

- Return to Sessions after ending a conversation from the workspace or floating overlay.
- Send text-only messages as plain text to OpenAI-compatible servers and support provider model discovery.
- Update Windows app branding to Crowkeet.

## 0.4.0

- Save multiple OpenAI-compatible, Anthropic Messages and Gemini REST connections with independent encrypted keys, Base URLs and model IDs.
- Select an answer provider for typed questions, screenshots, question detection and mock interviews, including first-run connection without a Gemini key.
- Select transcription independently: Gemini Live or an OpenAI-compatible `/audio/transcriptions` endpoint using four-second WAV chunks and a saved transcription model.
- Support local OpenAI-compatible servers without keys, reject insecure remote HTTP and require a new key when changing a saved destination.
- Restore saved connections and selections after restart without exposing their keys to the renderer or session exports.
- Add offline protocol, persistence, audio and Electron workflow checks. Actual server/model compatibility remains endpoint-dependent; see `VERIFICATION.md`.

## 0.3.1

- Add visible Take SS actions in preparation, the workspace and floating answers, plus a screenshot icon on the minimized bar.
- Capture the selected display and ask Gemini to solve the visible question in one click, without starting audio or requiring session setup.
- Briefly hide Crowkeet's windows during capture, restore them on failure, and open the answer overlay automatically on success.
- Reuse the current session or create a Screen questions session when none exists or the previous one ended. Preserve typed drafts and manually attached images.
- Prevent overlapping screenshot answers, retain image/answer history, and show recoverable capture/provider errors.

## 0.3.0

- Save answer model, length, language, format, tone, STAR, spoken-transition and context preferences per session.
- Add company/job preparation, public job-page text import and a reusable local resume/reference library.
- Add Gemini mock interview questions and feedback with Windows speech playback and microphone gating.
- Add optional question detection, five-second manual-answer cooldown and bounded retries for transient provider failures.
- Stream structured answers with separate steps, code, explanations and accessible diagrams; preserve these sections in follow-up context, copy and export.
- Use full transcript context by default, with an explicit recent-context option and visible size limits.
- Support ten screenshots per request, local screenshot history and image-inclusive Markdown/JSON exports.
- Add transcript hide/minimize/clear, saved overlay placement/display/height, workspace zoom and overlay mouse passthrough with keyboard/tray recovery.
- Add bounded audio-source recovery, final-transcript spelling corrections and optional meeting-window reminders.
- Preserve existing history, encrypted credentials, supplied branding, floating logo bar and capture-protection preferences.
- Show the workspace after its page loads so normal portable startup does not depend on the first-paint event.

The release remains an independent Gemini implementation. Voice enrollment, multi-speaker diarization/word timing, native output-device pinning, Sonora processing, cloud sync and automatic updates are not included. Mock voice, vocabulary and meeting detection have explicit differences from the reference. See `FEATURE-PARITY.md` and `VERIFICATION.md` for exact scope and evidence.

## 0.2.1

- Float the workspace above other windows without a normal taskbar entry.
- Minimize to a draggable Crowkeet logo bar with workspace/settings/answers recovery.
- Preserve active listening through minimize and native Windows minimize actions.
