import { useEffect, useRef, type CSSProperties } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Switch } from '@astryxdesign/core/Switch';
import { Selector } from '@astryxdesign/core/Selector';
import { useTheme } from '@astryxdesign/core/theme';
import { ArrowUpRight, Sparkles, Square, Pause, Play, ShieldCheck, ShieldOff, Settings2, PanelTop } from 'lucide-react';
import { Action, ANSWER_SOURCES, EmptyPane, KeyForm, TakeScreenshot, TitleBar } from '../components';
import { AnswerBody } from './Live';
import { bridge } from '../bridge';
import type { Model, Session, Settings, Source, SourceStatus } from '../types';

export function FloatingDock({ notify, connected, answering }: { notify: (text: string) => void; connected: boolean; answering: boolean }) {
  const { mode } = useTheme();
  return <HStack role="toolbar" aria-label="Crowkeet AI floating bar" className="app-root floating-dock" hAlign="between" vAlign="center" gap={1}>
    <Action label="Open settings" icon={<Settings2 />} iconOnly variant="ghost" onClick={() => void bridge.invoke('restoreMain', { page: 'settings' }).catch(error => notify(error.message))} />
    <Action label="Open Crowkeet AI" icon={<img src={`./branding/crowkeet-${mode === 'dark' ? 'white' : 'black'}.png`} alt="" aria-hidden="true" draggable={false} className="brand-logo" />} iconOnly variant="ghost" onClick={() => void bridge.invoke('restoreMain').catch(error => notify(error.message))} />
    {connected && <TakeScreenshot notify={notify} disabled={answering} iconOnly />}
    <Action label="Show answers" icon={<PanelTop />} iconOnly variant="ghost" onClick={() => void bridge.invoke('showOverlay').catch(error => notify(error.message))} />
  </HStack>;
}

