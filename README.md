<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/branding/crowkeet-white.png">
  <img src="public/branding/crowkeet-black.png" width="76" alt="Crowkeet raven wearing headphones">
</picture>

# Crowkeet

### Your conversations. Your AI provider. Your workspace.

Crowkeet is a **local-first Windows desktop assistant** for meetings, live conversations, and interview practice. Follow live transcripts, ask questions about your screen, and get contextual AI answers in a floating overlay—without leaving the app you are working in.

Bring your own AI connection. Keep your session history on your PC. No Crowkeet account or signup required.

**[Download for Windows x64](https://github.com/TanvirRafi716/Crowkeet/releases/latest)** · [User guide](docs/usage.md) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/TanvirRafi716/Crowkeet/issues)

> **Local-first, not necessarily offline.** Sessions are stored locally, but selected audio, questions, context, and images are sent to the providers you configure. Provider charges may apply.

## At a glance

| | |
| --- | --- |
| Platform | Windows x64 · portable executable |
| Answer providers | Gemini, OpenAI-compatible, Anthropic Messages, Gemini REST |
| Transcription | Gemini Live or a compatible `/audio/transcriptions` endpoint |
| Session storage | Local JSON workspace on your PC |
| Built with | Electron · React · TypeScript · Vite · Astryx |

## What you can do

| Feature | What it does |
| --- | --- |
| **Live transcription** | Follow microphone audio, system audio, or both, with separate source labels. |
| **Contextual AI answers** | Ask a question manually or enable automatic answers after speech pauses. Include transcripts, notes, and reference documents. |
| **One-click screen questions** | Select **Take SS** to capture your selected display and ask a vision-capable model about it—even without starting audio. |
| **Floating workspace** | Keep answers above other windows, adjust the overlay, or minimize to a compact draggable bar. |
| **Interview preparation** | Add a résumé and job description, set answer preferences, and practice with an AI interviewer and Windows speech playback. |
| **Document context** | Import PDF, DOCX, Markdown, and plain-text files into a reusable local library. |
| **Saved sessions** | Search history, resume a discussion, keep notes, and export conversations to Markdown or JSON. |
| **Flexible connections** | Save multiple providers and choose answers and transcription independently. |

## Quick start

### 1. Download and open

Download the portable Windows x64 `.exe` from [Releases](https://github.com/TanvirRafi716/Crowkeet/releases/latest) and run it directly. You do not need Node.js to use the packaged app. If an older copy is running, quit it from the Windows tray first.

The executable is **unsigned**. Only run downloads from a source you trust.

### 2. Connect your provider

Enter a [Gemini API key](https://aistudio.google.com/apikey), or select **Connect another provider**. You can configure separate connections for AI answers and audio transcription.

### 3. Start a session

1. Select **New session** and give it a name.
2. Optionally add a résumé, agenda, job description, or reference document.
3. Choose **Microphone only**, **System audio only**, or **Mic + system audio**.
4. Obtain everyone's consent to transcription, then select **Start session**.
5. Follow the transcript and answers in the floating overlay. Select **End session** to save your work and return to **Sessions**.

**Just asking about your screen?** Use **Take SS** with an image-capable answer provider. No audio session is required.

## Connect your AI providers

### Answers

Open **Settings → Answer providers** to select Gemini or save an OpenAI-compatible, Anthropic Messages, or Gemini REST connection. For custom connections, provide the base URL, API key when required, and a supported model ID. Use model discovery where available or enter the exact ID yourself.

- Screenshots require an **image-capable model**.
- Streaming and structured answers depend on your server and model.
- Local OpenAI-compatible servers may omit an API key. Plain HTTP is supported only on localhost.

### Transcription

Open **Settings → Transcription provider** and choose:

- **Gemini Live**, using a connected Gemini key.
- **OpenAI-compatible transcription**, using a server that supports `/audio/transcriptions`.

A chat-only endpoint cannot transcribe audio. Answers and transcription may be billed separately; connection tests and automatic question detection can also incur charges.

See the [provider setup guide](docs/usage.md#provider-connections-in-040) for details.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + Space` | Show or hide the floating overlay |
| `Ctrl + Shift + Enter` | Answer the latest question |
| `Ctrl + Shift + S` | Attach a screenshot to the next question |
| `Ctrl + Shift + H` | Show or hide the workspace |
| `Ctrl + Shift + M` | Toggle mouse passthrough for the overlay |

If another app has reserved a shortcut, Crowkeet reports its availability in **Settings**. The Windows tray menu also lets you reopen windows or quit the app.

## Privacy, storage, and responsible use

- **Local history:** sessions, notes, settings, and submitted screenshots are saved in your local workspace. Use **Settings → Open data folder** to find the active location.
- **Encrypted credentials:** remembered API keys use Windows-backed Electron `safeStorage`. Decrypted keys stay in the Electron main process rather than being returned to the renderer.
- **Provider-bound requests:** selected audio goes to the transcription provider; questions, included context, and submitted images go to the answer provider. Review each provider's retention policy before sharing sensitive material.
- **Full-display screenshots:** **Take SS captures the entire selected display**, not a cropped region. Close sensitive windows before using it.
- **Capture protection has limits:** Windows capture protection is enabled by default, but behavior varies across screen-sharing, recording, and remote-desktop software. Check your exact sharing setup rather than assuming the app is invisible.
- **Consent matters:** use transcription and AI assistance only where permitted, with the consent of everyone involved and in line with meeting or interview rules.

### Current limitations

Audio labels distinguish microphone input from system audio; they do **not** identify individual speakers. Transcription quality, model capabilities, quotas, and language support depend on your providers. Cloud sync, automatic updates, speaker enrollment, and multi-speaker diarization are not included.

Crowkeet is an independent implementation, not an official ParakeetAI client or a claim of exact feature equivalence. See [feature coverage](FEATURE-PARITY.md) and [verification notes](VERIFICATION.md) for implementation boundaries and tested behavior.

## Run from source

### Requirements

- Windows x64
- Node.js **22.13 or newer**, npm, and Git
- A supported AI provider connection for answers and/or transcription

### Development

```powershell
git clone https://github.com/TanvirRafi716/Crowkeet.git
cd Crowkeet
npm ci
npm run dev
```

### Build and test

```powershell
npm run build
npm start
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run unit tests. |
| `npm run test:ui` | Run Electron UI smoke tests with synthetic fixtures. |
| `npm run test:providers` | Check provider routing with synthetic fixtures. |
| `npm run test:screenshot` | Check screenshot workflows. |
| `npm run test:capture` | Check Windows capture protection with controlled fixtures. |
| `npm run package` | Build the portable Windows x64 executable in `release/`. |
| `npm run package:dir` | Build the unpacked desktop distribution. |

For a typical verification and packaging run:

```powershell
npm test
npm run test:ui
npm run package
```

Packaging may download Electron-builder tools if they are not cached. For the full verification sequence and checks that make billable provider requests, read [Build and verify](docs/usage.md#build-and-verify).

## Documentation

| Guide | Contents |
| --- | --- |
| [User guide](docs/usage.md) | Setup, sessions, provider connections, screen questions, and troubleshooting details. |
| [Changelog](CHANGELOG.md) | Changes by release. |
| [Feature coverage](FEATURE-PARITY.md) | Implemented workflows and known differences from the reference product. |
| [Verification notes](VERIFICATION.md) | Test evidence, scope, and limitations. |
| [Packaging and publishing](GITHUB.md) | Source publishing and release-asset instructions. |

## Feedback and contributions

Found a bug or have a feature idea? [Open an issue](https://github.com/TanvirRafi716/Crowkeet/issues) with your Crowkeet version, Windows version, steps to reproduce, and expected behavior. For provider issues, include the API format and model ID, but **never share API keys, private transcripts, or unredacted screenshots**.

For code changes, keep the scope focused, run the relevant checks, and describe how you verified the change in your pull request.
