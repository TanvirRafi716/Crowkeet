const answerSchema = {
  type: 'OBJECT', required: ['question', 'answer', 'steps', 'code', 'language', 'explanation', 'diagram'],
  properties: {
    question: { type: 'STRING' }, answer: { type: 'STRING' },
    steps: { type: 'ARRAY', items: { type: 'STRING' } },
    code: { type: 'STRING' }, language: { type: 'STRING' }, explanation: { type: 'STRING' },
    diagram: { type: 'OBJECT', required: ['nodes', 'edges'], properties: {
      nodes: { type: 'ARRAY', items: { type: 'OBJECT', required: ['id', 'label'], properties: { id: { type: 'STRING' }, label: { type: 'STRING' } } } },
      edges: { type: 'ARRAY', items: { type: 'OBJECT', required: ['from', 'to', 'label'], properties: { from: { type: 'STRING' }, to: { type: 'STRING' }, label: { type: 'STRING' } } } },
    } },
  },
};

function parseAnswer(raw, final = false) {
  const clean = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const data = JSON.parse(clean);
    if (typeof data.answer !== 'string') return { text: raw };
    const nodes = (Array.isArray(data.diagram?.nodes) ? data.diagram.nodes : []).filter(node => typeof node.id === 'string' && typeof node.label === 'string').slice(0, 12);
    const ids = new Set(nodes.map(node => node.id));
    const edges = (Array.isArray(data.diagram?.edges) ? data.diagram.edges : []).filter(edge => ids.has(edge.from) && ids.has(edge.to)).slice(0, 20);
    const detail = { question: String(data.question || ''), steps: (Array.isArray(data.steps) ? data.steps : []).filter(item => typeof item === 'string').slice(0, 20), code: String(data.code || ''), language: String(data.language || ''), explanation: String(data.explanation || ''), diagram: { nodes, edges } };
    return { text: data.answer, detail };
  } catch {
    if (!clean.trimStart().startsWith('{')) return { text: raw };
    const match = /"answer"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(clean);
    if (match) {
      let partial = match[1];
      if (partial.endsWith('\\')) partial = partial.slice(0, -1);
      partial = partial.replace(/\\u[\da-f]{0,3}$/i, '');
      try { return { text: JSON.parse(`"${partial}"`) }; } catch { /* Wait for a complete JSON escape. */ }
    }
    return { text: final ? raw : '' };
  }
}

function answerMarkdown(message) {
  const detail = message.detail;
  return [message.text, detail?.steps?.length ? `### Key steps\n${detail.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}` : '', detail?.code ? `\`\`\`${detail.language.replace(/[^\w+-]/g, '')}\n${detail.code}\n\`\`\`` : '', detail?.explanation, detail?.diagram?.edges?.length ? `### Diagram\n${detail.diagram.edges.map(edge => `${detail.diagram.nodes.find(node => node.id === edge.from)?.label} -> ${detail.diagram.nodes.find(node => node.id === edge.to)?.label}${edge.label ? `: ${edge.label}` : ''}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
}

function correctVocabulary(text, vocabulary = '') {
  let result = text;
  for (const line of vocabulary.split('\n').slice(0, 100)) {
    const [canonical, variants] = line.split('=');
    if (!canonical?.trim() || !variants) continue;
    for (const variant of variants.split(',').map(value => value.trim()).filter(Boolean)) {
      const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      result = result.replace(new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'giu'), () => canonical.trim());
    }
  }
  return result;
}

module.exports = { answerSchema, parseAnswer, answerMarkdown, correctVocabulary };
