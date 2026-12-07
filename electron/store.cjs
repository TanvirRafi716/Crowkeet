const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, createHash } = require('node:crypto');
const { answerMarkdown } = require('./structured.cjs');
const { providerConfig } = require('./providers.cjs');

const DEFAULTS = Object.freeze({
  answerModel: 'gemini-3.5-flash-lite',
  answerProviderId: 'gemini',
  transcriptionProviderId: 'gemini',
  liveModel: 'gemini-3.5-transcribe-live',
  language: 'auto',
  answerLanguage: 'Auto',
  answerLength: 'Balanced',
  answerFormat: 'Balanced',
  answerTone: 'Simple',
  useStarMethod: false,
  useFillerWords: false,
  structuredAnswers: true,
  contextScope: 'full',
  smartAutoAnswer: true,
  vocabulary: '',
  mockVoice: true,
  autoAnswer: true,
  autoAnswerSource: 'both',
  openOverlayOnStart: true,
  microphone: true,
  systemAudio: true,
  microphoneId: '',
  displayId: '',
  privateMode: true,
  overlayOpacity: 96,
  fontSize: 15,
  theme: 'light',
  zoom: 100,
  clickThrough: false,
  overlayDisplayId: '',
  overlayAnchor: 'remember',
  overlayHeight: 480,
  transcriptVisible: true,
  transcriptMinimized: false,
  overlayTranscript: false,
  meetingDetection: false,
  recoverAudio: true,
});

const SESSION_KEYS = ['answerModel', 'answerLength', 'answerLanguage', 'answerFormat', 'answerTone', 'useStarMethod', 'useFillerWords', 'structuredAnswers', 'contextScope'];
function sessionPreferences(input = {}, defaults = DEFAULTS) {
  const cleaned = cleanSettings(input);
  return Object.fromEntries(SESSION_KEYS.map(key => [key, cleaned[key] ?? defaults[key] ?? DEFAULTS[key]]));
}

function validId(id) {
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id)) throw new Error('Invalid session ID.');
  return id;
}

function cleanSettings(input = {}) {
  const result = {};
  for (const [key, value] of Object.entries(input)) {
    if (!Object.hasOwn(DEFAULTS, key)) continue;
    if (typeof value !== typeof DEFAULTS[key]) throw new Error(`Invalid setting: ${key}`);
    if (typeof value === 'string' && value.length > (key === 'vocabulary' ? 5000 : 180)) throw new Error('Setting is too long.');
    result[key] = value;
  }
  if (result.theme && !['light', 'dark', 'system'].includes(result.theme)) throw new Error('Choose a valid theme.');
  if (result.autoAnswerSource !== undefined && !['both', 'microphone', 'system'].includes(result.autoAnswerSource)) throw new Error('Choose microphone, system audio, or both for automatic answers.');
  for (const key of ['answerProviderId', 'transcriptionProviderId']) if (result[key] !== undefined && result[key] !== 'gemini' && !/^[a-f0-9-]{36}$/i.test(result[key])) throw new Error('Choose a saved provider.');
  for (const [key, values] of Object.entries({ answerLength: ['Concise', 'Balanced', 'Detailed'], answerFormat: ['Bullets', 'Balanced', 'Paragraph'], answerTone: ['Simple', 'Formal', 'Casual'], contextScope: ['full', 'recent'], overlayAnchor: ['remember', 'top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-right'] })) {
    if (result[key] !== undefined && !values.includes(result[key])) throw new Error(`Choose a valid ${key}.`);
  }
  if (result.overlayOpacity !== undefined) result.overlayOpacity = Math.min(100, Math.max(35, Math.round(result.overlayOpacity)));
  if (result.fontSize !== undefined) result.fontSize = Math.min(22, Math.max(12, Math.round(result.fontSize)));
  if (result.zoom !== undefined) result.zoom = Math.min(150, Math.max(75, Math.round(result.zoom)));
  if (result.overlayHeight !== undefined) result.overlayHeight = Math.min(1000, Math.max(260, Math.round(result.overlayHeight)));
  for (const key of ['overlayOpacity', 'fontSize', 'zoom', 'overlayHeight']) {
    if (result[key] !== undefined && !Number.isFinite(result[key])) throw new Error('Setting must be a finite number.');
  }
  for (const key of ['answerModel', 'liveModel']) {
    if (result[key] !== undefined && !/^[a-zA-Z0-9._-]{1,150}$/.test(result[key])) throw new Error('Invalid model name.');
  }
  return result;
}

