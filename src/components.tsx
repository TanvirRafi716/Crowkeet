import { createContext, useContext, useState, type ReactNode } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Text, Heading } from '@astryxdesign/core/Text';
import { useTheme } from '@astryxdesign/core/theme';
import { Minus, Square, X, KeyRound, ExternalLink, ShieldCheck, Eye, EyeOff, ScanLine } from 'lucide-react';
import { bridge } from './bridge';
import type { CSSProperties } from 'react';
import type { Model, Settings, Source, SourceStatus, AnswerPreferences as Preferences } from './types';

// The 56px dock has no room to render a popover above or below a control.
export const DockContext = createContext(false);

export function Action({ label, icon, onClick, variant = 'secondary', size = 'sm', disabled = false, loading = false, iconOnly = false, current, pressed }: {
  label: string; icon?: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg'; disabled?: boolean; loading?: boolean; iconOnly?: boolean; current?: boolean; pressed?: boolean;
}) {
  const dock = useContext(DockContext);
  return <Button label={label} icon={icon} onClick={onClick} variant={variant} size={size} isDisabled={disabled} isLoading={loading} isIconOnly={iconOnly}
    tooltip={iconOnly && !dock ? label : undefined}
    ref={iconOnly && dock ? button => { if (button) button.title = label; } : undefined}
    aria-current={current ? 'page' : undefined} aria-pressed={pressed} />;
}

export function TakeScreenshot({ notify, disabled = false, iconOnly = false }: { notify: (text: string) => void; disabled?: boolean; iconOnly?: boolean }) {
  const [capturing, setCapturing] = useState(false);
  const take = async () => {
    if (capturing) return;
    setCapturing(true);
    try { await bridge.invoke('answerScreen'); }
    catch (error) { notify((error as Error).message); }
    finally { setCapturing(false); }
  };
  return <Action label="Take SS" icon={<ScanLine />} iconOnly={iconOnly} variant={iconOnly ? 'ghost' : 'secondary'} disabled={disabled} loading={capturing} onClick={() => void take()} />;
}

export function BrandMark() {
  const { mode } = useTheme();
  return <img src={`./branding/crowkeet-${mode === 'dark' ? 'white' : 'black'}.png`} alt="" aria-hidden="true" draggable={false} className="brand-logo" />;
}

export function Brand() {
  return <HStack gap={2} vAlign="center" className="brand"><BrandMark /><Text type="inherit">Crowkeet</Text></HStack>;
}

export function TitleBar({ overlay = false, children }: { overlay?: boolean; children?: ReactNode }) {
  const act = (action: string) => { void bridge.invoke('window', { action }); };
  return <HStack as="header" hAlign="between" vAlign="center" className={`titlebar ${overlay ? 'overlay-titlebar' : ''}`}>
    <Brand />
    {children}
    <HStack gap={0} className="window-controls">
      <Action label={overlay ? 'Minimize to floating bar' : 'Minimize'} icon={<Minus />} iconOnly variant="ghost" onClick={() => act('minimize')} />
      {!overlay && <Action label="Maximize" icon={<Square />} iconOnly variant="ghost" onClick={() => act('maximize')} />}
      <Action label={overlay ? 'Hide overlay' : 'Close app'} icon={<X />} iconOnly variant="ghost" onClick={() => act('close')} />
    </HStack>
  </HStack>;
}

export function SelectField({ label, value, options, onChange, disabled = false, searchable = false }: {
  label: string; value: string; options: (string | { value: string; label: string })[];
  onChange: (value: string) => void; disabled?: boolean; searchable?: boolean;
}) {
  return <Selector label={label} value={value} options={options} onChange={onChange} isDisabled={disabled} hasSearch={searchable} width="100%" />;
}

export const ANSWER_SOURCES = [
  { value: 'both', label: 'Mic + system audio' },
  { value: 'system', label: 'System audio only' },
  { value: 'microphone', label: 'Microphone only' },
];

