<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/branding/crowkeet-white.png">
  <img src="public/branding/crowkeet-black.png" width="88" alt="Crowkeet logo">
</picture>

# Crowkeet

**Your conversations. Your AI provider. Your workspace.**

A local-first Windows desktop assistant for meetings, live conversations, and interview preparation—featuring real-time transcription, contextual AI answers, and one-click screen questions in a floating overlay.

<p>
  <a href="https://github.com/TanvirRafi716/Crowkeet/releases/latest">
    <img src="https://img.shields.io/github/v/release/TanvirRafi716/Crowkeet?display_name=tag&style=flat-square&color=2563eb" alt="Latest release">
  </a>
  <img src="https://img.shields.io/badge/platform-Windows%20x64-0f172a?style=flat-square" alt="Platform: Windows x64">
  <img src="https://img.shields.io/badge/Electron-40-47848f?style=flat-square" alt="Electron 40">
  <img src="https://img.shields.io/badge/React-19-149eca?style=flat-square" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square" alt="TypeScript 5.9">
</p>

<p>
  <a href="https://github.com/TanvirRafi716/Crowkeet/releases/latest"><strong>Download for Windows x64</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="docs/usage.md">User Guide</a>
  &nbsp;&middot;&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/TanvirRafi716/Crowkeet/issues">Report an Issue</a>
</p>

</div>

---

Bring your own AI provider connection, keep your session history locally on your PC, and stay focused without switching windows. No Crowkeet account or sign-up required.

> [!NOTE]
> **Local-first, not necessarily offline.** Session history, notes, and settings are stored locally on your machine, while selected audio, prompts, document context, and screenshots are sent to the AI providers you configure. Provider usage charges may apply.

## Overview

| Area | Details |
| :--- | :--- |
| **Platform** | Windows x64 (portable `.exe`, no Node.js required) |
| **Answer Providers** | Gemini, OpenAI-compatible, Anthropic Messages, Gemini REST |
| **Transcription** | Gemini Live or OpenAI-compatible `/audio/transcriptions` endpoint |
| **Storage** | Local JSON workspace + Windows-backed encrypted credential storage |
| **Stack** | Electron, React, TypeScript, Vite, Astryx |

## Key Features

- **Live Dual-Source Transcription** — Capture microphone audio, system audio, or both simultaneously with distinct source labels.
- **Contextual AI Answers** — Ask questions manually or enable automatic answers after speech pauses, grounded in live transcripts, notes, and attached documents.
- **One-Click Screen Questions (`Take SS`)** — Capture your selected display and query a vision-capable model immediately, even without starting an audio session.
- **Floating Overlay Workspace** — Keep answers above active windows, customize overlay placement and height, toggle mouse passthrough, or collapse to a compact draggable bar.
- **Interview Preparation** — Load a résumé and job description, configure response style (length, tone, STAR format, spoken transitions), and practice with an AI interviewer using Windows speech playback.
- **Reusable Document Library** — Import PDF, DOCX, Markdown, and plain-text files locally for fast context reuse across sessions.
- **Session History & Export** — Search past sessions, resume discussions, keep session notes, and export conversations (including images) to Markdown or JSON.
- **Independent Provider Routing** — Save multiple provider profiles and assign answers and transcription independently.

## Quick Start

### 1. Download & Launch

