import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Switch } from '@astryxdesign/core/Switch';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, AudioLines, Sparkles, Play, Pause, Square, ScanLine, Copy, Volume2, Send, Mic, MicOff, PanelTop, PanelLeft, Download, X, Check, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { Action, AnswerPreferences, Confirm, EmptyPane, ErrorNotice, Meter, TakeScreenshot, duration } from '../components';
import { AnswerDiagram } from '../Diagram';
import { bridge } from '../bridge';
import type { Session, Settings, Source, SourceStatus, Screenshot, Message, Model } from '../types';

export function Markdown({ text }: { text: string }) {
  return <article className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a: ({ children, href }) => <a href={href} onClick={event => { event.preventDefault(); if (href) void bridge.invoke('openLink', { url: href }); }}>{children}</a>,
  }}>{text}</ReactMarkdown></article>;
}

export function AnswerBody({ message }: { message: Message }) {
  return <>{message.text && <Markdown text={message.text} />}{message.detail?.steps.length ? <VStack gap={2}><Heading level={3}>Key steps</Heading><ol className="answer-steps">{message.detail.steps.map((step, index) => <li key={index}>{step}</li>)}</ol></VStack> : null}{message.detail?.code && <Markdown text={`\`\`\`${message.detail.language.replace(/[^\w+-]/g, '')}\n${message.detail.code}\n\`\`\``} />}{message.detail?.explanation && <Markdown text={message.detail.explanation} />}{message.detail?.diagram && <AnswerDiagram diagram={message.detail.diagram} />}</>;
}