export function AutoAnswerPreferences({ settings, onChange }: { settings: Settings; onChange: (settings: Partial<Settings>) => Promise<void> }) {
  return <VStack gap={3}>
    <Switch label="Auto answer" description="Answer after speech pauses. Uses your selected provider’s quota." value={settings.autoAnswer} onChange={autoAnswer => void onChange({ autoAnswer })} />
    <SelectField label="Auto-answer source" value={settings.autoAnswerSource} options={ANSWER_SOURCES} onChange={autoAnswerSource => void onChange({ autoAnswerSource: autoAnswerSource as Settings['autoAnswerSource'] })} disabled={!settings.autoAnswer} />
    <Switch label="Detect questions before answering" description="Skip greetings and speech without a request. Uses an extra provider request." value={settings.smartAutoAnswer} onChange={smartAutoAnswer => void onChange({ smartAutoAnswer })} isDisabled={!settings.autoAnswer} />
    <p className="muted small">Choose system audio for the other speaker in a call. Choose microphone to ask questions aloud.</p>
  </VStack>;
}

export function AnswerPreferences({ value, models, onChange, providerModel }: { value: Preferences; models: Model[]; onChange: (patch: Partial<Preferences>) => void; providerModel?: string }) {
  const available = models.filter(model => model.methods.includes('generateContent') && !/embedding|tts|image|robotic|audio|computer/i.test(model.id));
  return <VStack gap={4}>
    {providerModel ? <p className="muted small">Answer model: {providerModel}. Change it in the saved provider connection.</p> : <SelectField label="Session answer model" value={value.answerModel} options={[{ value: value.answerModel, label: value.answerModel }, ...available.filter(model => model.id !== value.answerModel).map(model => ({ value: model.id, label: model.name }))]} onChange={answerModel => onChange({ answerModel })} searchable />}
    <HStack className="context-fields"><SelectField label="Answer length" value={value.answerLength} options={['Concise', 'Balanced', 'Detailed']} onChange={answerLength => onChange({ answerLength })} /><SelectField label="Answer language" value={value.answerLanguage} options={['Auto', 'English', 'Bengali', 'Hindi', 'Spanish', 'French', 'German', 'Portuguese', 'Japanese', 'Chinese', 'Arabic']} onChange={answerLanguage => onChange({ answerLanguage })} /></HStack>
    <HStack className="context-fields"><SelectField label="Answer format" value={value.answerFormat} options={['Bullets', 'Balanced', 'Paragraph']} onChange={answerFormat => onChange({ answerFormat })} /><SelectField label="Answer tone" value={value.answerTone} options={['Simple', 'Formal', 'Casual']} onChange={answerTone => onChange({ answerTone })} /></HStack>
    <Switch label="Use STAR method" description="Structure behavioral answers as Situation, Task, Action and Result." value={value.useStarMethod} onChange={useStarMethod => onChange({ useStarMethod })} />
    <Switch label="Natural spoken transitions" description="Allow occasional filler words and conversational transitions." value={value.useFillerWords} onChange={useFillerWords => onChange({ useFillerWords })} />
    <Switch label="Structured answers" description="Separate useful steps, code, explanations and diagrams." value={value.structuredAnswers} onChange={structuredAnswers => onChange({ structuredAnswers })} />
    <SelectField label="Transcript context" value={value.contextScope} options={[{ value: 'full', label: 'Full conversation' }, { value: 'recent', label: 'Recent conversation (last 140 turns)' }]} onChange={contextScope => onChange({ contextScope: contextScope as Preferences['contextScope'] })} />
  </VStack>;
}

export function ErrorNotice({ error }: { error: string }) {
  if (!error) return null;
  return <HStack role="alert" className="error">{error}</HStack>;
}