function sessionMarkdown(session) {
  const rows = [`# ${session.title}`, '', `Created: ${session.createdAt}`, '', '## Context', '', session.context || 'No context added.', '', '## Transcript', ''];
  for (const turn of session.transcript) rows.push(`**${turn.source === 'microphone' ? 'You' : 'Other speaker'}** (${new Date(turn.createdAt).toLocaleTimeString()}): ${turn.text}`, '');
  rows.push('## Conversation', '');
  for (const message of session.messages) rows.push(`### ${message.role === 'user' ? 'You' : 'Assistant'}`, '', answerMarkdown(message) || '(No response)', '');
  if (session.notes) rows.push('## Notes', '', session.notes);
  return rows.join('\n');
}

class LocalStore {
  constructor(directory) {
    this.directory = directory;
    this.file = path.join(directory, 'workspace.json');
    fs.mkdirSync(directory, { recursive: true });
    const fresh = () => ({ settings: { ...DEFAULTS }, encryptedKey: '', models: [], sessions: [], documents: [], providers: [], windowState: {} });
    this.data = fresh();
    if (fs.existsSync(this.file)) {
      try {
        const loaded = JSON.parse(fs.readFileSync(this.file, 'utf8'));
        if (!loaded || typeof loaded !== 'object' || Array.isArray(loaded)) throw new Error('Invalid workspace data.');
        const sessions = loaded.sessions ?? [];
        const models = loaded.models ?? [];
        if (!Array.isArray(sessions) || !Array.isArray(models)) throw new Error('Invalid workspace data.');
        for (const target of sessions) {
          if (!target || typeof target.title !== 'string' || !Array.isArray(target.transcript) || !Array.isArray(target.messages) || !Array.isArray(target.documents)) throw new Error('Invalid session data.');
          validId(target.id);
        }
        const settings = { ...DEFAULTS, ...cleanSettings(loaded.settings) };
        for (const target of sessions) {
          target.preferences = sessionPreferences(target.preferences, settings);
          target.company ??= ''; target.jobDescription ??= ''; target.jobPostUrl ??= ''; target.mockInterview ??= false;
        }
        const documents = Array.isArray(loaded.documents) ? loaded.documents.filter(doc => doc && typeof doc.id === 'string' && /^[a-f0-9-]{36}$/i.test(doc.id) && typeof doc.name === 'string' && typeof doc.text === 'string').slice(0, 100) : [];
        const providers = [];
        for (const item of Array.isArray(loaded.providers) ? loaded.providers.slice(0, 20) : []) {
          try { validId(item.id); const config = providerConfig(item); providers.push({ id: item.id, ...config, encryptedKey: typeof item.encryptedKey === 'string' ? item.encryptedKey : '', requiresKey: item.requiresKey !== false }); } catch { /* Preserve valid connections if one saved provider is malformed. */ }
        }
        this.data = { settings, encryptedKey: typeof loaded.encryptedKey === 'string' ? loaded.encryptedKey : '', sessions, models, documents, providers, windowState: loaded.windowState && typeof loaded.windowState === 'object' ? loaded.windowState : {} };
      } catch {
        const backup = path.join(directory, `workspace-unreadable-${Date.now()}.json`);
        fs.copyFileSync(this.file, backup);
        this.data = fresh();
        this.warning = 'Saved workspace could not be read. A backup was kept in the data folder.';
      }
    }
  }

