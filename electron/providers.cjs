const { readSSE } = require('./gemini.cjs');
const { answerSchema } = require('./structured.cjs');

const DEFAULT_URLS = { openai: 'https://api.openai.com/v1', anthropic: 'https://api.anthropic.com/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta' };

function providerConfig(input = {}) {
  if (!Object.hasOwn(DEFAULT_URLS, input.type)) throw new Error('Choose a supported provider format.');
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 100) throw new Error('Enter a provider name of at most 100 characters.');
  if (typeof input.model !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._/:@+-]{0,179}$/.test(input.model)) throw new Error('Enter a valid model ID from your provider.');
  if (typeof input.baseUrl !== 'string' || input.baseUrl.length > 2048) throw new Error('Enter a valid provider Base URL.');
  let url;
  try { url = new URL(input.baseUrl.trim() || DEFAULT_URLS[input.type]); } catch { throw new Error('Enter a complete Base URL, including https://.'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:') || url.username || url.password || url.search || url.hash) throw new Error('Use HTTPS, or HTTP on localhost. Keep credentials, query parameters and fragments out of the Base URL.');
  url.pathname = url.pathname.replace(/\/(?:chat\/completions|messages)\/?$/, '').replace(/\/+$/, '');
  const transcriptionModel = typeof input.transcriptionModel === 'string' && input.transcriptionModel.trim() ? input.transcriptionModel.trim() : 'whisper-1';
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._/:@+-]{0,179}$/.test(transcriptionModel)) throw new Error('Enter a valid transcription model ID.');
  return { name: input.name.trim(), type: input.type, baseUrl: url.href.replace(/\/$/, ''), model: input.model, transcriptionModel, local };
}

function openAIRequest(body) {
  const messages = [{ role: 'system', content: body.systemInstruction.parts.map(part => part.text).join('\n\n') }];
  for (const turn of body.contents) messages.push({ role: turn.role === 'model' ? 'assistant' : 'user', content: turn.parts.map(part => part.inlineData ? { type: 'image_url', image_url: { url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` } } : { type: 'text', text: part.text || '' }) });
  return { messages, stream: true, max_tokens: body.generationConfig.maxOutputTokens,
    ...(body.generationConfig.responseMimeType === 'application/json' ? { response_format: { type: 'json_object' } } : {}) };
}

function anthropicRequest(body) {
  return { system: body.systemInstruction.parts.map(part => part.text).join('\n\n'), messages: body.contents.map(turn => ({ role: turn.role === 'model' ? 'assistant' : 'user', content: turn.parts.map(part => part.inlineData ? { type: 'image', source: { type: 'base64', media_type: part.inlineData.mimeType, data: part.inlineData.data } } : { type: 'text', text: part.text || '' }) })), max_tokens: body.generationConfig.maxOutputTokens, stream: true };
}

function structuredInstructions(body) {
  if (body.generationConfig.responseMimeType !== 'application/json') return body;
  return { ...body, systemInstruction: { parts: [...body.systemInstruction.parts, { text: `Return only valid JSON matching this schema. Use empty strings/arrays for unused sections:\n${JSON.stringify(body.generationConfig.responseSchema || answerSchema)}` }] } };
}

function providerError(error, key) {
  let text = String(error?.message || error || 'Provider request failed.');
  if (key) text = text.split(key).join('[redacted]');
  return text.replace(/([?&](?:key|api_key)=)[^&\s]+/gi, '$1[redacted]').slice(0, 650);
}

async function generateProviderAnswer({ provider, key, body, signal, onText = () => {}, fetcher = fetch }) {
  const config = providerConfig(provider);
  const request = structuredInstructions(body);
  let endpoint, payload, headers;
  if (config.type === 'openai') {
    endpoint = `${config.baseUrl}/chat/completions`;
    payload = { model: config.model, ...openAIRequest(request) };
    headers = { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) };
  } else if (config.type === 'anthropic') {
    endpoint = `${config.baseUrl}/messages`;
    payload = { model: config.model, ...anthropicRequest(request) };
    headers = { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' };
  } else {
    endpoint = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:streamGenerateContent?alt=sse`;
    payload = body;
    headers = { 'content-type': 'application/json', 'x-goog-api-key': key };
  }
  try {
    const requestSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(120000)]) : AbortSignal.timeout(120000);
    const response = await fetcher(endpoint, { method: 'POST', headers, body: JSON.stringify(payload), signal: requestSignal, redirect: 'error' });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(providerError(error.error || `Provider returned HTTP ${response.status}.`, key));
    }
    let text = '';
    for await (const event of readSSE(response.body)) {
      if (event.error) throw new Error(providerError(event.error, key));
      let delta = '';
      if (config.type === 'openai') {
        delta = event.choices?.[0]?.delta?.content || '';
        if (Array.isArray(delta)) delta = delta.map(part => part.text || '').join('');
        if (event.choices?.[0]?.finish_reason === 'length') throw new Error('The provider reached its answer limit. Ask for a shorter answer or continuation.');
      } else if (config.type === 'anthropic') {
        if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') delta = event.delta.text;
        if (event.type === 'content_block_start' && event.content_block?.type === 'text') delta = event.content_block.text;
      } else {
        delta = (event.candidates?.[0]?.content?.parts || []).filter(part => !part.thought).map(part => part.text || '').join('');
      }
      if (typeof delta === 'string' && delta) { text += delta; onText(delta); }
    }
    if (!text.trim()) throw new Error('This provider returned no answer text. Check its model ID, streaming and image support.');
    return text;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(providerError(error, key));
  }
}

module.exports = { DEFAULT_URLS, providerConfig, openAIRequest, anthropicRequest, generateProviderAnswer, providerError };
