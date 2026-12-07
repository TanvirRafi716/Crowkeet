import { useState } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { History as HistoryIcon, Plus, Search, Trash2, Download, MessageSquare } from 'lucide-react';
import { Action, Confirm, EmptyPane, duration } from '../components';
import { bridge } from '../bridge';
import type { Session } from '../types';

export default function History({ sessions, onOpen, onCreate, notify }: { sessions: Session[]; onOpen: (session: Session) => void; onCreate: () => void; notify: (text: string) => void }) {
  const [query, setQuery] = useState('');
  const [deleting, setDeleting] = useState<Session | null>(null);
  const filtered = sessions.filter(session => `${session.title} ${session.mode} ${session.notes} ${session.context} ${session.company} ${session.jobDescription} ${session.transcript.map(turn => turn.text).join(' ')} ${session.messages.map(message => message.text).join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const remove = async () => {
    try { await bridge.invoke('deleteSession', { id: deleting?.id }); setDeleting(null); }
    catch (error) { notify((error as Error).message); setDeleting(null); }
  };
  return <VStack className="content">
    <HStack hAlign="between" vAlign="center" className="page-heading"><VStack gap={2}><Heading level={1}>Your sessions</Heading><p className="muted small">Conversations, answers, and notes. Saved on this computer.</p></VStack><Action label="New session" icon={<Plus />} variant="primary" onClick={onCreate} /></HStack>
    <HStack className="history-tools"><TextInput label="Search sessions" isLabelHidden value={query} onChange={setQuery} type="search" startIcon={<Search />} placeholder="Search your sessions…" width="100%" hasClear /></HStack>
    {!filtered.length ? <EmptyPane icon={<HistoryIcon />} title={query ? 'No matching sessions' : 'Your first conversation starts here'}>{query ? 'Try a different name or keyword.' : 'Create a session to keep transcripts, AI answers, and notes together.'}</EmptyPane> : <VStack className="session-list">
      {filtered.map(session => <HStack key={session.id} vAlign="center" className="history-row"><MessageSquare /><button className="history-open" onClick={() => onOpen(session)}><strong>{session.title}</strong><HStack className="history-details" wrap="wrap"><time dateTime={session.createdAt}>{new Date(session.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time><p>{session.mode}</p><p>{duration(session.duration)}</p><p>{session.messages.filter(message => message.role === 'assistant').length} answers</p></HStack></button><Action label={`Export ${session.title}`} icon={<Download />} iconOnly variant="ghost" onClick={() => void bridge.invoke<boolean>('exportSession', { id: session.id }).then(saved => { if (saved) notify('Session exported.'); }).catch(error => notify(error.message))} /><Action label={`Delete ${session.title}`} icon={<Trash2 />} iconOnly variant="ghost" onClick={() => setDeleting(session)} /></HStack>)}
    </VStack>}
    {deleting && <Confirm title="Delete this session?" confirm="Delete session" onConfirm={() => void remove()} onCancel={() => setDeleting(null)}>“{deleting.title}” and its local transcript, answers, and notes will be deleted.</Confirm>}
  </VStack>;
}