function SavedScreenshots({ message, sessionId }: { message: Message; sessionId: string }) {
  const [images, setImages] = useState<Screenshot[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const load = async () => {
    if (loading || images.length) return;
    setLoading(true); setError('');
    const results = await Promise.allSettled((message.screenshots || []).map(image => bridge.invoke<Screenshot>('getScreenshot', { sessionId, id: image.id })));
    setImages(results.filter(result => result.status === 'fulfilled').map(result => result.value));
    if (results.some(result => result.status === 'rejected')) setError('Some screenshots are unavailable on this device.');
    setLoading(false);
  };
  if (!message.screenshots?.length) return null;
  return <details className="saved-screenshots" onToggle={event => { if (event.currentTarget.open) void load(); }}><summary>{message.screenshots.length} saved screenshot{message.screenshots.length === 1 ? '' : 's'}</summary><VStack gap={3} paddingBlock={3}>{loading && <p role="status">Loading screenshots…</p>}{images.map((image, index) => <img key={image.id} src={image.preview} alt={`Attached screenshot ${index + 1}`} loading="lazy" />)}{error && <ErrorNotice error={error} />}</VStack></details>;
}

export function AnswerMessage({ message, sessionId, notify }: { message: Message; sessionId: string; notify: (text: string) => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const text = [message.text, message.detail?.steps.join('\n'), message.detail?.code, message.detail?.explanation].filter(Boolean).join('\n\n');
    try { await bridge.invoke('copy', { text }); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch (error) { notify((error as Error).message); }
  };
  const speak = () => {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const utterance = new SpeechSynthesisUtterance(message.text.replace(/[`#*]/g, ''));
    speechSynthesis.speak(utterance);
  };
  if (message.role === 'user') return <VStack className="chat-turn"><p className="user-question">{message.text}{!!message.attachmentCount && <Text type="supporting" display="block">{message.attachmentCount} screenshot{message.attachmentCount > 1 ? 's' : ''} attached</Text>}</p><SavedScreenshots message={message} sessionId={sessionId} /></VStack>;
  return <VStack className="chat-turn">
    <HStack gap={2} className="answer-meta"><Sparkles /><Text type="inherit">{message.providerName || 'Gemini'}{message.status === 'streaming' ? ' is answering…' : ''}</Text></HStack>
    <AnswerBody message={message} />
    {!message.text && message.status === 'streaming' && <p className="muted small" role="status">Thinking about your question…</p>}
    {message.error && <ErrorNotice error={message.error} />}
    {message.status === 'stopped' && <p className="muted small">Answer stopped.</p>}
    {message.text && message.status !== 'streaming' && <HStack gap={1} className="answer-actions"><Action label={copied ? 'Copied' : 'Copy answer'} icon={copied ? <Check /> : <Copy />} variant="ghost" onClick={() => void copy()} /><Action label="Read aloud" icon={<Volume2 />} iconOnly variant="ghost" onClick={speak} /></HStack>}
  </VStack>;
}

function Notes({ session, notify }: { session: Session; notify: (text: string) => void }) {
  const [value, setValue] = useState(session.notes);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => {
    const timer = setTimeout(() => {
      if (value !== session.notes) void bridge.invoke('updateSession', { id: session.id, notes: value }).catch(error => notify(error.message));
    }, 400);
    return () => clearTimeout(timer);
  }, [value, session.id, session.notes, notify]);
  useEffect(() => () => { void bridge.invoke('updateSession', { id: session.id, notes: latest.current }).catch(() => {}); }, [session.id]);
  return <textarea className="notes-area" aria-label="Session notes" placeholder="Add notes, key points, or reminders. Your notes are included in AI context." value={value} onChange={event => setValue(event.target.value)} onBlur={() => void bridge.invoke('updateSession', { id: session.id, notes: value }).catch(error => notify(error.message))} />;
}

export default function Live({ session, settings, models, detection, sources, partials, levels, starting, screenshots, setScreenshots, onBack, onStart, onPause, onEnd, onMute, muted, updateSettings, notify, providerModel }: {
  session: Session; settings: Settings; sources: Record<Source, SourceStatus>; partials: Record<Source, string>;
  levels: Record<Source, number>; starting: boolean; screenshots: Screenshot[]; setScreenshots: React.Dispatch<React.SetStateAction<Screenshot[]>>;
  onBack: () => void; onStart: () => void; onPause: () => void; onEnd: () => void; onMute: () => void; muted: boolean;
  updateSettings: (settings: Partial<Settings>) => Promise<void>; notify: (text: string) => void;
  models: Model[]; detection: string; providerModel?: string;
}) {
  const [prompt, setPrompt] = useState('');
  const [tab, setTab] = useState('Answers');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [followTranscript, setFollowTranscript] = useState(true);
  const [followAnswers, setFollowAnswers] = useState(true);
  const [clearing, setClearing] = useState(false);
  const transcriptRef = useRef<HTMLElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const hasAudio = Object.values(sources).some(status => ['listening', 'connecting', 'reconnecting'].includes(status));
  const streaming = session.messages.some(message => message.status === 'streaming');
  useEffect(() => { setElapsed(0); if (!hasAudio) return; const timer = setInterval(() => setElapsed(value => value + 1), 1000); return () => clearInterval(timer); }, [hasAudio]);
  useEffect(() => { if (followTranscript && transcriptRef.current) transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight; }, [session.transcript, partials, followTranscript]);
  useEffect(() => { if (followAnswers && answerRef.current) answerRef.current.scrollTop = answerRef.current.scrollHeight; }, [session.messages, followAnswers]);
  useEffect(() => () => { window.dispatchEvent(new Event('crowkeet:stop-voice')); }, []);
  const capture = async () => {
    setCapturing(true);
    try {
      if (screenshots.length >= 10) throw new Error('Attach at most ten screenshots.');
      const image = await bridge.invoke<Screenshot>('captureScreen');
      setScreenshots(previous => [...previous, image].slice(0, 10));
    } catch (error) { setError((error as Error).message); }
    finally { setCapturing(false); }
  };
  const send = async (question = prompt) => {
    if (sending || streaming) return;
    const next = question.trim() || (screenshots.length ? 'Explain what is on this screenshot and help me solve the question.' : 'Answer the latest question from the other speaker in the live transcript.');
    setSending(true); setError(''); setTab('Answers'); setFollowAnswers(true);
    try {
      await bridge.invoke('ask', { sessionId: session.id, prompt: next, screenshotIds: screenshots.map(image => image.id) });
      setPrompt(''); setScreenshots([]);
    } catch (error) { setError((error as Error).message); }
    finally { setSending(false); }
  };
  const onScroll = (element: HTMLElement, setFollow: (follow: boolean) => void) => setFollow(element.scrollHeight - element.scrollTop - element.clientHeight < 90);
  return <VStack className="session-shell" style={{ '--answer-size': `${settings.fontSize / 16}rem`, '--transcript-size': `${Math.max(settings.fontSize - 1, 12) / 16}rem` } as CSSProperties}>
    <HStack gap={3} vAlign="center" className="session-toolbar" wrap="wrap">
      <Action label="Back to sessions" icon={<ArrowLeft />} iconOnly variant="ghost" onClick={onBack} />
      <VStack gap={1} className="session-title"><Heading level={1}>{session.title}</Heading><HStack gap={3} className="session-meta"><Text type="inherit">{session.mode}</Text><Text type="inherit" color="inherit">{hasAudio ? 'Listening' : session.endedAt ? 'Session ended' : 'Ready to listen'}</Text></HStack></VStack>
      <Action label="Export session" icon={<Download />} iconOnly variant="ghost" onClick={() => void bridge.invoke<boolean>('exportSession', { id: session.id }).then(saved => { if (saved) notify('Session exported.'); }).catch(error => notify(error.message))} />
      <Action label="Export JSON" variant="ghost" onClick={() => void bridge.invoke('exportSession', { id: session.id, format: 'json' }).catch(error => notify(error.message))} />
      <Action label={settings.transcriptVisible ? 'Hide transcript' : 'Show transcript'} icon={<PanelLeft />} iconOnly variant="ghost" onClick={() => void updateSettings({ transcriptVisible: !settings.transcriptVisible })} />
      <Action label="Floating overlay" icon={<PanelTop />} onClick={() => void bridge.invoke('toggleOverlay').catch(error => notify(error.message))} />
      {hasAudio ? <Action label="Pause" icon={<Pause />} onClick={onPause} /> : <Action label={session.endedAt ? 'Resume session' : 'Start listening'} icon={<Play />} variant="primary" loading={starting} onClick={onStart} />}
      {!session.endedAt && <Action label="End session" icon={<Square />} variant="ghost" onClick={onEnd} disabled={starting} />}
    </HStack>
    <HStack className="session-panes">
      {settings.transcriptVisible && <VStack className={`transcript-pane ${settings.transcriptMinimized ? 'is-minimized' : ''}`}>
        <HStack hAlign="between" vAlign="center" className="pane-heading">{!settings.transcriptMinimized && <Heading level={2}>Live transcript</Heading>}<HStack gap={1}>{!settings.transcriptMinimized && <Action label="Clear transcript" icon={<Trash2 />} iconOnly variant="ghost" disabled={!session.transcript.length} onClick={() => setClearing(true)} />}<Action label={settings.transcriptMinimized ? 'Expand transcript' : 'Minimize transcript'} icon={settings.transcriptMinimized ? <ChevronRight /> : <ChevronDown />} iconOnly variant="ghost" onClick={() => void updateSettings({ transcriptMinimized: !settings.transcriptMinimized })} /></HStack></HStack>
        {!settings.transcriptMinimized && <>
        <VStack className="pane-body" ref={transcriptRef} onScroll={event => onScroll(event.currentTarget, setFollowTranscript)}>
          {!session.transcript.length && !partials.microphone && !partials.system && <EmptyPane icon={<AudioLines />} title={hasAudio ? 'Listening to the conversation' : 'Your conversation, in view'}>{hasAudio ? 'Words will appear here as you or the other speaker talk.' : 'Start listening to see live transcripts from your microphone and system audio.'}</EmptyPane>}
          {session.transcript.map(turn => <VStack key={turn.id} className="transcript-turn"><HStack gap={2} hAlign="between"><Text type="inherit"><strong className={`speaker ${turn.source === 'microphone' ? 'you' : ''}`}>{turn.source === 'microphone' ? 'You' : 'Other speaker'}</strong></Text><time className="timestamp" dateTime={turn.createdAt}>{new Date(turn.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></HStack><p>{turn.text}</p></VStack>)}
          {(['system', 'microphone'] as Source[]).map(source => partials[source] && <VStack key={source} className="transcript-turn partial"><Text type="inherit"><strong className="speaker">{source === 'microphone' ? 'You' : 'Other speaker'}</strong></Text><p>{partials[source]}</p></VStack>)}
        </VStack>
        {!followTranscript && <Action label="Latest transcript" icon={<ChevronDown />} variant="ghost" onClick={() => setFollowTranscript(true)} />}
        </>}
      </VStack>}
      <VStack className="answer-pane">
        <HStack hAlign="between" vAlign="center" className="pane-heading" wrap="wrap"><HStack gap={1} className="pane-tabs">{['Answers', 'Notes', 'Session settings'].map(item => <HStack key={item} className={tab === item ? 'active' : ''}><Action label={item} variant="ghost" onClick={() => setTab(item)} pressed={tab === item} /></HStack>)}</HStack><Switch label="Auto answer" value={settings.autoAnswer} size="sm" onChange={autoAnswer => void updateSettings({ autoAnswer })} /></HStack>
        {tab === 'Notes' ? <Notes key={session.id} session={session} notify={notify} /> : tab === 'Session settings' ? <VStack gap={4} className="pane-body"><AnswerPreferences value={session.preferences} models={models} providerModel={providerModel} onChange={preferences => void bridge.invoke('updateSession', { id: session.id, preferences }).catch(error => notify(error.message))} /><p className="muted small">Applies to this session’s next answer.</p></VStack> : <>
          <VStack className="pane-body" ref={answerRef} onScroll={event => onScroll(event.currentTarget, setFollowAnswers)}>
            {!session.messages.length && <EmptyPane icon={<Sparkles />} title={settings.autoAnswer ? 'Ready to answer automatically' : 'An answer when you need it'}>{settings.autoAnswer ? `Ask a question through ${settings.autoAnswerSource === 'both' ? 'your microphone or system audio' : settings.autoAnswerSource === 'microphone' ? 'your microphone' : 'system audio'}. Your answer appears after you pause.` : 'Ask about the conversation, attach a screenshot, or use “Answer question” to get help with what was just asked.'}</EmptyPane>}
            {session.messages.map(message => <AnswerMessage key={message.id} message={message} sessionId={session.id} notify={notify} />)}
          </VStack>
          {!followAnswers && <Action label="Latest answer" icon={<ChevronDown />} variant="ghost" onClick={() => setFollowAnswers(true)} />}
          <VStack className="composer-area">
            {!session.mockInterview && <HStack className="quick-actions" wrap="wrap"><Action label="Answer question" icon={<Sparkles />} variant="ghost" disabled={streaming || !session.transcript.length} onClick={() => void send('Answer the latest question from the other speaker in the live transcript.')} /><Action label="Summarize" variant="ghost" disabled={streaming || !session.transcript.length} onClick={() => void send('Summarize the conversation so far, including key points and action items.')} /><Action label="Follow-up" variant="ghost" disabled={streaming || !session.transcript.length} onClick={() => void send('Suggest a useful follow-up question based on the conversation so far.')} /><Action label="Make shorter" variant="ghost" disabled={streaming || !session.messages.some(message => message.role === 'assistant')} onClick={() => void send('Rewrite your previous answer more concisely.')} /></HStack>}
            {session.mockInterview && <HStack gap={2} wrap="wrap"><Action label="Next interview question" variant="ghost" disabled={streaming} onClick={() => void send('Ask the next relevant interview question.')} /><Action label="Interview feedback" variant="ghost" disabled={streaming || !session.transcript.length} onClick={() => void send('Give final constructive feedback on this interview, including strengths, gaps and next practice steps.')} /><Action label="Stop voice" variant="ghost" onClick={() => window.dispatchEvent(new Event('crowkeet:stop-voice'))} /></HStack>}
            <VStack gap={2} className="composer-box">
              {!!screenshots.length && <HStack className="attachments">{screenshots.map(image => <HStack key={image.id} className="attachment"><img src={image.preview} alt="Screenshot attached to the next question" /><Action label="Remove screenshot" icon={<X />} iconOnly variant="ghost" onClick={() => setScreenshots(previous => previous.filter(item => item.id !== image.id))} /></HStack>)}</HStack>}
              <textarea aria-label="Ask assistant" placeholder="Ask a question about the conversation…" value={prompt} onChange={event => setPrompt(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} rows={2} maxLength={24000} />
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}><HStack gap={2}><TakeScreenshot notify={setError} disabled={streaming || sending || capturing} /><Action label="Attach screenshot" icon={<ScanLine />} iconOnly variant="ghost" onClick={() => void capture()} disabled={screenshots.length >= 10} loading={capturing} /><p className="composer-hint">Enter to send. Shift Enter for a new line.</p></HStack>{streaming ? <Action label="Stop answer" icon={<Square />} onClick={() => void bridge.invoke('stopAnswer')} /> : <Action label="Send question" icon={<Send />} iconOnly variant="primary" onClick={() => void send()} loading={sending} />}</HStack>
            </VStack>
            {error && <VStack paddingBlockStart={2}><ErrorNotice error={error} /></VStack>}
          </VStack>
        </>}
      </VStack>
    </HStack>
    <HStack gap={4} hAlign="between" vAlign="center" className="audio-bar">
      <HStack gap={4}><Meter source="microphone" level={muted ? 0 : levels.microphone} status={sources.microphone} /><Meter source="system" level={levels.system} status={sources.system} /></HStack>
      <HStack gap={3}>{detection && <Text type="supporting" size="xsm">{detection === 'checking' ? 'Checking for a question…' : detection === 'no-question' ? 'No question detected' : detection === 'detected' ? 'Question detected' : 'Detection unavailable'}</Text>}{hasAudio && settings.microphone && <Action label={muted ? 'Unmute microphone' : 'Mute microphone'} icon={muted ? <MicOff /> : <Mic />} iconOnly variant="ghost" onClick={onMute} />}<Text type="inherit"><time className="elapsed">{duration(session.duration + elapsed)}</time></Text><Text type="supporting" size="xsm">{providerModel || session.preferences.answerModel}</Text></HStack>
    </HStack>
    {clearing && <Confirm title="Clear this transcript?" confirm="Clear transcript" onConfirm={() => void bridge.invoke('clearTranscript', { id: session.id }).then(() => setClearing(false)).catch(error => notify(error.message))} onCancel={() => setClearing(false)}>Listening will pause and this session’s transcript will be cleared. Answers and notes stay saved.</Confirm>}
  </VStack>;
}
