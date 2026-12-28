import type { ProviderConnection } from './types';

type Preset = Pick<ProviderConnection, 'name' | 'type' | 'baseUrl' | 'model' | 'transcriptionModel'>;

export const presets: Preset[] = [
  { name: 'Groq', type: 'openai', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', transcriptionModel: 'whisper-large-v3-turbo' },
  { name: 'OpenAI', type: 'openai', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4.1-mini', transcriptionModel: 'whisper-1' },
  { name: 'Claude', type: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-6', transcriptionModel: '' },
  { name: 'DeepSeek', type: 'openai', baseUrl: 'https://api.deepseek.com', model: 'deepseek-v4-flash', transcriptionModel: '' },
  { name: 'OpenRouter', type: 'openai', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4.1-mini', transcriptionModel: '' },
];

export function supportsWhisper(provider: Pick<Preset, 'type' | 'baseUrl'>) {
  if (provider.type !== 'openai') return false;
  try {
    const host = new URL(provider.baseUrl).hostname;
    return !presets.some(preset => !preset.transcriptionModel && new URL(preset.baseUrl).hostname === host);
  } catch { return false; }
}
