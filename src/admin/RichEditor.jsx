import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

// A small visual editor (no outside library): the author formats text with buttons, adds
// pictures from the computer, and the page is saved as HTML. The server cleans that HTML again.
const run = (cmd, val) => document.execCommand(cmd, false, val);

export default function RichEditor({ value, onChange, onWords }) {
  const box = useRef(null);
  const file = useRef(null);
  const saved = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [html, setHtml] = useState(false);
  const last = useRef(null);

  // load the starting text once, and again only when a different post is opened
  useEffect(() => {
    if (box.current && value !== last.current) { box.current.innerHTML = value || ''; last.current = value; count(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, html]);

  const count = () => onWords?.((box.current?.innerText || '').split(/\s+/).filter(Boolean).length);
  const emit = () => { const h = box.current.innerHTML; last.current = h; onChange(h); count(); };
  const keepRange = () => { const s = window.getSelection(); if (s.rangeCount && box.current.contains(s.anchorNode)) saved.current = s.getRangeAt(0).cloneRange(); };
  const restore = () => { box.current.focus(); if (saved.current) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(saved.current); } };
  const cmd = (c, v) => (e) => { e.preventDefault(); restore(); run(c, v); emit(); };

  const link = (e) => {
    e.preventDefault(); restore();
    const u = window.prompt('Link address (https://…)');
    if (!u) return;
    if (!/^(https?:|mailto:|tel:)/i.test(u)) { setErr('A link must start with https://'); return; }
    setErr(''); run('createLink', u); emit();
  };
  const pickImage = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    setBusy(true); setErr('');
    try {
      const r = await api.upload(f);
      const alt = window.prompt('Describe the picture (helps Google and blind readers)', '') || '';
      restore();
      run('insertHTML', `<figure><img src="${r.url.startsWith('/') ? (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '') + r.url : r.url}" alt="${alt.replace(/"/g, '&quot;')}"></figure><p><br></p>`);
      emit();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const paste = (e) => { // paste as plain text so Word / web styles do not leak in
    e.preventDefault();
    const t = e.clipboardData.getData('text/plain');
    run('insertText', t); emit();
  };
  const B = ({ c, v, label, title, b }) => <button type="button" title={title} onMouseDown={cmd(c, v)}>{b ? <b>{label}</b> : label}</button>;

  return (
    <div className="rte">
      <div className="rte-bar" role="toolbar" aria-label="Formatting">
        <B c="formatBlock" v="h2" label="H2" title="Heading" />
        <B c="formatBlock" v="h3" label="H3" title="Sub-heading" />
        <B c="formatBlock" v="p" label="¶" title="Normal text" />
        <i />
        <B c="bold" label="B" b title="Bold" />
        <button type="button" title="Italic" onMouseDown={cmd('italic')}><em>I</em></button>
        <button type="button" title="Underline" onMouseDown={cmd('underline')}><u>U</u></button>
        <i />
        <B c="insertUnorderedList" label="• List" title="Bullet list" />
        <B c="insertOrderedList" label="1. List" title="Numbered list" />
        <B c="formatBlock" v="blockquote" label="❝" title="Quote" />
        <i />
        <B c="justifyLeft" label="⇤" title="Align left" />
        <B c="justifyCenter" label="↔" title="Centre" />
        <i />
        <button type="button" title="Add link" onMouseDown={link}>🔗</button>
        <B c="unlink" label="⛓̸" title="Remove link" />
        <button type="button" title="Add picture" disabled={busy} onMouseDown={(e) => { e.preventDefault(); keepRange(); file.current.click(); }}>{busy ? 'Uploading…' : '🖼 Picture'}</button>
        <B c="insertHorizontalRule" label="―" title="Divider line" />
        <B c="removeFormat" label="Tx" title="Clear formatting" />
        <span className="grow" />
        <button type="button" className={html ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); if (!html) emit(); setHtml(!html); last.current = null; }}>{'</>'}</button>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickImage} />
      </div>
      {err && <p className="err small">{err}</p>}
      {html
        ? <textarea className="rte-html" value={value || ''} onChange={(e) => { last.current = null; onChange(e.target.value); }} spellCheck={false} />
        : <div ref={box} className="rte-area prose" contentEditable suppressContentEditableWarning onInput={emit} onBlur={() => { keepRange(); emit(); }} onKeyUp={keepRange} onMouseUp={keepRange} onPaste={paste} data-ph="Start writing your article here…" />}
    </div>
  );
}
