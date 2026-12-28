import { useEffect, useState } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Switch } from '@astryxdesign/core/Switch';
import { RefreshCw, FolderOpen, ExternalLink, ShieldCheck, LogOut } from 'lucide-react';
import { Action, AnswerPreferences, AutoAnswerPreferences, Confirm, KeyForm, SelectField, LANGUAGES } from '../components';
import { bridge } from '../bridge';
import ProviderConnections from '../ProviderConnections';
import { supportsWhisper } from '../providerPresets';
import type { Model, ContextDocument, ProviderConnection, Settings as AppSettings } from '../types';

export default function Settings({ settings, models, library, providers, geminiConnected, shortcutStatus, onChange, onConnected, notify }: {
  settings: AppSettings; models: Model[]; shortcutStatus: Record<string, boolean>; onChange: (input: Partial<AppSettings>) => Promise<void>;
  onConnected: (result: { models: Model[]; settings: AppSettings }) => void; notify: (text: string) => void;
  library: ContextDocument[];
  providers: ProviderConnection[]; geminiConnected: boolean;
}) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [displays, setDisplays] = useState<{ id: string; name: string; primary: boolean }[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [disconnect, setDisconnect] = useState(false);
  const [answerModel, setAnswerModel] = useState(settings.answerModel);
  const [liveModel, setLiveModel] = useState(settings.liveModel);
  const [vocabulary, setVocabulary] = useState(settings.vocabulary);
  const [deletingDocument, setDeletingDocument] = useState<ContextDocument | null>(null);
  useEffect(() => {
    void navigator.mediaDevices.enumerateDevices().then(result => setDevices(result.filter(device => device.kind === 'audioinput'))).catch(() => {});
    void bridge.invoke<typeof displays>('displays').then(setDisplays).catch(() => {});
  }, []);
  useEffect(() => { setAnswerModel(settings.answerModel); setLiveModel(settings.liveModel); }, [settings.answerModel, settings.liveModel]);
  const refresh = async () => {
    setRefreshing(true);
    try { await bridge.invoke('refreshModels'); notify('Available Gemini models refreshed.'); }
    catch (error) { notify((error as Error).message); }
    finally { setRefreshing(false); }
  };
  const failedShortcuts = Object.entries(shortcutStatus).filter(([, registered]) => !registered);
  const answerModels = models.filter(model => model.methods.includes('generateContent') && !/embedding|tts|image|robotic|audio|computer/i.test(model.id));
  const liveModels = models.filter(model => model.methods.includes('bidiGenerateContent'));
  const options = (items: Model[], selected: string) => [{ value: selected, label: selected }, ...items.filter(item => item.id !== selected).map(item => ({ value: item.id, label: item.name }))];
  return <VStack className="content settings-content">
    <VStack gap={2} className="page-heading"><Heading level={1}>Settings</Heading><p className="muted small">Your models, audio, and workspace preferences.</p></VStack>
    <VStack gap={4} className="settings-section"><ProviderConnections providers={providers} selectedId={settings.answerProviderId} geminiConnected={geminiConnected} onConnected={onConnected} notify={notify} /></VStack>
    <VStack gap={3} className="settings-section"><Heading level={2}>Gemini connection</Heading><HStack hAlign="between" vAlign="center"><HStack gap={2} className="connection-tag"><ShieldCheck /><p>{geminiConnected ? 'Connected with your API key' : 'Optional Gemini connection'}</p></HStack><Action label={showKey ? 'Hide key form' : geminiConnected ? 'Change API key' : 'Connect Gemini'} onClick={() => setShowKey(!showKey)} /></HStack>{showKey && <KeyForm compact connected={geminiConnected} onConnected={result => { onConnected(result); setShowKey(false); notify('API key updated.'); }} />}<HStack gap={2}><Action label="API usage & quota" icon={<ExternalLink />} variant="ghost" onClick={() => void bridge.invoke('external', { target: 'quota' })} />{geminiConnected && <Action label="Disconnect key" icon={<LogOut />} variant="ghost" onClick={() => setDisconnect(true)} />}</HStack></VStack>
    <VStack gap={4} className="settings-section"><HStack hAlign="between" vAlign="center"><Heading level={2}>AI models</Heading><Action label="Refresh models" icon={<RefreshCw />} onClick={() => void refresh()} loading={refreshing} /></HStack>
      <SelectField label="Answer model" value={settings.answerModel} options={options(answerModels, settings.answerModel)} onChange={value => void onChange({ answerModel: value })} searchable />
      {settings.answerProviderId !== 'gemini' && <p className="muted small">Your selected provider uses its saved model ID. Gemini model settings apply when Gemini is selected.</p>}
      <SelectField label="Live transcription model" value={settings.liveModel} options={options(liveModels, settings.liveModel)} onChange={value => void onChange({ liveModel: value })} searchable />
      <p className="muted small">Use a Transcribe Live model for speech-to-text. Native Audio Live models are also supported; generated audio is discarded.</p>
      <details><summary className="small">Enter model IDs manually</summary><VStack gap={3} paddingBlock={3}><TextInput label="Answer model ID" value={answerModel} onChange={setAnswerModel} /><TextInput label="Live model ID" value={liveModel} onChange={setLiveModel} /><HStack><Action label="Save model IDs" onClick={() => void onChange({ answerModel, liveModel })} /></HStack></VStack></details>
      <details><summary>Answer defaults for new sessions</summary><VStack gap={4} paddingBlock={4}><AnswerPreferences value={settings} models={models} providerModel={providers.find(provider => provider.id === settings.answerProviderId)?.model} onChange={patch => void onChange(patch)} /><p className="muted small">Existing sessions keep their saved answer preferences.</p></VStack></details>
      <AutoAnswerPreferences settings={settings} onChange={onChange} />
    </VStack>
    <VStack gap={4} className="settings-section"><Heading level={2}>Audio & capture</Heading>
      <SelectField label="Transcription provider" value={settings.transcriptionProviderId} options={[{ value: 'gemini', label: `Gemini Live${geminiConnected ? '' : ' (connect key)'}` }, ...providers.filter(supportsWhisper).map(provider => ({ value: provider.id, label: `${provider.name} · ${provider.transcriptionModel}` }))]} onChange={transcriptionProviderId => void onChange({ transcriptionProviderId })} />
      <p className="muted small">Gemini uses its Live API. OpenAI-compatible servers use /audio/transcriptions with four-second audio chunks, so text arrives with a short delay. The server must support that endpoint; its chat API alone is not enough.</p>
      <HStack className="context-fields"><Switch label="Microphone" description="Your voice" value={settings.microphone} onChange={microphone => void onChange({ microphone })} /><Switch label="System audio" description="Other speaker / desktop audio" value={settings.systemAudio} onChange={systemAudio => void onChange({ systemAudio })} /></HStack>
      <SelectField label="Microphone device" value={settings.microphoneId} options={[{ value: '', label: 'System default microphone' }, ...devices.filter(device => device.deviceId && device.deviceId !== 'default').map((device, index) => ({ value: device.deviceId, label: device.label || `Microphone ${index + 1}` }))]} onChange={microphoneId => void onChange({ microphoneId })} />
      <SelectField label="Spoken language" value={settings.language} options={LANGUAGES} onChange={language => void onChange({ language })} />
      <SelectField label="Screenshot display" value={settings.displayId} options={[{ value: '', label: 'Primary display' }, ...displays.map(display => ({ value: display.id, label: display.name }))]} onChange={displayId => void onChange({ displayId })} />
      <Switch label="Recover disconnected audio" description="Try to reconnect a lost audio source. Permission errors still need your action." value={settings.recoverAudio} onChange={recoverAudio => void onChange({ recoverAudio })} />
      <Switch label="Read mock interviewer questions aloud" description="Uses the installed Windows voices." value={settings.mockVoice} onChange={mockVoice => void onChange({ mockVoice })} />
      <TextArea label="Vocabulary & spelling corrections" value={vocabulary} onChange={setVocabulary} rows={4} maxLength={5000} width="100%" description="One entry per line: Kubernetes = kubernetties, kube er netes. Corrections apply to final transcript text and terms also guide answers." />
      <HStack><Action label="Save vocabulary" onClick={() => void onChange({ vocabulary }).then(() => notify('Vocabulary saved.'))} /></HStack>
      <p className="muted small">Pause and restart listening after changing audio or transcription settings. Use headphones to reduce speaker echo.</p>
    </VStack>
    <VStack gap={4} className="settings-section"><Heading level={2}>Appearance & overlay</Heading>
      <Switch label="Open floating overlay when listening starts" value={settings.openOverlayOnStart} onChange={openOverlayOnStart => void onChange({ openOverlayOnStart })} labelPosition="start" labelSpacing="spread" width="100%" />
      <SelectField label="App theme" value={settings.theme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Match Windows' }]} onChange={theme => void onChange({ theme: theme as AppSettings['theme'] })} />
      <label className="range-field">Answer font size: {settings.fontSize}<input aria-label="Answer font size" type="range" min={12} max={22} value={settings.fontSize} onChange={event => void onChange({ fontSize: Number(event.target.value) })} /></label>
      <label className="range-field">Overlay opacity: {settings.overlayOpacity}%<input aria-label="Overlay opacity" type="range" min={35} max={100} value={settings.overlayOpacity} onChange={event => void onChange({ overlayOpacity: Number(event.target.value) })} /></label>
      <Switch label="Protect app windows from screen capture" description="Uses Windows content protection. Some capture tools may still include protected windows." value={settings.privateMode} onChange={privateMode => void onChange({ privateMode })} labelPosition="start" labelSpacing="spread" width="100%" />
      <SelectField label="Overlay display" value={settings.overlayDisplayId} options={[{ value: '', label: 'Remember / current display' }, ...displays.map(display => ({ value: display.id, label: display.name }))]} onChange={overlayDisplayId => void onChange({ overlayDisplayId })} />
      <SelectField label="Overlay position" value={settings.overlayAnchor} options={[{ value: 'remember', label: 'Remember dragged position' }, { value: 'top-left', label: 'Top left' }, { value: 'top-center', label: 'Top center' }, { value: 'top-right', label: 'Top right' }, { value: 'bottom-left', label: 'Bottom left' }, { value: 'bottom-right', label: 'Bottom right' }]} onChange={overlayAnchor => void onChange({ overlayAnchor })} />
      <label className="range-field">Answer window height: {settings.overlayHeight}<input aria-label="Answer window height" type="range" min={260} max={1000} step={20} value={settings.overlayHeight} onChange={event => void onChange({ overlayHeight: Number(event.target.value) })} /></label>
      <label className="range-field">Workspace zoom: {settings.zoom}%<input aria-label="Workspace zoom" type="range" min={75} max={150} step={5} value={settings.zoom} onChange={event => void onChange({ zoom: Number(event.target.value) })} /></label>
      <p className="muted small">The floating bar and answer window keep their native scale. Use Answer font size for overlay text.</p>
      <Switch label="Show transcript in workspace" value={settings.transcriptVisible} onChange={transcriptVisible => void onChange({ transcriptVisible })} />
      <Switch label="Minimize workspace transcript" value={settings.transcriptMinimized} onChange={transcriptMinimized => void onChange({ transcriptMinimized })} />
      <Switch label="Show transcript in overlay" value={settings.overlayTranscript} onChange={overlayTranscript => void onChange({ overlayTranscript })} />
      <Switch label="Pass overlay clicks to the app underneath" description="Press Ctrl + Shift + M or use the tray menu to enable clicks again. The minimized logo bar stays clickable." value={settings.clickThrough} onChange={clickThrough => void onChange({ clickThrough })} />
    </VStack>
    <VStack gap={3} className="settings-section"><Heading level={2}>Meeting reminders</Heading><Switch label="Detect meeting apps" description="Checks visible Zoom, Teams, Webex and supported browser windows. A reminder never starts recording." value={settings.meetingDetection} onChange={meetingDetection => void onChange({ meetingDetection })} /><p className="muted small">Detection identifies an app window, not confirmed microphone activity or an active call.</p></VStack>
    <VStack gap={3} className="settings-section"><Heading level={2}>Document library</Heading><p className="muted small">Removing a library item keeps copies already attached to sessions.</p>{!library.length && <p className="muted small">Import a resume or reference document while preparing a session.</p>}{library.map(document => <HStack key={document.id} className="document-row" hAlign="between"><p className="document-name">{document.name} · {document.kind === 'resume' ? 'Resume' : 'Reference'}</p><Action label={`Remove library document ${document.name}`} variant="ghost" onClick={() => setDeletingDocument(document)} /></HStack>)}</VStack>
    <VStack gap={3} className="settings-section"><Heading level={2}>Keyboard shortcuts</Heading>{[['Get an answer', 'Ctrl Shift Enter'], ['Show / hide overlay', 'Ctrl Shift Space'], ['Attach screenshot', 'Ctrl Shift S'], ['Show / hide main app', 'Ctrl Shift H'], ['Toggle overlay clicks', 'Ctrl Shift M']].map(([label, keys]) => <HStack key={label} hAlign="between" className="shortcut-row"><p>{label}</p><kbd>{keys}</kbd></HStack>)}{failedShortcuts.length > 0 && <p className="notice">Some shortcuts are in use by another app: {failedShortcuts.map(([shortcut]) => shortcut).join(', ')}. All actions are also available on screen.</p>}</VStack>
    <VStack gap={3} className="settings-section"><Heading level={2}>Local data</Heading><p className="muted small">Session history and document text are stored in your Windows user profile. The saved API key uses Windows encryption. Export sessions before moving computers.</p><HStack><Action label="Open data folder" icon={<FolderOpen />} onClick={() => void bridge.invoke('dataFolder')} /></HStack><p className="muted small">Independent Gemini edition. Not affiliated with ParakeetAI. No ParakeetAI account or backend required.</p></VStack>
    {disconnect && <Confirm title="Disconnect Gemini?" confirm="Disconnect key" onConfirm={() => void bridge.invoke('disconnect').catch(error => notify(error.message))} onCancel={() => setDisconnect(false)}>Listening will stop and the saved key will be removed. Your session history will stay on this computer.</Confirm>}
    {deletingDocument && <Confirm title="Remove library document?" confirm="Remove document" onConfirm={() => void bridge.invoke('deleteDocument', { id: deletingDocument.id }).then(() => setDeletingDocument(null)).catch(error => notify(error.message))} onCancel={() => setDeletingDocument(null)}>Remove “{deletingDocument.name}” from the library? Existing sessions keep their attached copy.</Confirm>}
  </VStack>;
}
