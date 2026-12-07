import { useState } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Switch } from '@astryxdesign/core/Switch';
import { BriefcaseBusiness, Users, Code2, MessageSquare, Paperclip, FileText, Play, ShieldCheck } from 'lucide-react';
import { Action, AnswerPreferences, AutoAnswerPreferences, ErrorNotice, SelectField, TakeScreenshot, LANGUAGES } from '../components';
import { bridge } from '../bridge';
import type { ContextDocument, Settings, Session, Model, AnswerPreferences as Preferences } from '../types';

export default function Prepare({ settings, models, library, updateSettings, onCreated, notify, providerModel }: {
  settings: Settings; updateSettings: (settings: Partial<Settings>) => Promise<void>; onCreated: (session: Session) => Promise<void>;
  models: Model[]; library: ContextDocument[]; notify: (text: string) => void; providerModel?: string;
}) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState('Interview');
  const [context, setContext] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState('custom');
  const [resumeId, setResumeId] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobPostUrl, setJobPostUrl] = useState('');
  const [importingJob, setImportingJob] = useState(false);
  const [mockInterview, setMockInterview] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>({ ...settings });
  const documents = library.filter(document => mode === 'Interview' && document.id === resumeId || document.kind !== 'resume' && (selectionMode === 'all' || selectionMode === 'custom' && selected.includes(document.id || '')));
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const attach = async (kind = 'reference') => {
    setImporting(true); setError('');
    try {
      const docs = await bridge.invoke<ContextDocument[]>('importDocument', { kind });
      if (kind === 'resume') { if (docs[0]?.id) setResumeId(docs[0].id); }
      else { setSelectionMode('custom'); setSelected(previous => [...new Set([...previous, ...docs.map(document => document.id || '')])]); }
    } catch (error) { setError((error as Error).message); }
    finally { setImporting(false); }
  };
  const importPosting = async () => {
    setImportingJob(true); setError('');
    try { const result = await bridge.invoke<{ text: string; title: string; url: string }>('importJob', { url: jobPostUrl }); setJobDescription(result.text); setJobPostUrl(result.url); }
    catch (error) { setError((error as Error).message); }
    finally { setImportingJob(false); }
  };
  const create = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      if (documents.length > 8) throw new Error('Choose at most eight documents for this session. Select Custom to reduce the selection.');
      if (mode === 'Interview' && mockInterview) await updateSettings({ microphone: true, systemAudio: false, autoAnswer: true, autoAnswerSource: 'microphone' });
      await onCreated(await bridge.invoke<Session>('createSession', { title: title.trim() || `${mode === 'Interview' && mockInterview ? 'Mock interview' : mode} session`, mode, context, documents, company, jobDescription, jobPostUrl, mockInterview: mode === 'Interview' && mockInterview, preferences }));
    }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  };
  return <VStack className="content">
    <VStack gap={2} className="page-heading"><Heading level={1}>Prepare your session</Heading><p className="muted small">A little context makes every answer more useful.</p><HStack gap={3} vAlign="center" wrap="wrap"><TakeScreenshot notify={notify} /><p className="muted small">Answer a question on your screen. No session setup or audio needed.</p></HStack></VStack>
    <HStack className="prepare-layout" vAlign="start">
      <VStack className="prepare-main">
        <VStack gap={4} className="form-section">
          <TextInput label="Session name" value={title} onChange={setTitle} placeholder="e.g. Frontend interview with Acme" width="100%" />
          <VStack gap={2}><Heading level={2}>What are you preparing for?</Heading><HStack className="mode-options" wrap="wrap">
            {[{ label: 'Interview', icon: <BriefcaseBusiness /> }, { label: 'Meeting', icon: <Users /> }, { label: 'Coding', icon: <Code2 /> }, { label: 'General', icon: <MessageSquare /> }].map(item => <HStack key={item.label} className={mode === item.label ? 'selected-action' : ''}><Action label={item.label} icon={item.icon} onClick={() => setMode(item.label)} pressed={mode === item.label} /></HStack>)}
          </HStack></VStack>
        </VStack>
        {mode === 'Interview' && <VStack gap={4} className="form-section">
          <TextInput label="Company / role" value={company} onChange={setCompany} placeholder="e.g. Acme — Frontend engineer" width="100%" />
          <HStack gap={2} vAlign="end"><TextInput label="Job-post URL" value={jobPostUrl} onChange={setJobPostUrl} placeholder="https://…" width="100%" /><Action label="Import job" onClick={() => void importPosting()} loading={importingJob} disabled={!jobPostUrl.trim()} /></HStack>
          <TextArea label="Job description" value={jobDescription} onChange={setJobDescription} rows={4} width="100%" placeholder="Import a public job page or paste its text." />
          <Switch label="Practice with an AI interviewer" description="Gemini asks questions and gives feedback. Windows reads questions aloud; the microphone waits during playback." value={mockInterview} onChange={setMockInterview} />
        </VStack>}
        <VStack gap={4} className="form-section">
          <TextArea label="Session context" value={context} onChange={setContext} placeholder="Your background, role, job description, agenda, or anything the assistant should know…" rows={5} width="100%" />
          <HStack hAlign="between" vAlign="center" wrap="wrap"><Heading level={2}>Resume & document library</Heading><HStack gap={2}><Action label="Add resume" onClick={() => void attach('resume')} loading={importing} /><Action label="Add documents" icon={<Paperclip />} onClick={() => void attach()} loading={importing} /></HStack></HStack>
          {mode === 'Interview' && <SelectField label="Resume" value={resumeId} options={[{ value: '', label: 'No resume' }, ...library.filter(document => document.kind === 'resume').map(document => ({ value: document.id || '', label: document.name }))]} onChange={setResumeId} />}
          <SelectField label="Reference documents" value={selectionMode} options={[{ value: 'all', label: 'All reference documents' }, { value: 'none', label: 'No reference documents' }, { value: 'custom', label: 'Choose documents' }]} onChange={setSelectionMode} />
          {selectionMode === 'custom' && library.filter(document => document.kind !== 'resume').map(document => <HStack key={document.id} gap={2} vAlign="center" className="document-row"><FileText /><label className="document-name"><HStack gap={2} vAlign="center"><input type="checkbox" checked={selected.includes(document.id || '')} onChange={event => setSelected(previous => event.target.checked ? [...previous, document.id || ''] : previous.filter(id => id !== document.id))} />{document.name}</HStack></label></HStack>)}
          <p className={documents.length > 8 ? 'error' : 'muted small'}>{documents.length} / 8 selected. PDF, DOCX, TXT or Markdown, up to 15 MB each. Imports stay in your local library.</p>
        </VStack>
        <details className="form-section"><summary>Answer settings for this session</summary><VStack gap={4} paddingBlock={4}><AnswerPreferences value={preferences} models={models} providerModel={providerModel} onChange={patch => setPreferences(previous => ({ ...previous, ...patch }))} /><p className="muted small">Saved with this session. Changing defaults later will not change these choices.</p></VStack></details>
        <VStack gap={4} className="form-section">
          <SelectField label="Spoken language" value={settings.language} options={LANGUAGES} onChange={language => void updateSettings({ language })} />
          <HStack className="context-fields"><Switch label="Microphone" description="Transcribe your voice" value={settings.microphone} onChange={microphone => void updateSettings({ microphone })} /><Switch label="System audio" description="Transcribe the other speaker" value={settings.systemAudio} onChange={systemAudio => void updateSettings({ systemAudio })} /></HStack>
          <AutoAnswerPreferences settings={settings} onChange={updateSettings} />
          <Switch label="Open floating overlay when listening starts" value={settings.openOverlayOnStart} onChange={openOverlayOnStart => void updateSettings({ openOverlayOnStart })} />
        </VStack>
        <VStack gap={4} paddingBlock={5}><ErrorNotice error={error} /><HStack hAlign="between" vAlign="center"><p className="muted small">Starts listening with your selected audio sources.</p><Action label="Start session" icon={<Play />} variant="primary" size="md" loading={busy} disabled={!settings.microphone && !settings.systemAudio} onClick={() => void create()} /></HStack></VStack>
      </VStack>
      <VStack as="aside" gap={5} className="prepare-aside">
        <VStack gap={2}><Heading level={2}>Ready when you are</Heading><p>Listen to the conversation. Get answers from its context. Capture your screen when a question needs a closer look.</p></VStack>
        <VStack gap={2}><Heading level={2}>Keyboard shortcuts</Heading><VStack className="shortcuts" gap={1}>
          <HStack hAlign="between" className="shortcut-row"><p>Get an answer</p><kbd>Ctrl Shift Enter</kbd></HStack>
          <HStack hAlign="between" className="shortcut-row"><p>Show overlay</p><kbd>Ctrl Shift Space</kbd></HStack>
          <HStack hAlign="between" className="shortcut-row"><p>Screenshot</p><kbd>Ctrl Shift S</kbd></HStack>
          <HStack hAlign="between" className="shortcut-row"><p>Show / hide app</p><kbd>Ctrl Shift H</kbd></HStack>
        </VStack></VStack>
        <HStack gap={2} vAlign="start"><ShieldCheck /><p>Session history stays on your computer. Only the content needed for your request goes to Gemini.</p></HStack>
      </VStack>
    </HStack>
  </VStack>;
}