export default function Overlay({ session, connected, onConnected, settings, sources, partials, updateSettings, notify }: {
  session?: Session; connected: boolean; onConnected: (result: { models: Model[]; settings: Settings }) => void;
  settings: Settings; sources: Record<Source, SourceStatus>; partials: Record<Source, string>;
  updateSettings: (settings: Partial<Settings>) => Promise<void>; notify: (text: string) => void;
}) {
  const answer = session?.messages.findLast(message => message.role === 'assistant');
  const question = session?.messages.findLast(message => message.role === 'user');
  const listening = Object.values(sources).some(status => status === 'listening');
  const connecting = Object.values(sources).some(status => status === 'connecting' || status === 'reconnecting');
  const answerRef = useRef<HTMLElement>(null);
  const followAnswer = useRef(true);
  useEffect(() => { followAnswer.current = true; }, [answer?.id]);
  useEffect(() => { if (followAnswer.current && answerRef.current) answerRef.current.scrollTop = answerRef.current.scrollHeight; }, [answer?.text]);
  const speech = partials.system || partials.microphone;
  const ready = !session || !!session.endedAt;
  const start = () => void bridge.invoke('controlListening', { action: ready ? 'new' : 'start' }).catch(error => notify(error.message));
  const ask = () => { if (session) void bridge.invoke('ask', { sessionId: session.id, prompt: session.mockInterview ? 'Ask the next relevant interview question.' : 'Answer the latest question from the other speaker in the live transcript.' }).catch(error => notify(error.message)); };
  return <VStack className="app-root overlay-root" style={{ '--answer-size': `${settings.fontSize / 16}rem` } as CSSProperties}>
    <TitleBar overlay><HStack gap={2} vAlign="center"><Text type="supporting" size="xsm">{!connected ? 'Connect Gemini' : connecting ? 'Connecting…' : listening ? 'Listening' : ready ? 'Ready' : 'Paused'}</Text>{settings.privateMode ? <ShieldCheck aria-label="Capture protection on"><title>Windows capture protection on</title></ShieldCheck> : <ShieldOff aria-label="Capture protection off"><title>Capture protection off</title></ShieldOff>}{connected && !ready && <><Action label={listening ? 'Pause listening' : 'Resume listening'} icon={listening ? <Pause /> : <Play />} iconOnly variant="ghost" disabled={connecting} onClick={() => listening ? void bridge.invoke('controlListening', { action: 'pause' }).catch(error => notify(error.message)) : start()} /><Action label="End session" icon={<Square />} iconOnly variant="ghost" disabled={connecting} onClick={() => void bridge.invoke('endSession', { id: session.id }).catch(error => notify(error.message))} /></>}</HStack></TitleBar>
    {connected && <HStack className="overlay-controls" gap={2} hAlign="between" vAlign="center"><Switch label="Auto answer" size="sm" value={settings.autoAnswer} onChange={autoAnswer => void updateSettings({ autoAnswer })} /><Selector label="Auto-answer source" isLabelHidden size="sm" variant="ghost" value={settings.autoAnswerSource} options={ANSWER_SOURCES} isDisabled={!settings.autoAnswer} onChange={value => void updateSettings({ autoAnswerSource: value as Settings['autoAnswerSource'] })} /></HStack>}
    {connected && (speech || question) && <p className="overlay-question" aria-live="polite">{speech || question?.text}</p>}
    <VStack className="overlay-answer" ref={answerRef} onScroll={event => { const element = event.currentTarget; followAnswer.current = element.scrollHeight - element.scrollTop - element.clientHeight < 90; }}>
      {!connected ? <VStack gap={4}><Text>Connect your Gemini key to start.</Text><KeyForm compact onConnected={onConnected} /></VStack> : answer ? <><AnswerBody message={answer} />{answer.status === 'streaming' && !answer.text && <p className="muted small" role="status">Thinking…</p>}{answer.error && <p className="error" role="alert">{answer.error}</p>}</> : <EmptyPane icon={ready ? <Play /> : <Sparkles />} title={ready ? 'Ready to start' : settings.autoAnswer ? 'Ready to answer automatically' : 'Your assistant is here'}>{ready ? 'Press Take SS to answer a question on your screen. No audio needed. Start session listens to the conversation.' : settings.autoAnswer ? 'Speak a question, then pause, or press Take SS for a question on your screen.' : 'Press Take SS for a screen question, or Answer question for the conversation.'}</EmptyPane>}
    </VStack>
    {settings.overlayTranscript && session && <VStack className="overlay-transcript" gap={2} aria-label="Overlay transcript">{session.transcript.map(turn => <p key={turn.id}><strong>{turn.source === 'microphone' ? 'You' : 'Other speaker'}:</strong> {turn.text}</p>)}{speech && <p className="partial">{speech}</p>}{!session.transcript.length && !speech && <p>No transcript yet.</p>}</VStack>}
    <HStack hAlign="between" vAlign="center" className="overlay-actions"><HStack gap={1}>{connected && (ready ? <Action label={session ? 'New session' : 'Start session'} icon={<Play />} variant="primary" onClick={start} /> : answer?.status === 'streaming' ? <Action label="Stop answer" icon={<Square />} onClick={() => void bridge.invoke('stopAnswer')} /> : <Action label="Answer question" icon={<Sparkles />} variant="primary" onClick={ask} />)}{connected && <TakeScreenshot notify={notify} disabled={answer?.status === 'streaming'} />}<details className="overlay-options"><summary aria-label="Overlay options"><Settings2 /></summary><VStack gap={3} className="overlay-options-menu"><Switch label="Show transcript" value={settings.overlayTranscript} onChange={overlayTranscript => void updateSettings({ overlayTranscript })} /><Switch label="Pass clicks through" value={settings.clickThrough} onChange={clickThrough => void updateSettings({ clickThrough })} /><p className="muted small">Ctrl + Shift + M restores clicks. The tray menu can also restore them.</p>{session?.mockInterview && <Action label="Stop interviewer voice" onClick={() => void bridge.invoke('stopVoice')} />}</VStack></details></HStack><Action label="Open workspace" icon={<ArrowUpRight />} variant="ghost" iconOnly onClick={() => void bridge.invoke('restoreMain')} /></HStack>
  </VStack>;
}
