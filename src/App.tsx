import { useCallback, useEffect, useRef, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Text';
import { Plus, History as HistoryIcon, Settings as SettingsIcon, ShieldCheck, ArrowRight, FolderOpen } from 'lucide-react';
import { Action, ErrorNotice, KeyForm, TitleBar } from './components';
import { bridge } from './bridge';
import { AudioCapture } from './audio';
import { themes, defaultThemeSlug } from './astryx-themes';
import { APP_STYLES } from './styles';
import Prepare from './screens/Prepare';
import Live from './screens/Live';
import History from './screens/History';
import Settings from './screens/Settings';
import Overlay, { FloatingDock } from './screens/Overlay';
import ProviderConnections from './ProviderConnections';
import type { Bootstrap, Model, Settings as AppSettings, Session, Source, Screenshot } from './types';

type Page = 'connect' | 'new' | 'history' | 'settings' | 'live';
const isOverlay = new URLSearchParams(location.search).get('overlay') === '1';

export default function App() {
  const [data, setData] = useState<Bootstrap | null>(null);
  const [bootError, setBootError] = useState('');
  const [page, setPage] = useState<Page>('connect');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [starting, setStarting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [partials, setPartials] = useState<Record<Source, string>>({ microphone: '', system: '' });
  const [levels, setLevels] = useState<Record<Source, number>>({ microphone: 0, system: 0 });
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [detection, setDetection] = useState('');
  const capture = useRef<AudioCapture | null>(null);
  const startBusy = useRef(false);
  const listeningActions = useRef<{ start: () => Promise<void>; pause: () => Promise<void>; new: () => Promise<void> } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latestData = useRef(data); latestData.current = data;
  const mutedRef = useRef(muted); mutedRef.current = muted;
  const speaking = useRef(false);
  const voiceGeneration = useRef(0);
  const spoken = useRef(new Set<string>());
  const notify = useCallback((text: string) => { setToast(text); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 7000); }, []);
  useEffect(() => {
    if (!bridge.isDesktop) return;
    let alive = true;
    const controlAudio = (event: Event) => {
      const action: unknown = (event as CustomEvent<unknown>).detail;
      if (!isOverlay && (action === 'start' || action === 'pause' || action === 'new')) void listeningActions.current?.[action]();
    };
    window.addEventListener('crowkeet:audio-control', controlAudio);
    const stopVoice = () => { ++voiceGeneration.current; speechSynthesis.cancel(); speaking.current = false; capture.current?.setMuted(mutedRef.current); };
    const deviceChanged = () => { if (latestData.current?.settings.recoverAudio) void capture.current?.checkDevices(latestData.current.settings).catch(() => {}); };
    window.addEventListener('crowkeet:stop-voice', stopVoice);
    if (!isOverlay) navigator.mediaDevices.addEventListener('devicechange', deviceChanged);
    const unsubscribe = bridge.onEvent(event => {
      if (!alive) return;
      if (event.type === 'session') setData(previous => previous && ({ ...previous, sessions: [event.session, ...previous.sessions.filter(session => session.id !== event.session.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }));
      if (event.type === 'active') { setActiveId(event.sessionId); setPartials({ microphone: '', system: '' }); setDetection(''); }
      if (event.type === 'deleted') { setData(previous => previous && ({ ...previous, sessions: previous.sessions.filter(session => session.id !== event.sessionId) })); setActiveId(previous => previous === event.sessionId ? null : previous); }
      if (event.type === 'settings') setData(previous => previous && ({ ...previous, settings: event.settings }));
      if (event.type === 'models') setData(previous => previous && ({ ...previous, models: event.models }));
      if (event.type === 'connection') {
        setData(previous => previous && ({ ...previous, connected: event.connected, models: event.models, geminiConnected: event.geminiConnected ?? previous.geminiConnected }));
        if (event.connected) setPage(previous => previous === 'connect' ? 'new' : previous);
        if (!event.connected) { capture.current?.stop(); setPage('connect'); }
      }
      if (event.type === 'partial') setPartials(previous => ({ ...previous, [event.source]: event.text }));
      if (event.type === 'overlay') setData(previous => previous && ({ ...previous, overlayVisible: event.visible }));
      if (event.type === 'overlay-mode') setData(previous => previous && ({ ...previous, overlayMode: event.mode }));
      if (event.type === 'navigate' && !isOverlay) setPage(event.page);
      if (event.type === 'audio-status') {
        setData(previous => previous && ({ ...previous, sources: event.sources }));
        if (Object.values(event.sources).every(status => status === 'off')) { capture.current?.stop(); if (!isOverlay) stopVoice(); setLevels({ microphone: 0, system: 0 }); setPartials({ microphone: '', system: '' }); setDetection(''); }
        if (event.error) notify(event.error);
        if (Object.values(event.sources).some(status => status === 'error') && !isOverlay) { capture.current?.stop(); void bridge.invoke('stopLive').catch(() => {}); }
      }
      if (event.type === 'screenshot' && !isOverlay) { setScreenshots(previous => [...previous, event.image].slice(-10)); setPage('live'); notify('Screenshot attached to your next question.'); }
      if (event.type === 'documents') setData(previous => previous && ({ ...previous, documents: event.documents }));
      if (event.type === 'providers') setData(previous => previous && ({ ...previous, providers: event.providers, geminiConnected: event.geminiConnected }));
      if (event.type === 'meeting') { setData(previous => previous && ({ ...previous, meetingDetected: event.app })); if (!isOverlay) notify(`${event.app} detected. Prepare a session when you are ready.`); }
      if (event.type === 'detection') setDetection(event.status);
      if (event.type === 'error') notify(event.message);
    });
    void bridge.invoke<Bootstrap>('bootstrap').then(result => {
      if (!alive) return;
      setData(result); setActiveId(result.activeId); setPage(result.activeId ? 'live' : result.connected ? 'new' : 'connect');
      if (result.warning) notify(result.warning);
    }).catch(error => { if (alive) setBootError(error.message); });
    return () => { alive = false; unsubscribe(); window.removeEventListener('crowkeet:audio-control', controlAudio); window.removeEventListener('crowkeet:stop-voice', stopVoice); navigator.mediaDevices.removeEventListener('devicechange', deviceChanged); if (!isOverlay) stopVoice(); capture.current?.stop(); clearTimeout(toastTimer.current); };
  }, [notify]);

  const connected = (result: { models: Model[]; settings: AppSettings }) => {
    setData(previous => previous && ({ ...previous, connected: true, models: result.models, settings: result.settings }));
    if (page === 'connect') setPage('new');
  };
  const updateSettings = async (input: Partial<AppSettings>) => {
    try { const settings = await bridge.invoke<AppSettings>('settings', input); setData(previous => previous && ({ ...previous, settings })); }
    catch (error) { notify((error as Error).message); }
  };
  const activeSession = data?.sessions.find(session => session.id === activeId);
  const providerModel = data?.providers.find(provider => provider.id === data.settings.answerProviderId)?.model;
  useEffect(() => {
    if (isOverlay || !activeSession?.mockInterview || !data?.settings.mockVoice || !Object.values(data.sources).includes('listening')) return;
    const message = activeSession.messages.findLast(item => item.role === 'assistant');
    if (!message || message.kind !== 'interviewer' || message.status !== 'done' || !message.text || spoken.current.has(message.id)) return;
    spoken.current.add(message.id);
    const generation = ++voiceGeneration.current;
    speechSynthesis.cancel(); speaking.current = true; capture.current?.setMuted(true);
    const utterance = new SpeechSynthesisUtterance(message.text.replace(/[`#*]/g, ''));
    const languages: Record<string, string> = { Bengali: 'bn-BD', English: 'en-US', Hindi: 'hi-IN', Spanish: 'es-ES', French: 'fr-FR', German: 'de-DE', Portuguese: 'pt-BR', Japanese: 'ja-JP', Chinese: 'zh-CN', Arabic: 'ar-SA' };
    utterance.lang = languages[activeSession.preferences.answerLanguage] || (data.settings.language === 'auto' ? navigator.language : data.settings.language);
    const finish = () => { if (voiceGeneration.current === generation) { speaking.current = false; capture.current?.setMuted(mutedRef.current); } };
    utterance.onend = finish; utterance.onerror = finish; speechSynthesis.speak(utterance);
  }, [activeSession, data?.settings.mockVoice, data?.sources]);
  const openSession = async (session: Session) => {
    try {
      if (activeId !== session.id) capture.current?.stop();
      await bridge.invoke('openSession', { id: session.id });
      setActiveId(session.id); setScreenshots([]); setPage('live');
    } catch (error) { notify((error as Error).message); }
  };
  const start = async (sessionId = activeId) => {
    if (!data || startBusy.current) return;
    if (!data.settings.microphone && !data.settings.systemAudio) {
      void bridge.invoke('reportAudioError', { message: 'Enable microphone or system audio in Settings first.' }).catch(() => {});
      return;
    }
    startBusy.current = true;
    setStarting(true); setMuted(false);
    capture.current?.stop();
    const audio = new AudioCapture((source, rms) => setLevels(previous => ({ ...previous, [source]: rms })), source => {
      if (latestData.current?.settings.recoverAudio) {
        notify(`Reconnecting ${source === 'microphone' ? 'microphone' : 'system audio'}…`);
        void audio.recover(source, latestData.current.settings).then(() => { if (capture.current === audio && !audio.isStopped) notify('Audio source reconnected.'); }).catch(() => {
          audio.stop(); void bridge.invoke('stopLive').catch(() => {}); notify('Audio could not reconnect. Press Resume and check device permissions.');
        });
      } else { notify('Audio disconnected. Press Resume to reconnect.'); audio.stop(); void bridge.invoke('stopLive').catch(() => {}); }
    });
    capture.current = audio;
    try {
      if (!sessionId) {
        const session = await bridge.invoke<Session>('createSession', { title: `Conversation ${new Date().toLocaleString()}`, mode: 'Interview' });
        sessionId = session.id;
        setActiveId(session.id); setScreenshots([]); setPage('live');
      }
      await bridge.invoke('prepareCapture', { sessionId });
      const current = await bridge.invoke<Bootstrap>('bootstrap');
      const target = current.sessions.find(session => session.id === sessionId);
      const captureSettings = target?.mockInterview ? { ...current.settings, microphone: true, systemAudio: false } : current.settings;
      const sources = await audio.acquire(captureSettings);
      await bridge.invoke('startLive', { sessionId, sources });
      await audio.start();
      if (current.settings.openOverlayOnStart) await bridge.invoke('showOverlay');
      if (target?.mockInterview && !target.messages.some(message => message.role === 'assistant')) await bridge.invoke('ask', { sessionId, prompt: 'Begin the mock interview. Introduce yourself briefly and ask the first relevant question.' });
    } catch (error) {
      audio.stop(); void bridge.invoke('stopLive').catch(() => {});
      const message = (error as Error).message;
      const explanation = /permission|notallowed|denied/i.test(message) ? 'Audio access was denied. Allow microphone/screen access in Windows Settings, then try again.' : message;
      void bridge.invoke('reportAudioError', { message: explanation.slice(0, 650) }).catch(() => notify(explanation));
    } finally { startBusy.current = false; setStarting(false); }
  };
  const pause = async () => {
    window.dispatchEvent(new Event('crowkeet:stop-voice'));
    capture.current?.stop();
    try { await bridge.invoke('stopLive'); setPartials({ microphone: '', system: '' }); }
    catch (error) { notify((error as Error).message); }
  };
  const end = async () => {
    window.dispatchEvent(new Event('crowkeet:stop-voice'));
    capture.current?.stop();
    try { await bridge.invoke('endSession', { id: activeId }); setPartials({ microphone: '', system: '' }); setScreenshots([]); notify('Session saved. You can find it in Sessions.'); }
    catch (error) { notify((error as Error).message); }
  };
  listeningActions.current = { start: () => start(), pause, new: () => start(null) };
  const isDock = isOverlay && data?.overlayMode === 'dock';
  const mode = isOverlay && !isDock ? 'dark' : data?.settings.theme || 'light';
  const shell = !bridge.isDesktop ? <VStack gap={4} className="desktop-required"><Heading level={1}>Open Crowkeet AI on Windows</Heading><p className="muted">This app uses a desktop bridge for encrypted API keys, system audio, screenshots, and the floating overlay.</p><p>Run <code>npm run dev</code> from the project folder, or open the portable Windows executable.</p></VStack> : bootError ? <VStack padding={6}><ErrorNotice error={bootError} /></VStack> : !data ? <VStack padding={6}><p role="status">Opening your workspace…</p></VStack> : isDock ? <FloatingDock notify={notify} connected={data.connected} answering={!!activeSession?.messages.some(message => message.status === 'streaming')} /> : isOverlay ? <Overlay session={activeSession} connected={data.connected} onConnected={connected} settings={data.settings} sources={data.sources} partials={partials} updateSettings={updateSettings} notify={notify} /> : <VStack className="app-root">
    <TitleBar />
    {page === 'connect' ? <VStack className="connection-page" vAlign="center"><KeyForm onConnected={connected} /><VStack gap={4} className="content"><ProviderConnections compact providers={data.providers} selectedId={data.settings.answerProviderId} geminiConnected={data.geminiConnected} onConnected={connected} notify={notify} /></VStack>{!!data.sessions.length && <HStack hAlign="center" paddingBlock={4}><Action label="Open saved sessions" icon={<FolderOpen />} variant="ghost" onClick={() => setPage('history')} /></HStack>}</VStack> : <>
      {page !== 'live' && <HStack as="nav" aria-label="Main navigation" hAlign="between" vAlign="center" className="shell-nav"><HStack className="nav-tabs">
        <ButtonNav label="New session" icon={<Plus />} active={page === 'new'} onClick={() => setPage(data.connected ? 'new' : 'connect')} />
        <ButtonNav label="Sessions" icon={<HistoryIcon />} active={page === 'history'} onClick={() => setPage('history')} />
        <ButtonNav label="Settings" icon={<SettingsIcon />} active={page === 'settings'} onClick={() => setPage(data.connected ? 'settings' : 'connect')} />
      </HStack>{activeSession && !activeSession.endedAt ? <Action label="Return to session" icon={<ArrowRight />} variant="ghost" onClick={() => setPage('live')} /> : <HStack gap={2} className="connection-tag"><ShieldCheck /><p>{data.connected ? data.settings.answerProviderId === 'gemini' ? 'Gemini connected' : `${data.providers.find(provider => provider.id === data.settings.answerProviderId)?.name || 'Provider'} connected` : 'Local history'}</p></HStack>}</HStack>}
      {page === 'live' && activeSession ? <Live session={activeSession} settings={data.settings} models={data.models} providerModel={providerModel} detection={detection} sources={data.sources} partials={partials} levels={levels} starting={starting} screenshots={screenshots} setScreenshots={setScreenshots} onBack={() => setPage('history')} onStart={() => void start()} onPause={() => void pause()} onEnd={() => void end()} onMute={() => { capture.current?.setMuted(speaking.current || !muted); setMuted(!muted); }} muted={muted} updateSettings={updateSettings} notify={notify} /> : <VStack key={page} className="workspace-scroll">
        {page === 'new' && <Prepare settings={data.settings} models={data.models} providerModel={providerModel} library={data.documents} updateSettings={updateSettings} notify={notify} onCreated={async session => { setActiveId(session.id); setScreenshots([]); setPage('live'); await start(session.id); }} />}
        {page === 'history' && <History sessions={data.sessions} onOpen={session => void openSession(session)} onCreate={() => setPage(data.connected ? 'new' : 'connect')} notify={notify} />}
        {page === 'settings' && <Settings settings={data.settings} models={data.models} library={data.documents} providers={data.providers} geminiConnected={data.geminiConnected} shortcutStatus={data.shortcutStatus} onChange={updateSettings} onConnected={connected} notify={notify} />}
      </VStack>}
    </>}
  </VStack>;
  return <Theme theme={themes[defaultThemeSlug]} mode={mode}><style>{APP_STYLES}</style>{shell}{toast && <HStack role="status" className="toast" gap={3}><p>{toast}</p><Action label="Dismiss notification" variant="ghost" onClick={() => setToast('')} /></HStack>}</Theme>;
}

function ButtonNav({ label, icon, active, onClick }: { label: string; icon: React.ReactNode; active: boolean; onClick: () => void }) {
  return <HStack className={active ? 'selected-action' : ''}><Action label={label} icon={icon} variant="ghost" onClick={onClick} current={active} /></HStack>;
}
