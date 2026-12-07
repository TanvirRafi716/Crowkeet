import { useState } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Switch } from '@astryxdesign/core/Switch';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { Action, Confirm, ErrorNotice, SelectField } from './components';
import { bridge } from './bridge';
import type { Model, ProviderConnection, Settings } from './types';

const initial = { name: '', type: 'openai' as ProviderConnection['type'], baseUrl: 'https://api.openai.com/v1', model: '', transcriptionModel: 'whisper-1' };
const defaults = { openai: 'https://api.openai.com/v1', anthropic: 'https://api.anthropic.com/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta' };

export default function ProviderConnections({ providers = [], selectedId = 'gemini', geminiConnected = false, compact = false, onConnected, notify }: {
  providers?: ProviderConnection[]; selectedId?: string; geminiConnected?: boolean; compact?: boolean;
  onConnected: (result: { models: Model[]; settings: Settings }) => void; notify: (text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [id, setId] = useState('');
  const [form, setForm] = useState(initial);
  const [key, setKey] = useState('');
  const [remember, setRemember] = useState(true);
  const [transcription, setTranscription] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<ProviderConnection | null>(null);
  const edit = (provider?: ProviderConnection) => {
    setId(provider?.id || ''); setForm(provider ? { name: provider.name, type: provider.type, baseUrl: provider.baseUrl, model: provider.model, transcriptionModel: provider.transcriptionModel } : initial);
    setKey(''); setRemember(provider?.remembered ?? true); setTranscription(false); setError(''); setEditing(true);
  };
  const save = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const result = await bridge.invoke<{ models: Model[]; settings: Settings }>('saveProvider', { ...form, id: id || undefined, key, remember, useForTranscription: transcription });
      setKey(''); setEditing(false); onConnected(result); notify('Provider saved and selected. Use Test connection to make a small test request.');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  };
  const activate = async (id: string) => {
    try { onConnected(await bridge.invoke('activateProvider', { id })); }
    catch (error) { notify((error as Error).message); }
  };
  return <VStack gap={4}>
    {!compact && <><HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}><Heading level={2}>Answer providers</Heading><Action label="Add provider" icon={<Plus />} onClick={() => edit()} /></HStack>
      <p className="muted small">Save multiple connections. The selected provider handles answers, screenshots, mock interviews and question detection.</p>
      <SelectField label="Answer provider" value={selectedId} options={[{ value: 'gemini', label: `Gemini${geminiConnected ? '' : ' (connect key)'}` }, ...providers.map(provider => ({ value: provider.id, label: `${provider.name}${provider.connected ? '' : ' (enter key)'}` }))]} onChange={id => void activate(id)} />
      {providers.map(provider => <VStack key={provider.id} gap={2} className="form-section"><HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}><VStack gap={1}><p><strong>{provider.name}</strong>{selectedId === provider.id ? ' · Selected' : ''}</p><p className="muted small">{provider.model} · {provider.connected ? provider.remembered ? 'Key saved on this device' : provider.local ? 'Local connection' : 'Key for this run' : 'Enter key to connect'}</p></VStack><HStack gap={1}><Action label={`Edit ${provider.name}`} icon={<Pencil />} iconOnly variant="ghost" onClick={() => edit(provider)} /><Action label={`Remove ${provider.name}`} icon={<Trash2 />} iconOnly variant="ghost" onClick={() => setDeleting(provider)} /></HStack></HStack><p className="muted small">{provider.baseUrl}</p><HStack gap={2} wrap="wrap"><Action label={`Use ${provider.name}`} disabled={selectedId === provider.id || !provider.connected} onClick={() => void activate(provider.id)} /><Action label={`Test ${provider.name}`} disabled={!provider.connected || busy} onClick={() => { setBusy(true); void bridge.invoke('testProvider', { id: provider.id }).then(() => notify(`${provider.name} returned an answer. Image and transcription support depend on its endpoints/model.`)).catch(error => notify(error.message)).finally(() => setBusy(false)); }} /></HStack></VStack>)}
    </>}
    {compact && !editing && <><Action label="Connect another provider" onClick={() => edit()} />{providers.map(provider => <Action key={provider.id} label={`${provider.connected ? 'Use' : 'Reconnect'} ${provider.name}`} onClick={() => provider.connected ? void activate(provider.id) : edit(provider)} />)}</>}
    {editing && <form onSubmit={event => { event.preventDefault(); void save(); }}><VStack gap={4}>
      <Heading level={compact ? 2 : 3}>{id ? 'Edit provider' : 'New provider'}</Heading>
      <TextInput label="Provider name" value={form.name} onChange={name => setForm(previous => ({ ...previous, name }))} placeholder="e.g. OpenAI, OpenRouter, local server" width="100%" />
      <SelectField label="API format" value={form.type} options={[{ value: 'openai', label: 'OpenAI-compatible' }, { value: 'anthropic', label: 'Anthropic Messages' }, { value: 'gemini', label: 'Gemini REST' }]} onChange={value => setForm(previous => ({ ...previous, type: value as ProviderConnection['type'], baseUrl: defaults[value as ProviderConnection['type']] }))} />
      <TextInput label="Base URL" value={form.baseUrl} onChange={baseUrl => setForm(previous => ({ ...previous, baseUrl }))} placeholder="https://api.example.com/v1" width="100%" />
      <TextInput label="Provider model ID" value={form.model} onChange={model => setForm(previous => ({ ...previous, model }))} placeholder="Exact model ID from your provider" width="100%" />
      <TextInput label="Provider API key" type="password" value={key} onChange={setKey} placeholder={id ? 'Leave blank to keep the key for this URL' : 'Paste this provider’s key'} autoComplete="off" hasSpellCheck={false} hasAutoCorrect={false} width="100%" />
      <Switch label="Remember provider key on this device" value={remember} onChange={setRemember} />
      {form.type === 'openai' && <><TextInput label="Transcription model ID" value={form.transcriptionModel} onChange={transcriptionModel => setForm(previous => ({ ...previous, transcriptionModel }))} description="Used only if this server supports /audio/transcriptions. Default: whisper-1." width="100%" /><Switch label="Use this provider for transcription too" value={transcription} onChange={setTranscription} /></>}
      <p className="muted small">Base URL should include its API prefix, such as /v1. Localhost HTTP is supported; local OpenAI servers may use an empty key. Screenshots require a vision model. Saving does not send a test request.</p>
      <ErrorNotice error={error} />
      <HStack gap={2}><Action label="Save and use provider" variant="primary" disabled={!form.name.trim() || !form.model.trim()} loading={busy} onClick={() => void save()} /><Action label="Cancel provider edit" variant="ghost" disabled={busy} onClick={() => { setKey(''); setEditing(false); }} /></HStack>
    </VStack></form>}
    {deleting && <Confirm title="Remove provider?" confirm="Remove provider" onCancel={() => setDeleting(null)} onConfirm={() => void bridge.invoke('deleteProvider', { id: deleting.id }).then(() => setDeleting(null)).catch(error => notify(error.message))}>Remove “{deleting.name}” and its saved key? Session history stays on this computer.</Confirm>}
  </VStack>;
}