Download the portable Windows x64 executable (`Crowkeet-<version>-x64.exe`) from [GitHub Releases](https://github.com/TanvirRafi716/Crowkeet/releases/latest) and run it directly. If an older instance is running, quit it from the Windows system tray first.

> [!IMPORTANT]
> The portable executable is currently **unsigned**. Only run binaries downloaded from a source you trust.

### 2. Connect an AI Provider

Enter a [Gemini API key](https://aistudio.google.com/apikey) or select **Connect another provider** during first-run setup. You can configure separate connections for **Answers** and **Transcription** at any time in **Settings**.

### 3. Start a Session

1. Click **New session** and give it a title.
2. *(Optional)* Attach a résumé, meeting agenda, job description, or reference documents.
3. Choose an audio source: **Microphone only**, **System audio only**, or **Mic + system audio**.
4. Confirm participant consent for transcription, then select **Start session**.
5. Follow live transcripts and AI answers in the floating overlay. Select **End session** to save and return to **Sessions**.

> [!TIP]
> **Only need help with what is on your screen?** Click **Take SS** with any image-capable answer provider—no audio session required.

## AI Provider Configuration

Crowkeet separates **Answer** and **Transcription** providers so you can mix cloud APIs and local endpoints.

| Capability | Supported Providers | Notes |
| :--- | :--- | :--- |
| **Answers** (`Settings → Answer providers`) | Gemini, OpenAI-compatible, Anthropic Messages, Gemini REST | Supports model discovery or manual model IDs. Screenshots require a vision-capable model. Local OpenAI-compatible servers may omit an API key (`http://` is restricted to `localhost`). |
| **Transcription** (`Settings → Transcription provider`) | Gemini Live, OpenAI-compatible (`/audio/transcriptions`) | Chat-only endpoints cannot transcribe audio. Answers, transcription, connection tests, and auto-detection may be billed separately by your provider. |

For detailed configuration instructions, see the [Provider Setup Guide](docs/usage.md#provider-connections-in-040).

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Space</kbd> | Show or hide the floating overlay |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Enter</kbd> | Answer the latest question |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd> | Attach a screenshot to the next question |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>H</kbd> | Show or hide the main workspace |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>M</kbd> | Toggle mouse passthrough on the overlay |

Shortcut conflicts with other apps are surfaced in **Settings**. You can also reopen windows or exit Crowkeet from the Windows system tray menu.

## Privacy, Security & Responsible Use

- **Local Workspace Storage** — Sessions, notes, preferences, and submitted screenshots stay on your machine. Open the active directory via **Settings → Open data folder**.
- **Encrypted Credentials** — Saved API keys are encrypted via Windows-backed Electron `safeStorage`. Decrypted keys remain inside the Electron main process and are never returned to the renderer or included in exports.
- **Provider Data Policies** — Audio is sent to your configured transcription provider; prompts, attached context, and screenshots are sent to your answer provider. Review each provider's data retention terms before sharing sensitive material.
- **Full-Display Capture** — **Take SS** captures the entire selected display rather than a cropped region. Close sensitive windows beforehand.
- **Capture Protection Limits** — Windows capture protection is enabled by default, but visibility behavior varies across screen-sharing, recording, and remote-desktop tools. Verify with your exact setup rather than assuming invisibility.
- **Consent & Compliance** — Use transcription and AI assistance only where permitted, with participant consent, and in accordance with meeting or interview policies.

<details>
<summary><strong>Current Limitations &amp; Scope</strong></summary>

- Audio labels distinguish microphone input from system audio; they do **not** perform speaker enrollment or multi-speaker diarization.
- Transcription accuracy, streaming support, model capabilities, quotas, and language coverage depend on the providers you connect.
- Cloud sync and automatic updates are not included.
- Crowkeet is an independent implementation and is not an official ParakeetAI client or a guarantee of exact feature equivalence. See [FEATURE-PARITY.md](FEATURE-PARITY.md) and [VERIFICATION.md](VERIFICATION.md) for documented scope and test evidence.

</details>

## Run & Build from Source

### Prerequisites

- **OS:** Windows x64
- **Runtime:** Node.js **22.13+**, npm, and Git
- **Provider:** At least one supported AI provider connection for answers and/or transcription

### Development Setup

```powershell
git clone https://github.com/TanvirRafi716/Crowkeet.git
cd Crowkeet
npm ci
npm run dev
```

### Production Build & Packaging

```powershell
# Build and launch locally
npm run build
npm start

# Verify and package a portable Windows x64 executable into release/
npm test
npm run test:ui
npm run package
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite renderer and Electron app in development mode |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle |
| `npm start` | Launch the built Electron application |
| `npm test` | Run unit tests (`node --test`) |
| `npm run test:ui` | Run Electron UI smoke tests with synthetic fixtures |
| `npm run test:providers` | Verify provider routing with synthetic fixtures |
| `npm run test:screenshot` | Verify screenshot capture workflows |
| `npm run test:capture` | Verify Windows capture protection with controlled fixtures |
| `npm run package` | Build the portable Windows x64 `.exe` in `release/` |
| `npm run package:dir` | Build an unpacked desktop distribution |

> Packaging may download `electron-builder` artifacts if they are not already cached. For the full verification suite—including checks that issue billable provider requests—see [Build and verify](docs/usage.md#build-and-verify).

## Documentation

| Document | Description |
| :--- | :--- |
| [User Guide](docs/usage.md) | Setup, sessions, provider connections, screen questions, and troubleshooting |
| [Changelog](CHANGELOG.md) | Release history and version notes |
| [Feature Coverage](FEATURE-PARITY.md) | Implemented workflows and documented differences |
| [Verification Notes](VERIFICATION.md) | Test evidence, scope, and known boundaries |
| [Packaging & Publishing](GITHUB.md) | Source publishing and release asset checklist |

## Contributing & Feedback

- **Bug reports & feature requests:** [Open an issue](https://github.com/TanvirRafi716/Crowkeet/issues) with your Crowkeet version, Windows version, reproduction steps, and expected behavior. For provider issues, include the API format and model ID—**never share API keys, private transcripts, or unredacted screenshots**.
- **Pull requests:** Keep changes focused, run the relevant test scripts above, and include verification details in your PR description.
