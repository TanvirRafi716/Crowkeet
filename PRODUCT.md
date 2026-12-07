# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

React renderer inside a Windows Electron desktop application.

## Stack

React and Electron were proposed in the provider question. The user selected Gemini for this desktop application.

## Product Purpose

Crowkeet AI recreates the ParakeetAI desktop workflows with no login or signup. Connect a user-supplied Gemini key or another saved API connection.

## Capabilities and Constraints

Session preparation and context documents, microphone and system-audio transcription, streamed AI answers, screenshot questions, local session history, floating overlay, keyboard shortcuts and display preferences.

Version 0.3.0 adds saved per-session answer preferences, structured answers with steps/code/diagrams, full-transcript context, company/job preparation with public-page import, a reusable local resume/document library, ten saved screenshots per request, confirmed transcript clearing, audio-source recovery, workspace zoom, overlay display/position/transcript/mouse-passthrough controls, optional question detection and optional meeting-window reminders. Overlay and dock retain native zoom; answer font size controls overlay reading size. The mock interviewer uses Gemini text generation and installed Windows speech; microphone capture is muted during its automatic playback. It is an independent equivalent, not the original realtime voice backend. Vocabulary corrections operate on final transcript text rather than biasing recognition.

Starting a prepared session begins listening and opens the floating overlay. Automatic answers default to enabled for microphone and system audio; the user can select either source or both. The overlay supports pause/resume and auto-answer preferences. Windows capture protection defaults to enabled for both app windows. Actual desktop-capture exclusion is verified with synthetic fixtures; exact meeting-app behavior remains device-specific.

Question detection defaults to enabled and uses an extra answer-provider generation request before automatic answers. A failed detector visibly falls back to answering speech. Manual answers enforce a five-second automatic-answer cooldown. Meeting-window detection defaults to disabled, produces reminders only, and never starts capture. Native output-device pinning, Sonora DSP, enrolled speaker identity/diarization and automatic updates remain absent. See FEATURE-PARITY.md for the bounded implementation checklist and limits.

Version 0.3.1 adds a visible **Take SS** action to preparation, the workspace and floating answers, with a screenshot-icon action on the minimized bar. One click hides Crowkeet's windows for capture, sends the whole selected display to the answer provider and opens its answer in the overlay. It works without starting audio or preparing a session. Existing sessions are reused; absent or ended sessions lead to a new local Screen questions session. Screenshots and answers persist in history. Capture failures restore the prior visible windows. Attach screenshot and its shortcut retain their separate draft-attachment behavior.

Version 0.4.0 adds saved OpenAI-compatible, Anthropic Messages and Gemini REST answer connections. Transcription is independently selected between Gemini Live and an OpenAI-compatible `/audio/transcriptions` endpoint. Whisper sends four-second WAV chunks; chat, image, structured-output and transcription support depend on the configured server/model. Local OpenAI-compatible servers may omit keys. Synthetic protocol and Electron workflow checks do not certify every actual vendor or server.

The workspace itself opens as an always-on-top floating tool window without a normal taskbar entry. Minimize leaves a small floating bar with the user's Crowkeet logo, following the supplied ParakeetAI photographs. Clicking the logo restores the workspace; adjacent controls open settings or the answer panel. A tray menu offers additional recovery and quit actions. Opening or minimizing the app never starts recording; the user starts a session explicitly.

Use the selected connections for transcription and generation. Credentials stay in Electron main memory and use Windows-backed safeStorage for persistence. No dependency on ParakeetAI accounts, billing, cookies, or private APIs.

Original private prompts and backend routing are unavailable. Equivalent product behavior is an implementation objective, not verified backend or pixel equivalence. Gemini live transcription has provider-specific limits.

## Brand Commitments

The user requested "same to same" ParakeetAI behavior and interface and subsequently named the app **Crowkeet AI**. Use that name in the main window, overlay and executable. Preserve the reference's familiar desktop layout and compact overlay rather than inventing a new visual direction. Identify this as an independent implementation with user-configured providers.

The user supplied transparent black and white raven-with-headphones logos. Use the black logo in light mode and the white logo in dark mode. Follow the effective Windows theme when system mode is selected. The floating overlay remains dark and uses the white logo. Preserve the supplied artwork.

## Evidence on Hand

Reference installer: ../ParakeetAI-Setup-3.10.43.exe. Current handoff: ../analysis/native-runtime-review/HANDOFF.md. Architecture: ../analysis/full-re/REPORT.md. Audio: ../analysis/audio-ai-review/REPORT.md. Native semantics: ../analysis/native-runtime-review/NATIVE-SEMANTICS.md. CSS reference: ../analysis/source/dist/renderer/style.css.

## Open Decisions

A user API key was connected and saved through the app. Real-provider checks use only synthetic input and isolated profiles. Do not request, print or embed the key in project source or chat.
