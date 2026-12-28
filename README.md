# Crowkeet

A Windows desktop conversation assistant powered by your own **Gemini API key** or a saved **OpenAI-compatible, Anthropic Messages or Gemini REST connection**. There is no app login, signup, subscription server, or ParakeetAI account dependency.

## Run

Open [Crowkeet-0.4.0-x64.exe](release/Crowkeet-0.4.0-x64.exe). Quit any older Crowkeet or Parakeet Gemini instance from the Windows tray before starting this build. The app opens as a floating window above other apps, without a normal Windows taskbar button. On first launch, paste a key from [Google AI Studio](https://aistudio.google.com/apikey), or choose **Connect another provider**. “Remember on this device” encrypts keys using Electron safeStorage backed by Windows. Existing remembered connections are restored automatically.

To run from source, install Node.js 22.13 or newer, then:

```powershell........
npm ci
npm run build
npm start
```

For development:

```powershell
npm run dev
```

If your npm policy disables install scripts, the Electron runtime may need its explicit installation step:

```powershell
node node_modules/electron/install.js
```

## Use

1. Connect Gemini, or save another provider with its API format, Base URL, exact model ID and key. Gemini checks the key by listing models; custom connections are saved without making a request. Their **Test** action generates a short answer and can incur provider charges.
2. Create a session with a name, type, background/context, and optional documents.
3. Choose microphone, system audio, or both. **Auto answer** defaults to on, with **Mic + system audio** as its source. For a call, choose **System audio only**; to ask questions aloud, choose **Microphone only**.
4. Press **Start session**. Listening starts and the floating overlay opens automatically. Speak a question and pause to receive an answer. Existing sessions use **Start listening** or **Resume session**.
5. Press **Take SS** to capture and answer a question visible on your screen in one click. **Attach screenshot** remains available for adding an image to a typed question.
6. Use the overlay's **Pause listening**, **Resume listening**, **Auto answer**, and source selector without returning to the workspace. **Floating overlay** or **Ctrl + Shift + Space** shows/hides it. Settings can disable opening it automatically.
7. Press **End session** in the workspace or overlay to save and return to **Sessions**. Reopen the conversation, start a new session, or open **Settings**.

Press **Minimize** to keep a small floating bar on the desktop. Drag it by the dotted grip on the left. Select the raven to restore the workspace, the sliders to open Settings, or the window icon to open the answer panel. Minimizing keeps an active session listening. The answer panel has its own **Minimize to floating bar** control. The app also has a Windows tray icon for reopening its windows or quitting.

### Provider connections in 0.4.0

**Settings → Answer providers** saves multiple connections and selects which one handles typed answers, **Take SS**, question detection and mock interviews. Choose OpenAI-compatible, Anthropic Messages or Gemini REST, then enter the server's Base URL and exact model ID. HTTP is supported only on localhost; local OpenAI-compatible servers may omit a key. Changing a saved connection's destination requires re-entering its key.

Choose transcription independently in **Settings → Transcription provider**. Gemini Live requires its own connected Gemini key. An OpenAI-compatible connection can instead send four-second audio chunks to `/audio/transcriptions`, using its saved transcription model (default `whisper-1`). This requires a server that supports that endpoint; a chat-only server cannot transcribe. Pause listening before changing its transcription connection. A separate Gemini key is unnecessary when both answers and transcription use supported custom connections.

Streaming chat, screenshots and structured answers depend on the selected server and model supporting their respective API fields. The **Test** action checks a short text answer, not image or transcription support. Actual vendor/local-server compatibility has not been established by the synthetic routing checks; see [VERIFICATION.md](VERIFICATION.md).

### One-click screen answers in 0.3.1

Connect an answer provider with image support, show the question on your display, then click **Take SS** on the preparation page, in the workspace or in the floating answer window. The minimized bar also has a screenshot icon with the **Take SS** tooltip. A session and microphone/system audio are not required.

Crowkeet briefly hides its own windows, captures the display selected in **Settings → Screenshot display** and sends that screenshot to the selected answer provider to solve the visible question. The floating answer window opens automatically. Your existing session is reused; when none exists or the previous one ended, a new **Screen questions** session is saved without starting audio. The screenshot and answer remain in local history. Existing typed drafts and manually attached images are preserved.

This action captures the whole selected display rather than a cropped region. Place the question on that display before clicking. Unreadable or missing question content is handled by asking for a clearer view. A capture failure restores the previous windows and shows an error; another **Take SS** click retries. The action waits while an answer is streaming. **Ctrl + Shift + S** still attaches an image for a later typed request.

### Added in 0.3.0

- Open **Answer settings for this session** during preparation, or **Session settings** during a session, to choose its model, answer length/language, bullets/paragraphs, tone, STAR method, spoken transitions and structured output. Global defaults apply to new sessions; existing sessions keep their saved choices.
- Interview preparation includes company/role, job description and public job-page import. Resume/reference imports stay in a reusable local library. Choose a resume and all/none/custom reference documents; up to eight documents attach to a session. Removing a library item preserves existing session copies.
- **Practice with an AI interviewer** starts a Gemini mock interview using the microphone. Installed Windows voices read interviewer questions; the microphone is muted during automatic playback. Next-question, feedback and stop-voice controls are available. This is a text-based Gemini interviewer with Windows speech, not the original realtime voice service.
- **Detect questions before answering** skips speech without a question or request. It uses an extra Gemini generation request; disable it to answer after every selected-source speech pause. Manual answers pause automatic triggering for five seconds. Detection failures visibly fall back to answering the speech.
- Structured answers can show separate steps, code, explanation and a diagram. Copy and export include those sections. Full transcript context is the default, including reopened sessions; **Recent conversation** remains an option. A transcript above 2,000,000 characters produces a visible limit error rather than silently dropping its beginning. Provider limits still apply.
- Up to ten screenshots can accompany a request, within a 24 MB aggregate base64-data limit. Submitted images are saved locally and can be viewed from their history entry or included in Markdown/JSON export. Older entries that saved only attachment counts cannot recover those images.
- Show/hide/minimize or clear the workspace transcript. Clearing requires confirmation and pauses listening; answers and notes remain. The overlay options menu can show its transcript.
- Settings include overlay display/position/height, remembered placement, workspace zoom and mouse passthrough. Overlay and dock retain native zoom; answer font size controls overlay reading size. **Ctrl + Shift + M** toggles passthrough; the tray's **Enable overlay clicks** action restores access. The minimized logo bar stays clickable.
- Audio recovery attempts to replace an ended source. Permission/activation failures require Resume. Vocabulary entries such as `Kubernetes = kube er netes` correct final transcript text and guide answers; they do not retrain or bias the speech recognizer.
- Optional meeting reminders match visible Zoom, Teams, Webex and supported browser titles. Detection never starts recording and does not establish that a call is active. Enable it in Settings.

Use headphones to reduce echo when capturing both microphone and desktop audio. Microphone capture uses Chromium echo cancellation; this edition does not ship the proprietary native Sonora processor.

### Screen sharing

**Settings → Protect app windows from screen capture** is on by default. It requests Windows capture exclusion for both the main app and floating overlay. Native affinity and actual Windows desktop capture are tested: protected windows disappear and expose synthetic content behind them, including at 80% overlay opacity. This cannot guarantee invisibility in every meeting, recording or remote-desktop app.

For a meeting, share the specific browser or editor window and check the meeting app's sharing preview before starting. Use **Ctrl + Shift + H** to hide the main app and **Ctrl + Shift + Space** to hide the overlay when needed. Test the exact sharing app and mode you intend to use; a successful Windows flag check alone does not establish that participants cannot see the app.

## Features

- Streaming Gemini answers with conversation, context documents, notes, and screenshot input.
- Separate microphone and system-audio transcription streams, labelled “You” and “Other speaker.”
- Dedicated Gemini Transcribe Live support and a configurable Native Audio Live fallback.
- AudioWorklet processing into 16-bit mono PCM at 16 kHz, with live source levels.
- Bounded audio buffering, connection timeouts, automatic reconnection and periodic live-session renewal.
- Preparation modes for interviews, meetings, coding, and general conversations.
- PDF, DOCX, TXT and Markdown context documents, with visible limits.
- Local session history, search, notes, resume, copy and Markdown/JSON export through the desktop bridge.
- Floating workspace and answer window with no normal Windows taskbar entry. Minimize leaves a movable logo bar; clicking its logo restores the workspace. A tray menu provides another way to reopen or quit the app.
- Automatically opened, always-on-top, movable, resizable answer window; configurable opacity and answer font size, pause/resume, source selection and streamed-answer scrolling. Sessions can also start/end directly in this window.
- Automatic answers from microphone, system audio, or both. Speech fragments are grouped after a pause; questions arriving during an answer wait for it to finish.
- Light, dark and Windows themes; microphone and display preferences.
- The user-supplied black raven logo in light mode and white raven logo in dark mode. Windows theme selection follows the effective system mode; the dark floating overlay always uses the white logo.
- Windows capture-protection preference. Effectiveness depends on the capture application and OS.
- Screen actions and global shortcuts. Unavailable shortcuts are reported in Settings.

| Action | Shortcut |
| --- | --- |
| Answer latest question | Ctrl + Shift + Enter |
| Show/hide overlay | Ctrl + Shift + Space |
| Attach screenshot | Ctrl + Shift + S |
| Show/hide main app | Ctrl + Shift + H |
| Toggle overlay mouse passthrough | Ctrl + Shift + M |

## Models and cost

Custom connections use their saved model IDs; the model discovery and migration below apply to Gemini. Answer and transcription providers can bill separately. Local-server support and costs depend on the server you configure....

The app lists the models available to your key and lets you choose or enter model IDs in Settings. A valid Gemini key does not guarantee quota or access to every model. Enable the Gemini API and any required billing in your Google project.

The initial answer-model preference is `gemini-3.5-flash-lite`, and the initial live-transcription preference is `gemini-3.5-transcribe-live`. Connection selects available alternatives if the preferred IDs are absent from the model list. Existing settings using the retired initial `gemini-2.5-flash` default migrate to a current available model on startup. These are preferences, not hardcoded entitlement assumptions.

The dedicated Transcribe Live path uses text output. Native Audio Live models use audio output with input transcription; their generated audio is discarded and can still incur provider charges. Auto answer requests generation after speech from its selected sources pauses for roughly 1.2 seconds. Additional transcription fragments extend that pause; pending speech waits when another answer is streaming. Pause, Stop answer, disabling Auto answer, or changing its source cancels pending requests. Live transcription runs a connection for each enabled audio source.

Live Transcribe does not provide speaker diarization or word-level timestamps. “You” and “Other speaker” are assigned from audio sources, not voice identity. A call with several remote participants shares the other-speaker label. Live connections renew after nine minutes and reconnect with a bounded five-second audio buffer; renewal is not a guarantee of lossless transcription. Smart question detection adds a separate Gemini request before each automatically generated answer.

## Data and credentials

`%APPDATA%\Crowkeet\workspace.json` stores sessions, settings, model metadata and an encrypted key when remembering is enabled. Crowkeet looks for saved data in `Crowkeet`, `Crowkeet AI`, then `Parakeet Gemini`. A blank file or default settings alone take lower priority than saved data. Existing workspaces are opened in place. Check the active folder through **Settings → Open data folder**.

API keys stay in the Electron main process after entry. The renderer receives connection status, not decrypted keys. Saved keys have no plaintext fallback; remembering can be disabled if Windows encryption is unavailable. Session text is stored locally as JSON. Selected audio goes to the configured transcription provider; questions, context and screenshots go to the selected answer provider. Gemini requests go directly to Google's API.

IPC uses an explicit method allowlist, checks the owning window and main frame, and validates privileged inputs. Context isolation and sandboxing are enabled; Node integration is disabled in product windows. No ParakeetAI cookies, tokens, account information, telemetry, or private API endpoints are used.

## Reference and equivalence

The implementation is new code informed by `../analysis/native-runtime-review/HANDOFF.md`, recovered client reports and the supplied renderer's visual tokens. The original installer and analysis remain unchanged.

For the source-and-executable delivery ZIP and GitHub upload instructions, read [GITHUB.md](GITHUB.md). Executables belong in GitHub Release assets; `.gitignore` keeps them out of ordinary source commits.

The same-to-same feature target is incomplete. [FEATURE-PARITY.md](FEATURE-PARITY.md) records the 0.2.1 baseline and the 0.3.0 implementation: 17 recorded groups implemented, four improved with explicit differences and five still missing. These counts are not a completeness percentage.

This is an independent implementation, not a patched original or a claim of exact equivalence. ParakeetAI's private backend, prompts, billing, cloud sync, voice enrollment, multi-speaker diarization, native output-device capture, Sonora DSP and automatic updates are not reproduced. Meeting-window reminders and provider/Windows mock interviews differ from the original service/native paths. Speech quality, model answers and language support depend on the configured providers. Earlier synthetic-input checks against the real Gemini service are recorded in `VERIFICATION.md`. Physical-device capture quality and capture protection still require validation on the user's devices.

## Build and verify

```powershell
npm test
npm run build
npm run test:ui
npm run test:parity
npm run test:screenshot
npm run test:providers
npm run test:capture
npm run package
npm run test:package
node scripts/check-package.cjs --portable
```

Unit tests exercise persistence, malformed data, settings, provider request construction, streaming, live transcript events, redaction, buffering, PCM framing and automatic-answer scheduling. UI smoke tests use real Electron windows and synthetic fixture data, including simulated provider responses for one-click start, queued questions and overlay controls. They do not send a key to Google or capture the user's microphone. The separate capture check uses Windows desktop capture and saves only the controlled synthetic window rectangle. Test profiles and reports go into `test-results/`; review screenshots go into `.impeccable/review/`.

`npm run package` creates an unsigned portable Windows x64 executable. `npm run package:dir` creates the unpacked desktop distribution. The build requires network access for dependencies and Electron-builder packaging tools if they are not cached.

The package check compares shipped main/preload/provider code with current source, starts the executable with a clean test profile, verifies the launched archive and checks its bundled document/WebSocket dependencies. The default command starts the unpacked app; `--portable` starts the portable launcher and verifies its extracted archive against that distribution.

### Background checks with Gemini

After connecting and remembering a key in the app, run these checks against the packaged application:

```powershell
node scripts/background-check.cjs
node scripts/pipeline-check.cjs
node scripts/pipeline-check.cjs --system
```

These checks make real Gemini requests and can incur provider charges. They use isolated profiles, synthetic questions, an arithmetic image and Windows-generated speech. They do not record the physical microphone or desktop. The pipeline check verifies one-click start and the automatically opened overlay, feeds synthetic speech through the renderer's audio worklet and IPC while the app is hidden, and waits for an automatic answer without submitting a question. Default mode checks microphone speech; `--system` checks the other-speaker path. Pause must release audio tracks and stop transcription. Test profiles seed only the saved encrypted credential and its Windows encryption metadata, then clear both when the check exits. Reports are `test-results/live-validation-latest.json`, `test-results/pipeline-latest.json` and `test-results/pipeline-system-latest.json`.
