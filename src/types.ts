export type Source = 'microphone' | 'system';
export type SourceStatus = 'off' | 'connecting' | 'listening' | 'reconnecting' | 'error';
export interface Settings {
  answerModel: string; liveModel: string; language: string; answerLanguage: string;
  answerProviderId: string; transcriptionProviderId: string;
  answerLength: string; autoAnswer: boolean; microphone: boolean; systemAudio: boolean;
  autoAnswerSource: 'both' | 'microphone' | 'system'; openOverlayOnStart: boolean;
  microphoneId: string; displayId: string; privateMode: boolean;
  overlayOpacity: number; fontSize: number; theme: 'light' | 'dark' | 'system';
  answerFormat: string; answerTone: string; useStarMethod: boolean; useFillerWords: boolean;
  structuredAnswers: boolean; contextScope: 'full' | 'recent'; smartAutoAnswer: boolean;
  vocabulary: string; mockVoice: boolean; recoverAudio: boolean; meetingDetection: boolean;
  zoom: number; clickThrough: boolean; overlayDisplayId: string; overlayAnchor: string; overlayHeight: number;
  transcriptVisible: boolean; transcriptMinimized: boolean; overlayTranscript: boolean;
}
export type AnswerPreferences = Pick<Settings, 'answerModel' | 'answerLength' | 'answerLanguage' | 'answerFormat' | 'answerTone' | 'useStarMethod' | 'useFillerWords' | 'structuredAnswers' | 'contextScope'>;
export interface Model { id: string; name: string; methods: string[] }
export interface ContextDocument { id?: string; name: string; text: string; truncated?: boolean; kind?: 'resume' | 'reference' }
export interface Transcript { id: string; source: Source; text: string; createdAt: string }
export interface Message {
  id: string; role: 'user' | 'assistant'; text: string; createdAt: string;
  status: 'done' | 'streaming' | 'stopped' | 'error'; error?: string; attachmentCount?: number;
  screenshots?: { id: string }[]; kind?: 'answer' | 'interviewer'; providerName?: string;
  detail?: { question: string; steps: string[]; code: string; language: string; explanation: string; diagram: { nodes: { id: string; label: string }[]; edges: { from: string; to: string; label?: string }[] } };
}
export interface Session {
  id: string; title: string; mode: string; context: string; documents: ContextDocument[];
  notes: string; createdAt: string; endedAt: string | null; transcript: Transcript[];
  messages: Message[]; duration: number;
  preferences: AnswerPreferences; company: string; jobDescription: string; jobPostUrl: string; mockInterview: boolean;
  transcriptClearedAt?: string;
}
export interface Screenshot { id: string; preview: string }
export interface ProviderConnection { id: string; name: string; type: 'openai' | 'anthropic' | 'gemini'; baseUrl: string; model: string; transcriptionModel: string; connected: boolean; remembered: boolean; local: boolean }
export interface Bootstrap {
  connected: boolean; remembered: boolean; settings: Settings; models: Model[]; sessions: Session[];
  activeId: string | null; sources: Record<Source, SourceStatus>; overlayVisible: boolean;
  overlayMode: 'answer' | 'dock';
  shortcutStatus: Record<string, boolean>; warning: string; version: string;
  documents: ContextDocument[]; meetingDetected: string;
  providers: ProviderConnection[]; geminiConnected: boolean;
}
export type AppEvent =
  | { type: 'session'; session: Session }
  | { type: 'active'; sessionId: string }
  | { type: 'deleted'; sessionId: string }
  | { type: 'settings'; settings: Settings }
  | { type: 'connection'; connected: boolean; models: Model[]; geminiConnected?: boolean }
  | { type: 'providers'; providers: ProviderConnection[]; geminiConnected: boolean }
  | { type: 'models'; models: Model[] }
  | { type: 'audio-status'; sources: Record<Source, SourceStatus>; source?: Source; error?: string }
  | { type: 'partial'; source: Source; text: string }
  | { type: 'overlay'; visible: boolean }
  | { type: 'overlay-mode'; mode: 'answer' | 'dock' }
  | { type: 'navigate'; page: 'connect' | 'new' | 'history' | 'settings' | 'live' }
  | { type: 'screenshot'; image: Screenshot }
  | { type: 'error'; message: string }
  | { type: 'documents'; documents: ContextDocument[] }
  | { type: 'meeting'; app: string }
  | { type: 'detection'; status: 'checking' | 'detected' | 'no-question' | 'error' };

export interface DesktopBridge {
  isDesktop: boolean;
  invoke<T = unknown>(method: string, payload?: unknown): Promise<T>;
  onEvent(callback: (event: AppEvent) => void): () => void;
  sendAudio(source: Source, bytes: Uint8Array): void;
}

declare global { interface Window { parakeet?: DesktopBridge } }
