import { useId } from 'react';
import type { Message } from './types';

export function AnswerDiagram({ diagram }: { diagram: NonNullable<Message['detail']>['diagram'] }) {
  const marker = `arrow-${useId().replace(/:/g, '')}`;
  if (!diagram.nodes.length) return null;
  const description = `${marker}-description`;
  const labels = new Map(diagram.nodes.map(node => [node.id, node.label]));
  const relationships = diagram.edges.map(edge => `${labels.get(edge.from) || edge.from} ${edge.label || 'connects to'} ${labels.get(edge.to) || edge.to}.`).join(' ');
  const positions = new Map(diagram.nodes.map((node, index) => [node.id, { x: 20, y: 25 + index * 90 }]));
  return <figure className="answer-diagram"><figcaption>Diagram</figcaption><svg role="img" aria-label="Answer diagram" aria-describedby={description} viewBox={`0 0 480 ${diagram.nodes.length * 90 + 10}`}>
    <desc id={description}>Nodes: {diagram.nodes.map(node => node.label).join(', ')}. {relationships}</desc>
    <defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" /></marker></defs>
    {diagram.edges.map((edge, index) => {
      const from = positions.get(edge.from), to = positions.get(edge.to);
      if (!from || !to) return null;
      const right = 350 + index % 4 * 18;
      return <g key={`${edge.from}-${edge.to}-${index}`}><path className="diagram-edge" d={`M 320 ${from.y + 28} C ${right} ${from.y + 28}, ${right} ${to.y + 28}, 320 ${to.y + 28}`} markerEnd={`url(#${marker})`} /><title>{edge.label || `${edge.from} to ${edge.to}`}</title>{edge.label && <text className="diagram-edge-label" x={right} y={(from.y + to.y) / 2 + 24} fontSize={16}>{edge.label.slice(0, 10)}</text>}</g>;
    })}
    {diagram.nodes.map(node => { const position = positions.get(node.id)!; return <g key={node.id}><rect x={position.x} y={position.y} width="300" height="56" rx="8" /><text x={position.x + 150} y={position.y + 34} textAnchor="middle" fontSize={20}>{node.label.slice(0, 26)}</text><title>{node.label}</title></g>; })}
  </svg></figure>;
}