export function EmptyPane({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return <VStack gap={3} hAlign="center" vAlign="center" className="empty-pane">{icon}<Heading level={2}>{title}</Heading><p>{children}</p></VStack>;
}

export function KeyForm({ onConnected, compact = false, connected = false }: {
  onConnected: (result: { models: Model[]; settings: Settings }) => void; compact?: boolean; connected?: boolean;
}) {
  const [key, setKey] = useState('');
  const [remember, setRemember] = useState(true);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const connect = async () => {
    if (busy || !key.trim()) return;
    setBusy(true); setError('');
    try {
      const result = await bridge.invoke<{ models: Model[]; settings: Settings }>('connect', { key, remember });
      setKey(''); onConnected(result);
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  };
  return <VStack gap={4} className={compact ? '' : 'connect-form'}>
    {!compact && <VStack gap={3} className="connect-intro">
      <HStack className="connect-mark"><KeyRound /></HStack>
      <Heading level={1}>Your key. Your assistant.</Heading>
      <p className="muted small">Connect Gemini below, or choose another provider.<br />No account or subscription to this app.</p>
    </VStack>}
    <form onSubmit={event => { event.preventDefault(); void connect(); }}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="end">
          <TextInput label={connected ? 'New Gemini API key' : 'Gemini API key'} type={visible ? 'text' : 'password'} value={key} onChange={setKey} placeholder="Paste your Gemini API key" autoComplete="off" hasSpellCheck={false} hasAutoCorrect={false} width="100%" isDisabled={busy} />
          <Action label={visible ? 'Hide key' : 'Show key'} icon={visible ? <EyeOff /> : <Eye />} iconOnly variant="ghost" onClick={() => setVisible(!visible)} />
        </HStack>
        <label className="small"><HStack gap={2} vAlign="center"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />Remember on this device</HStack></label>
        <ErrorNotice error={error} />
        <Button label={connected ? 'Update API key' : 'Connect to Gemini'} type="submit" variant="primary" size="md" isDisabled={!key.trim()} isLoading={busy} width="100%" />
      </VStack>
    </form>
    <HStack hAlign="center"><Action label="Get a Gemini API key" icon={<ExternalLink />} variant="ghost" onClick={() => void bridge.invoke('external', { target: 'key' })} /></HStack>
    {!compact && <HStack gap={2} vAlign="start" className="legal-note"><ShieldCheck /><p>Your saved key uses Windows encryption. Requests go to your selected providers. API usage follows their pricing.</p></HStack>}
  </VStack>;
}

export function Meter({ level, source, status }: { level: number; source: Source; status: SourceStatus }) {
  const active = status === 'listening';
  return <HStack gap={2} className={`audio-source ${active ? 'active' : ''}`}>
    <HStack className="audio-meter" aria-hidden="true">
      {[0.5, 0.8, 1, 0.7, 0.45].map((scale, index) => <i key={index} style={{ '--level': active ? Math.max(0.16, Math.min(1, level * 15 * scale)) : 0.15, '--meter-opacity': active ? 1 : 0.45 } as CSSProperties} />)}
    </HStack>
    <Text type="inherit">{source === 'microphone' ? 'Microphone' : 'System audio'}{status === 'reconnecting' ? ' reconnecting' : status === 'error' ? ' disconnected' : ''}</Text>
  </HStack>;
}

export function Confirm({ title, children, confirm, onConfirm, onCancel }: { title: string; children: ReactNode; confirm: string; onConfirm: () => void; onCancel: () => void }) {
  return <Dialog isOpen onOpenChange={open => { if (!open) onCancel(); }} width="25rem" padding={6}>
    <VStack gap={4}>
      <DialogHeader title={title} hasDivider={false} /><p className="muted small">{children}</p>
      <HStack gap={2} hAlign="end"><Button label="Cancel" onClick={onCancel} /><Action label={confirm} variant="destructive" onClick={onConfirm} /></HStack>
    </VStack>
  </Dialog>;
}

export const LANGUAGES = [{ value: 'auto', label: 'Auto-detect language' }, { value: 'en-US', label: 'English' }, { value: 'bn-BD', label: 'বাংলা (Bengali)' }, { value: 'hi-IN', label: 'Hindi' }, { value: 'es-ES', label: 'Spanish' }, { value: 'fr-FR', label: 'French' }, { value: 'de-DE', label: 'German' }, { value: 'pt-BR', label: 'Portuguese' }, { value: 'ja-JP', label: 'Japanese' }, { value: 'ko-KR', label: 'Korean' }, { value: 'cmn-Hans-CN', label: 'Chinese' }, { value: 'ar-EG', label: 'Arabic' }];

export function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
