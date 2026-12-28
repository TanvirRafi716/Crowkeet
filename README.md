<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/branding/crowkeet-white.png">
  <img src="public/branding/crowkeet-black.png" width="76" alt="">
</picture>

# Crowkeet

**A Windows desktop assistant for live conversations, meetings, and interview practice.** Follow a transcript, ask questions about what you heard, and save the answers alongside your notes. Bring your own AI provider and keep your session history on your PC.

**[Download for Windows x64](https://github.com/TanvirRafi716/Crowkeet/releases/latest)** · [User guide](docs/usage.md) · [Changelog](CHANGELOG.md)

## Get started

1. Download `Crowkeet-0.4.1-x64.exe` from [Releases](https://github.com/TanvirRafi716/Crowkeet/releases/tag/v0.4.1). If an older copy is running, quit it from the Windows tray. Run the portable EXE directly.
2. Enter a [Gemini API key](https://aistudio.google.com/apikey) or select **Connect another provider**. You can choose separate providers for answers and transcription.
3. Select **New session**, give it a name, and optionally attach a résumé, meeting agenda, or reference document.
4. Choose **Microphone only** for practice, **System audio only** for remote speakers, or **Mic + system audio** for both. Select **Start session** when everyone has agreed to transcription.
5. Choose **End session** to save your work and return to **Sessions**. From there, reopen a conversation, start another, or change settings.

## What you can do

| Task | How Crowkeet helps |
| --- | --- |
| Follow a conversation | Read live transcripts in a floating window. Audio labels distinguish the microphone from system audio; they do not identify individual speakers. |
| Ask about your screen | Use **Take SS** to send the selected display to a vision model, or attach a screenshot to a written question. |
| Prepare for an interview | Attach a job description and résumé, practice spoken questions, and review feedback. |
| Work with documents | Add PDF, DOCX, Markdown, or plain-text files as context for answers. |
| Review your notes | Search saved sessions, resume a discussion, or export to Markdown or JSON. |

## Provider setup

In **Settings → Answer providers**, choose Gemini, an OpenAI-compatible endpoint, Anthropic Messages, or Gemini REST. For a custom endpoint, enter its base URL and API key, then select an available model or enter the exact model ID. Image input requires a vision-capable model.

In **Settings → Transcription provider**, choose Gemini Live or an OpenAI-compatible server that supports `/audio/transcriptions`. A chat-only endpoint can answer questions but cannot transcribe audio. Providers may charge for transcription, answers, and connection tests.

## Privacy and storage

- Session text and notes are stored locally as JSON. Remembered API keys use Windows-backed encryption. Find your active workspace under **Settings → Open data folder**.
- Selected audio goes to your transcription provider. Questions, included context, and submitted images go to your answer provider. Review the provider’s retention policy before sharing sensitive material.
- **Take SS captures the entire selected display.** Close sensitive windows first. Windows capture protection varies by recording and screen-sharing software.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + Space` | Show or hide the floating overlay |
| `Ctrl + Shift + Enter` | Answer the latest question |
| `Ctrl + Shift + S` | Attach a screenshot to the next question |
| `Ctrl + Shift + H` | Show or hide the workspace |
| `Ctrl + Shift + M` | Toggle mouse passthrough for the overlay |

## Run from source

Use **Windows x64**, **Node.js 22.13+**, npm, and Git. Crowkeet uses Electron, React, TypeScript, Vite, and Astryx.

```powershell
git clone https://github.com/TanvirRafi716/Crowkeet.git
cd Crowkeet
npm ci
npm run dev
```

For a production build and local checks:

```powershell
npm run build
npm test
npm run test:ui
npm run package
```

The portable executable is written to `release/`. The [user guide](docs/usage.md#build-and-verify) covers additional checks for provider routing, screenshots, and Windows packaging.