  save() {
    clearTimeout(this.timer);
    const temporary = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify(this.data), { mode: 0o600 });
    fs.renameSync(temporary, this.file);
  }

  scheduleSave() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      try { this.save(); } catch { this.warning = 'Could not save the workspace. Check available disk space.'; }
    }, 500);
  }

  session(id) {
    const session = this.data.sessions.find(item => item.id === validId(id));
    if (!session) throw new Error('Session no longer exists.');
    return session;
  }

  create(input = {}) {
    const session = {
      id: randomUUID(), title: String(input.title || 'Untitled session').slice(0, 160),
      mode: ['Interview', 'Meeting', 'Coding', 'General'].includes(input.mode) ? input.mode : 'Interview',
      context: String(input.context || '').slice(0, 100000),
      company: String(input.company || '').slice(0, 250),
      jobDescription: String(input.jobDescription || '').slice(0, 60000),
      jobPostUrl: String(input.jobPostUrl || '').slice(0, 2048),
      mockInterview: input.mockInterview === true,
      preferences: sessionPreferences(input.preferences, this.data.settings),
      documents: Array.isArray(input.documents) ? input.documents.slice(0, 8).map(doc => ({ name: String(doc.name).slice(0, 180), text: String(doc.text).slice(0, 60000) })) : [],
      notes: '', createdAt: new Date().toISOString(), endedAt: null,
      transcript: [], messages: [], duration: 0,
    };
    this.data.sessions.unshift(session);
    this.save();
    return session;
  }

  update(id, input) {
    const session = this.session(id);
    for (const key of ['title', 'notes', 'context']) {
      if (input[key] !== undefined) {
        if (typeof input[key] !== 'string') throw new Error(`Invalid ${key}.`);
        session[key] = input[key].slice(0, key === 'title' ? 160 : 100000);
      }
    }
    if (input.preferences !== undefined) session.preferences = sessionPreferences(input.preferences, session.preferences || this.data.settings);
    this.save();
    return session;
  }

  delete(id) {
    const target = this.session(id);
    this.data.sessions = this.data.sessions.filter(item => item.id !== id);
    this.save();
    for (const message of target.messages) for (const image of message.screenshots || []) {
      if (/^[a-f0-9-]{36}$/i.test(image.id)) fs.rmSync(path.join(this.directory, 'screenshots', `${image.id}.jpg`), { force: true });
    }
  }

  addDocuments(documents, kind = 'reference') {
    const added = [];
    for (const document of documents) {
      const digest = createHash('sha256').update(document.text).digest('hex');
      let saved = this.data.documents.find(item => item.digest === digest && item.kind === kind);
      if (!saved) {
        if (this.data.documents.length >= 100) throw new Error('Your library holds up to 100 documents. Remove one before importing more.');
        saved = { id: randomUUID(), name: String(document.name).slice(0, 180), text: String(document.text).slice(0, 60000), truncated: !!document.truncated, kind: kind === 'resume' ? 'resume' : 'reference', digest };
        this.data.documents.push(saved);
      }
      added.push(saved);
    }
    this.save();
    return added;
  }

  clearTranscript(id) {
    const target = this.session(id);
    target.transcript = []; target.transcriptClearedAt = new Date().toISOString();
    this.save(); return target;
  }

  saveScreenshot(id, data) {
    validId(id);
    const directory = path.join(this.directory, 'screenshots');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, `${id}.jpg`), Buffer.from(data, 'base64'));
  }

  screenshot(sessionId, id) {
    validId(id);
    const target = this.session(sessionId);
    if (!target.messages.some(message => message.screenshots?.some(image => image.id === id))) throw new Error('Screenshot is not part of this session.');
    const file = path.join(this.directory, 'screenshots', `${id}.jpg`);
    if (!fs.existsSync(file)) throw new Error('This screenshot is unavailable on this device.');
    return { id, preview: `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}` };
  }
}

module.exports = { LocalStore, DEFAULTS, cleanSettings, sessionPreferences, SESSION_KEYS, sessionMarkdown };
