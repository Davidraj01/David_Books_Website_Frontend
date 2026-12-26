import React, { useState } from 'react';
import { api, asset } from '../api.js';

export function ImageField({ label, value, onChange, hint }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setBusy(true); setErr('');
    try { const r = await api.upload(file); onChange(r.url); } catch (x) { setErr(x.message); } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div className="field">
      <span className="lbl">{label}</span>
      <div className="imgfield">
        {value ? <img src={asset(value)} alt="" /> : <div className="ph">No image</div>}
        <div>
          <label className="btn ghost">{busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} /></label>
          {value && <button type="button" className="linkbtn" onClick={() => onChange('')}>Remove</button>}
          {hint && <p className="hint">{hint}</p>}
          {err && <p className="err">{err}</p>}
        </div>
      </div>
    </div>
  );
}

const Counter = ({ n, max, good }) => <small className={n > max ? 'bad' : n >= good ? 'good' : ''}>{n}/{max}</small>;

// Title / description / keywords / share-image fields plus a live Google-style preview.
// Turns "#books, tamil  #life" into clean chips; the stored value stays a plain string.
export const parseTags = (v) => [...new Set(String(v || '').split(/[\s,]+/).map((x) => x.replace(/^#+/, '').trim()).filter(Boolean))];

export function TagInput({ label, value, onChange, hash = false, hint, placeholder }) {
  const [text, setText] = useState('');
  const tags = Array.isArray(value) ? value : parseTags(value);
  const emit = (list) => onChange(Array.isArray(value) ? list : list.map((t) => (hash ? `#${t}` : t)).join(hash ? ' ' : ', '));
  const add = (raw) => { const add = parseTags(raw); if (add.length) emit([...new Set([...tags, ...add])]); setText(''); };
  return (
    <div className="field">
      <span className="lbl">{label}</span>
      <div className="chips">
        {tags.map((t) => <span key={t} className="chip">{hash ? '#' : ''}{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => emit(tags.filter((x) => x !== t))}>×</button></span>)}
        <input value={text} placeholder={tags.length ? '' : placeholder || 'Type and press Enter'} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text); } else if (e.key === 'Backspace' && !text && tags.length) emit(tags.slice(0, -1)); }}
          onBlur={() => text && add(text)} />
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

// A to-do list that tells the author what is still missing for good search results.
export function seoChecks({ value = {}, title, desc, hasImage, body, slug }) {
  const kw = (value.focusKeyword || '').toLowerCase().trim();
  const has = (txt) => kw && String(txt || '').toLowerCase().includes(kw);
  const list = [
    { ok: title.length >= 30 && title.length <= 60, text: `Title is 30–60 characters (now ${title.length})` },
    { ok: desc.length >= 110 && desc.length <= 160, text: `Description is 110–160 characters (now ${desc.length})` },
    { ok: !!kw, text: 'A focus keyword is set' },
  ];
  if (kw) {
    list.push({ ok: has(title), text: 'Focus keyword is in the title' });
    list.push({ ok: has(desc), text: 'Focus keyword is in the description' });
    if (slug !== undefined) list.push({ ok: has(String(slug).replace(/-/g, ' ')), text: 'Focus keyword is in the web address' });
    if (body !== undefined) list.push({ ok: has(body), text: 'Focus keyword is used in the text' });
  }
  list.push({ ok: parseTags(value.keywords).length >= 3, text: 'At least 3 keywords' });
  list.push({ ok: parseTags(value.hashtags).length >= 2, text: 'At least 2 hashtags' });
  list.push({ ok: hasImage, text: 'A share image is available' });
  list.push({ ok: !value.noindex, text: 'Page is allowed in search engines' });
  return list;
}

export function SeoFields({ value = {}, onChange, fallbackTitle, fallbackDesc, fallbackImage, url, body, slug, title: legend = 'SEO' }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  const t = value.metaTitle || fallbackTitle || '';
  const d = value.metaDescription || fallbackDesc || '';
  const [tab, setTab] = useState('search');
  const checks = seoChecks({ value, title: t, desc: d, hasImage: !!(value.ogImage || fallbackImage), body, slug });
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const ogT = value.ogTitle || t;
  const ogD = value.ogDescription || d;
  const img = value.ogImage || fallbackImage;
  const shownUrl = (value.canonicalUrl || url || '').replace(/^https?:\/\//, '');
  return (
    <fieldset className="card seo">
      <legend>{legend}</legend>
      <div className="seo-score"><span className={`ring ${score >= 80 ? 'g' : score >= 50 ? 'o' : 'r'}`}>{score}</span><span><b>SEO score</b><small>{score >= 80 ? 'Looks good' : 'Fix the items below to rank better'}</small></span></div>
      <div className="tabs" role="tablist">
        {[['search', 'Search result'], ['social', 'Social share'], ['advanced', 'Advanced'], ['check', `Checklist (${checks.filter((c) => !c.ok).length})`]].map(([k, l]) => <button type="button" key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'search' && (
        <>
          <div className="serp">
            <span className="serp-url">{shownUrl}</span>
            <span className="serp-title">{t.slice(0, 60) || 'Page title'}</span>
            <span className="serp-desc">{d.slice(0, 160) || 'Description shown in search results.'}</span>
          </div>
          <label>Meta title <Counter n={(value.metaTitle || '').length} max={60} good={30} />
            <input value={value.metaTitle || ''} maxLength={120} onChange={(e) => set('metaTitle', e.target.value)} placeholder={fallbackTitle} /></label>
          <label>Meta description <Counter n={(value.metaDescription || '').length} max={160} good={110} />
            <textarea rows={3} maxLength={320} value={value.metaDescription || ''} onChange={(e) => set('metaDescription', e.target.value)} placeholder={fallbackDesc} /></label>
          <label>Focus keyword <small>the one phrase this page should rank for</small>
            <input value={value.focusKeyword || ''} maxLength={80} onChange={(e) => set('focusKeyword', e.target.value)} placeholder="e.g. Tamil motivational books" /></label>
          <TagInput label="Keywords" value={value.keywords} onChange={(v) => set('keywords', v)} hint="Press Enter after each keyword." />
          <TagInput label="Hashtags" hash value={value.hashtags} onChange={(v) => set('hashtags', v)} placeholder="#motivation #tamilbooks" hint="Used for social sharing and as article tags." />
        </>
      )}
      {tab === 'social' && (
        <>
          <div className="share-card">
            {img ? <img src={asset(img)} alt="" /> : <div className="ph">No image</div>}
            <div><small>{shownUrl.split('/')[0]}</small><b>{ogT.slice(0, 70) || 'Title'}</b><span>{ogD.slice(0, 120)}</span>
              {parseTags(value.hashtags).length > 0 && <em>{parseTags(value.hashtags).map((h) => `#${h}`).join(' ')}</em>}</div>
          </div>
          <label>Share title <small>Facebook / WhatsApp / LinkedIn. Empty = meta title</small>
            <input value={value.ogTitle || ''} maxLength={120} onChange={(e) => set('ogTitle', e.target.value)} placeholder={t} /></label>
          <label>Share description <small>Empty = meta description</small>
            <textarea rows={2} maxLength={320} value={value.ogDescription || ''} onChange={(e) => set('ogDescription', e.target.value)} placeholder={d} /></label>
          <ImageField label="Share image (WhatsApp / Facebook / X preview)" value={value.ogImage} onChange={(v) => set('ogImage', v)} hint="Best size 1200×630. Leave empty to use the cover or the site default." />
          <label>X / Twitter card
            <select value={value.twitterCard || ''} onChange={(e) => set('twitterCard', e.target.value)}>
              <option value="">Automatic</option><option value="summary_large_image">Large image</option><option value="summary">Small summary</option>
            </select></label>
        </>
      )}
      {tab === 'advanced' && (
        <>
          <label>Canonical address <small>only if this content also lives at another address</small>
            <input type="url" value={value.canonicalUrl || ''} onChange={(e) => set('canonicalUrl', e.target.value)} placeholder="https://…" /></label>
          <label className="check"><input type="checkbox" checked={!!value.noindex} onChange={(e) => set('noindex', e.target.checked)} /> Hide this page from search engines (noindex)</label>
          <label className="check"><input type="checkbox" checked={!!value.nofollow} onChange={(e) => set('nofollow', e.target.checked)} /> Tell search engines not to follow links on this page (nofollow)</label>
        </>
      )}
      {tab === 'check' && (
        <ul className="checks">{checks.map((c) => <li key={c.text} className={c.ok ? 'ok' : 'no'}>{c.ok ? '✔' : '✗'} {c.text}</li>)}</ul>
      )}
    </fieldset>
  );
}

export function useSaved() {
  const [msg, setMsg] = useState('');
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };
  return [msg, flash];
}
