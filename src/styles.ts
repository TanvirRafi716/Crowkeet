export const APP_STYLES = `
/* Hallmark · shape: app screen · genre: modern-minimal · theme: supplied ParakeetAI reference · v2.0.0 */
/* Critique: Preserve the task-focused desktop shell; distinguish listening, connection errors and saved session state. */
html, body { overflow-x: clip; margin: 0; min-height: 100%; }
* { box-sizing: border-box; }
body, button, input, select, textarea { font-family: var(--font-app); }
body { background: var(--color-background-body); }
button, a, input, textarea, select { -webkit-app-region: no-drag; }
button { cursor: pointer; }
button:disabled { cursor: default; }
:focus-visible { outline: 2px solid var(--color-app-focus); outline-offset: 3px; }
::selection { background: var(--color-app-selection); color: var(--color-app-ink); }
input, textarea { caret-color: var(--color-app-accent); }
* { scrollbar-width: thin; scrollbar-color: var(--color-app-line) var(--color-app-clear); }
button, a { -webkit-tap-highlight-color: var(--color-app-clear); }
.app-root { min-height: 100dvh; height: 100dvh; color: var(--color-app-ink); background: var(--color-app-ground); font-family: var(--font-app); }
.app-root h1, .app-root h2, .app-root h3 { color: var(--color-app-ink); overflow-wrap: break-word; min-width: 0; letter-spacing: -0.025em; }
.app-root p { margin: 0; }
.app-root svg { width: var(--size-icon); height: var(--size-icon); flex-shrink: 0; stroke-width: 1.8; }
.titlebar { height: var(--size-titlebar); min-height: var(--size-titlebar); border-bottom: var(--space-hairline) solid var(--color-app-line); background: var(--color-app-surface); -webkit-app-region: drag; user-select: none; padding-inline: var(--spacing-4); }
.brand { font-size: var(--size-brand-wordmark); font-weight: 720; line-height: 1.1; letter-spacing: -0.035em; color: var(--color-app-ink); white-space: nowrap; }
.brand-logo { width: var(--size-brand-logo); height: var(--size-brand-logo); padding: var(--spacing-1); object-fit: contain; flex-shrink: 0; background-color: var(--color-app-tint); border: var(--space-hairline) solid var(--color-app-brand-edge); border-radius: var(--radius-app); }
.window-controls { margin-right: calc(-1 * var(--spacing-2)); }
.window-controls button { min-width: 2.3rem; min-height: 2.3rem; }
.workspace-scroll { flex: 1; min-height: 0; overflow-y: auto; }
.shell-nav { max-width: var(--size-container); width: 100%; margin-inline: auto; padding: var(--spacing-4) var(--spacing-6); border-bottom: var(--space-hairline) solid var(--color-app-line); }
.nav-tabs { gap: var(--spacing-1); }
.nav-tabs button[aria-current=page] { background: var(--color-app-tint); color: var(--color-app-ink); box-shadow: inset 0 0 0 var(--space-hairline) var(--color-app-brand-edge); }
.connection-tag { color: var(--color-app-accent); font-size: 0.8rem; }
.connection-tag svg { width: 0.95rem; height: 0.95rem; }
.content { width: 100%; max-width: var(--size-container); margin-inline: auto; padding: var(--spacing-8) var(--spacing-6); }
.connection-page { flex: 1; min-height: 0; overflow-y: auto; padding: var(--spacing-10) var(--spacing-5); }
.connect-form { width: 100%; max-width: 29rem; margin: auto; padding: var(--spacing-8); background: var(--color-app-surface); border: var(--space-hairline) solid var(--color-app-line); border-radius: 1.1rem; box-shadow: 0 8px 28px var(--color-app-shadow); }
.connect-intro { text-align: center; padding-bottom: var(--spacing-4); }
.connect-mark { color: var(--color-app-accent); background: var(--color-app-tint); border-radius: var(--radius-app); padding: var(--spacing-3); align-self: center; }
.connect-mark svg { width: 1.8rem; height: 1.8rem; }
.connect-form h1 { font-size: 1.65rem; font-weight: 600; }
.muted { color: var(--color-app-muted); }
.small { font-size: 0.82rem; line-height: 1.55; }
.legal-note { border-top: var(--space-hairline) solid var(--color-app-line); padding-top: var(--spacing-4); color: var(--color-app-muted); font-size: 0.8rem; line-height: 1.6; }
.error { padding: var(--spacing-3); color: var(--color-app-danger); background: var(--color-app-danger-tint); border-radius: var(--radius-app); font-size: 0.86rem; line-height: 1.5; }
.notice { padding: var(--spacing-3); color: var(--color-app-warning); background: var(--color-app-warning-tint); border-radius: var(--radius-app); font-size: 0.84rem; line-height: 1.5; }
.toast { position: fixed; bottom: var(--spacing-5); left: 50%; transform: translateX(-50%); width: max-content; max-width: min(90%, 36rem); padding: var(--spacing-3) var(--spacing-4); border: var(--space-hairline) solid var(--color-app-line); border-radius: var(--radius-app); background: var(--color-app-surface); color: var(--color-app-ink); box-shadow: 0 5px 22px var(--color-app-shadow); z-index: 100; font-size: 0.85rem; }
.page-heading { margin-bottom: var(--spacing-6); }
.page-heading h1 { font-size: 1.75rem; font-weight: 600; }
.prepare-layout { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: var(--spacing-8); }
.prepare-main { min-width: 0; max-width: var(--size-form); }
.form-section { padding-block: var(--spacing-5); border-bottom: var(--space-hairline) solid var(--color-app-line); }
.form-section:first-child { padding-top: 0; }
.form-section h2 { font-size: 1rem; font-weight: 600; }
.context-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-4); }
.mode-options { gap: var(--spacing-2); }
.mode-options button { flex: 1; }
.selected-action button { background: var(--color-app-tint); color: var(--color-app-accent); box-shadow: inset 0 0 0 var(--space-hairline) var(--color-app-accent); }
.document-row { padding-block: var(--spacing-2); font-size: 0.85rem; border-bottom: var(--space-hairline) solid var(--color-app-line); }
.document-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.prepare-aside { padding-left: var(--spacing-6); border-left: var(--space-hairline) solid var(--color-app-line); color: var(--color-app-muted); font-size: 0.84rem; line-height: 1.65; }
.prepare-aside h2 { font-size: 0.95rem; }
.shortcut-row { padding-block: var(--spacing-2); gap: var(--spacing-2); font-size: 0.78rem; }
kbd { display: inline-flex; align-items: center; white-space: nowrap; background: var(--color-app-raised); color: var(--color-app-muted); border: var(--space-hairline) solid var(--color-app-line); border-radius: 0.3rem; padding: 0.15rem 0.35rem; font-family: var(--font-app); font-size: 0.7rem; }
.session-shell { flex: 1; min-height: 0; }
.session-toolbar { padding: var(--spacing-4) var(--spacing-5); border-bottom: var(--space-hairline) solid var(--color-app-line); background: var(--color-app-surface); }
.session-title { flex: 1; min-width: 0; }
.session-title h1 { font-size: 1.1rem; font-weight: 600; }
.session-meta { font-size: 0.77rem; color: var(--color-app-muted); }
.live-label { color: var(--color-app-accent); font-weight: 600; }
.session-panes { flex: 1; min-height: 0; align-items: stretch; gap: 0; }
.transcript-pane { flex: 0 0 34%; min-width: 15rem; min-height: 0; border-right: var(--space-hairline) solid var(--color-app-line); background: var(--color-app-ground); }
.answer-pane { flex: 1; min-width: 0; min-height: 0; background: var(--color-app-surface); }
.pane-heading { min-height: 3.3rem; padding: var(--spacing-3) var(--spacing-5); border-bottom: var(--space-hairline) solid var(--color-app-line); }
.pane-heading h2 { font-size: 0.87rem; font-weight: 600; }
.pane-tabs button { font-size: 0.82rem; }
.pane-tabs .active button { color: var(--color-app-accent); background: var(--color-app-tint); }
.pane-body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: var(--spacing-5); }
.empty-pane { flex: 1; min-height: 12rem; text-align: center; max-width: 25rem; margin: auto; padding: var(--spacing-6); }
.empty-pane svg { width: 1.7rem; height: 1.7rem; color: var(--color-app-muted); }
.empty-pane h2 { font-size: 1.15rem; font-weight: 600; }
.empty-pane p { color: var(--color-app-muted); font-size: 0.87rem; line-height: 1.65; }
.transcript-turn { gap: var(--spacing-2); margin-bottom: var(--spacing-5); }
.transcript-turn p { font-size: var(--transcript-size, 0.92rem); line-height: 1.7; overflow-wrap: anywhere; }
.speaker { font-size: 0.76rem; font-weight: 600; color: var(--color-app-muted); }
.speaker.you { color: var(--color-app-accent); }
.timestamp { font-size: 0.7rem; color: var(--color-app-muted); font-variant-numeric: tabular-nums; }
.partial { opacity: 0.7; }
.chat-turn { gap: var(--spacing-3); margin-bottom: var(--spacing-6); }
.user-question { align-self: flex-end; max-width: 88%; padding: var(--spacing-3) var(--spacing-4); border-radius: var(--radius-app); background: var(--color-app-raised); font-size: 0.9rem; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.answer-meta { color: var(--color-app-accent); font-size: 0.78rem; font-weight: 600; }
.markdown { display: block; color: var(--color-app-ink); font-size: var(--answer-size, 0.94rem); line-height: 1.75; overflow-wrap: anywhere; }
.markdown > :first-child { margin-top: 0; }
.markdown p { margin-block: 0 var(--spacing-3); }
.markdown h1, .markdown h2, .markdown h3 { font-size: 1.1em; margin-block: var(--spacing-4) var(--spacing-2); }
.markdown ul, .markdown ol { padding-left: var(--spacing-5); margin-block: var(--spacing-2) var(--spacing-3); }
.markdown li { margin-bottom: var(--spacing-1); }
.markdown pre { overflow-x: auto; border: var(--space-hairline) solid var(--color-app-line); border-radius: var(--radius-app); padding: var(--spacing-4); background: var(--color-app-raised); margin-block: var(--spacing-3); }
.markdown code { font-family: var(--font-code); font-size: 0.88em; background: var(--color-app-raised); border-radius: 0.2rem; padding: 0.1em 0.25em; }
.markdown pre code { padding: 0; background: var(--color-app-clear); }
.markdown table { border-collapse: collapse; display: block; overflow-x: auto; margin-block: var(--spacing-3); }
.markdown th, .markdown td { text-align: left; padding: var(--spacing-2) var(--spacing-3); border: var(--space-hairline) solid var(--color-app-line); }
.markdown blockquote { padding-left: var(--spacing-4); border-left: var(--space-hairline) solid var(--color-app-line); margin-left: 0; color: var(--color-app-muted); }
.markdown a { color: var(--color-app-accent); text-decoration: underline; text-underline-offset: 0.2em; }
.answer-actions { opacity: 0.8; }
.answer-actions button { min-height: 1.8rem; }
.composer-area { padding: var(--spacing-3) var(--spacing-4) var(--spacing-4); border-top: var(--space-hairline) solid var(--color-app-line); }
.quick-actions { gap: var(--spacing-1); padding-bottom: var(--spacing-2); }
.quick-actions button { font-size: 0.77rem; }
.composer-box { background: var(--color-app-ground); border: var(--space-hairline) solid var(--color-app-line); border-radius: var(--radius-app); padding: var(--spacing-3); }
.composer-box textarea { resize: none; background: var(--color-app-clear); border: 0; width: 100%; min-height: 3rem; max-height: 10rem; color: var(--color-app-ink); font-size: 0.9rem; line-height: 1.55; padding: 0; }
.composer-box textarea:focus-visible { outline-offset: 4px; }
.composer-box textarea::placeholder { color: var(--color-app-muted); }
.composer-hint { font-size: 0.71rem; color: var(--color-app-muted); }
.attachments { gap: var(--spacing-2); padding-bottom: var(--spacing-2); }
.attachment { position: relative; }
.attachment img { width: 6rem; height: 3.5rem; object-fit: cover; border: var(--space-hairline) solid var(--color-app-line); border-radius: 0.35rem; }
.attachment button { position: absolute; right: 0; top: 0; background: var(--color-app-surface); }
.audio-bar { min-height: 3.4rem; padding: var(--spacing-3) var(--spacing-5); border-top: var(--space-hairline) solid var(--color-app-line); background: var(--color-app-ground); }
.audio-source { font-size: 0.76rem; color: var(--color-app-muted); gap: var(--spacing-2); }
.audio-source.active { color: var(--color-app-accent); }
.audio-meter { display: flex; align-items: center; gap: 0.15rem; height: 1rem; }
.audio-meter i { display: block; width: 0.18rem; height: 0.7rem; border-radius: 0.1rem; background: currentColor; transform: scaleY(var(--level)); transform-origin: center; opacity: var(--meter-opacity); }
.elapsed { font-size: 0.8rem; font-variant-numeric: tabular-nums; color: var(--color-app-muted); }
.notes-area { flex: 1; width: 100%; resize: none; border: 0; outline-offset: -4px; padding: var(--spacing-5); color: var(--color-app-ink); background: var(--color-app-surface); font-size: 0.95rem; line-height: 1.8; }
.history-tools { margin-bottom: var(--spacing-5); }
.session-list { border-top: var(--space-hairline) solid var(--color-app-line); }
.history-row { padding: var(--spacing-4) 0; border-bottom: var(--space-hairline) solid var(--color-app-line); gap: var(--spacing-4); }
.history-open { flex: 1; min-width: 0; border: 0; padding: var(--spacing-2) 0; text-align: left; color: var(--color-app-ink); background: var(--color-app-clear); }
.history-open:hover { color: var(--color-app-accent); }
.history-open strong { display: block; margin-bottom: var(--spacing-1); font-size: 0.96rem; font-weight: 600; }
.history-details { gap: var(--spacing-3); font-size: 0.78rem; color: var(--color-app-muted); }
.settings-content { max-width: 50rem; }
.settings-section { padding-block: var(--spacing-6); border-bottom: var(--space-hairline) solid var(--color-app-line); }
.settings-section h2 { font-size: 1.05rem; font-weight: 600; margin-bottom: var(--spacing-4); }
.settings-row { padding-block: var(--spacing-3); }
.range-field { display: flex; flex-direction: column; gap: var(--spacing-3); color: var(--color-app-ink); font-size: 0.88rem; }
.range-field input { width: 100%; accent-color: var(--color-app-accent); }
.overlay-root { background: var(--color-app-ground); border: var(--space-hairline) solid var(--color-app-line); }
.floating-dock { padding-inline: var(--spacing-1) var(--spacing-2); background: var(--color-dock-surface); border: var(--space-hairline) solid var(--color-dock-edge); border-radius: var(--radius-dock); -webkit-app-region: drag; }
.floating-dock .dock-grip { width: var(--size-dock-grip); height: var(--size-dock-icon); color: var(--color-app-muted); cursor: grab; }
.floating-dock button { width: var(--size-dock-action); height: var(--size-dock-action); border-radius: var(--radius-app); color: var(--color-app-ink); }
.floating-dock button svg { height: var(--size-dock-icon); width: var(--size-dock-icon); }
.floating-dock button:enabled:hover { color: var(--color-app-accent); background: var(--color-app-surface); }
.floating-dock button:has(.brand-logo) { width: var(--size-dock-mark); height: var(--size-dock-mark); }
.floating-dock .brand-logo { display: block; width: var(--size-dock-mark); height: var(--size-dock-mark); max-width: none; padding: var(--spacing-1); background: var(--color-dock-mark); border-radius: var(--radius-app); }
.floating-dock button:focus-visible { outline: var(--space-focus-ring) solid var(--color-app-focus); outline-offset: var(--space-hairline); }
.floating-dock button:hover .brand-logo, .floating-dock button:focus-visible .brand-logo { border-color: var(--color-app-accent); }
.overlay-titlebar { min-height: 3rem; height: 3rem; flex-shrink: 0; padding-inline: var(--spacing-3); }
.overlay-titlebar .brand { font-size: var(--size-brand-wordmark-compact); }
.overlay-titlebar .brand-logo { width: var(--size-brand-logo-compact); height: var(--size-brand-logo-compact); }
.overlay-controls { flex-shrink: 0; padding: var(--spacing-1) var(--spacing-3); border-bottom: var(--space-hairline) solid var(--color-app-line); }
.overlay-question { font-size: 0.82rem; line-height: 1.5; color: var(--color-app-muted); padding: var(--spacing-3) var(--spacing-4); border-bottom: var(--space-hairline) solid var(--color-app-line); max-height: min(6.5rem, 25dvh); overflow-y: auto; overflow-wrap: anywhere; flex-shrink: 0; }
.overlay-answer { flex: 1; min-height: 0; overflow-y: auto; padding: var(--spacing-4); }
.overlay-actions { padding: var(--spacing-2) var(--spacing-3); border-top: var(--space-hairline) solid var(--color-app-line); flex-shrink: 0; }
.confirm-dialog { position: fixed; inset: 0; z-index: 110; display: flex; align-items: center; justify-content: center; background: var(--color-app-shadow); padding: var(--spacing-5); }
.confirm-content { background: var(--color-app-surface); border: var(--space-hairline) solid var(--color-app-line); border-radius: var(--radius-app); padding: var(--spacing-6); max-width: 25rem; box-shadow: 0 10px 35px var(--color-app-shadow); }
.confirm-content h2 { font-size: 1.2rem; }
.desktop-required { max-width: 34rem; margin: auto; padding: var(--spacing-8); }
summary { cursor: pointer; color: var(--color-app-ink); font-weight: 500; line-height: 1.6; }
.session-toolbar .session-title { min-width: 12rem; }
.pane-heading { gap: var(--spacing-2); }
.transcript-pane.is-minimized { flex-basis: calc(var(--spacing-6) * 2); min-width: calc(var(--spacing-6) * 2); }
.transcript-pane.is-minimized .pane-heading { padding: var(--spacing-2); }
.attachments { flex-wrap: wrap; }
.saved-screenshots img { max-width: 100%; max-height: calc(var(--spacing-10) * 10); object-fit: contain; align-self: flex-start; border: var(--space-hairline) solid var(--color-app-line); border-radius: var(--radius-app); }
.answer-steps { padding-inline-start: var(--spacing-5); margin: 0; line-height: 1.7; }
.answer-diagram { margin: var(--spacing-3) 0; max-width: 100%; }
.answer-diagram figcaption { color: var(--color-app-muted); margin-bottom: var(--spacing-2); }
.app-root .answer-diagram svg { width: 100%; height: auto; max-height: calc(var(--spacing-10) * 20); stroke-width: 1.4; }
.answer-diagram rect { fill: var(--color-app-raised); stroke: var(--color-app-line); }
.answer-diagram text { fill: var(--color-app-ink); font-family: var(--font-app); }
.answer-diagram marker path { fill: var(--color-app-muted); }
.answer-diagram .diagram-edge { stroke: var(--color-app-muted); fill: none; }
.answer-diagram .diagram-edge-label { fill: var(--color-app-muted); }
.overlay-transcript { flex: 0 1 auto; min-height: 0; max-height: 22dvh; overflow-y: auto; padding: var(--spacing-3); border-top: var(--space-hairline) solid var(--color-app-line); font-size: var(--text-supporting-size); overflow-wrap: anywhere; }
.overlay-options { position: relative; }
.overlay-options summary { display: flex; padding: var(--spacing-2); list-style: none; border-radius: var(--radius-app); }
.overlay-options summary:hover { background: var(--color-app-raised); }
.overlay-options-menu { position: fixed; bottom: calc(var(--spacing-10) + var(--spacing-3)); left: var(--spacing-3); right: var(--spacing-3); max-height: 70dvh; overflow-y: auto; padding: var(--spacing-4); border: var(--space-hairline) solid var(--color-app-line); border-radius: var(--radius-app); background: var(--color-app-surface); z-index: 5; box-shadow: var(--spacing-1) var(--spacing-2) var(--spacing-5) var(--color-app-shadow); }
@media (max-width: 900px) {
  .prepare-layout { grid-template-columns: minmax(0, 1fr); }
  .prepare-aside { border-left: 0; border-top: var(--space-hairline) solid var(--color-app-line); padding: var(--spacing-5) 0; }
  .prepare-aside .shortcuts { flex-direction: row; flex-wrap: wrap; gap: var(--spacing-4); }
  .transcript-pane { flex-basis: 37%; min-width: 13rem; }
  .content { padding: var(--spacing-6) var(--spacing-5); }
}
@media (max-width: 640px) {
  .connection-tag, .composer-hint { display: none; }
  .context-fields { grid-template-columns: minmax(0, 1fr); }
  .session-panes { flex-direction: column; }
  .transcript-pane { flex: 0 0 30%; min-height: 9rem; border-right: 0; border-bottom: var(--space-hairline) solid var(--color-app-line); }
  .answer-pane { min-height: 16rem; }
  .session-toolbar { padding: var(--spacing-3); flex-wrap: wrap; }
  .audio-bar { flex-wrap: wrap; gap: var(--spacing-2); }
  .shell-nav { padding: var(--spacing-3); }
  .connect-form { padding: var(--spacing-5); }
  .shell-nav { flex-wrap: wrap; gap: var(--spacing-2); }
  .session-panes { overflow-y: auto; }
  .session-panes > .answer-pane { min-height: 26rem; }
  .session-shell .audio-bar { font-size: var(--text-supporting-size); }
  .window-controls { margin-right: 0; }
}
@media (prefers-reduced-motion: no-preference) {
  .app-root button { transition: background-color var(--motion-control), color var(--motion-control), box-shadow var(--motion-control); }
  .audio-meter i { transition: transform var(--motion-press); }
  .floating-dock .brand-logo { transition: transform var(--motion-press), border-color var(--motion-control); }
  .floating-dock button:not(:disabled):active .brand-logo { transform: scale(0.94); }
}
@media (prefers-reduced-motion: reduce) {
  .app-root button { transition: none; }
}
`;
