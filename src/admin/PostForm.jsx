import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { ImageField, SeoFields, TagInput, useSaved } from './fields.jsx';
import RichEditor from './RichEditor.jsx';

const EMPTY = { title: '', slug: '', excerpt: '', content: '', cover: '', coverAlt: '', category: '', author: '', tags: [], status: 'draft', publishedAt: '', seo: {} };
const local = (d) => { if (!d) return ''; const x = new Date(d); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export default function PostForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState(id ? null : EMPTY);
  const [err, setErr] = useState('');
  const [msg, flash] = useSaved();
  const [words, setWords] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [site, setSite] = useState(null);
  const loaded = useRef(false);
  useEffect(() => { api.get('/api/settings').then(setSite).catch(() => {}); }, []);
  useEffect(() => { if (id) api.get(`/api/admin/posts/${id}`).then((x) => { setP({ ...EMPTY, ...x, seo: x.seo || {}, publishedAt: local(x.publishedAt) }); loaded.current = true; }).catch((e) => setErr(e.message)); }, [id]);
  useEffect(() => { const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [dirty]);
  if (!p) return err ? <p className="err">{err}</p> : <p>Loading…</p>;
  const set = (k, v) => { setP((x) => ({ ...x, [k]: v })); setDirty(true); };

  const save = async (status) => {
    setErr('');
    if (!p.title.trim()) { setErr('Please give the post a title first.'); return; }
    setBusy(true);
    try {
      const body = { ...p, status: status || p.status, publishedAt: p.publishedAt ? new Date(p.publishedAt).toISOString() : undefined };
      const saved = id ? await api.put(`/api/admin/posts/${id}`, body) : await api.post('/api/admin/posts', body);
      setDirty(false);
      flash(status === 'published' ? 'Published ✔' : status === 'draft' ? 'Saved as draft ✔' : 'Saved ✔');
      if (!id) nav(`/admin/posts/${saved._id}`, { replace: true }); else setP((x) => ({ ...x, status: saved.status, slug: saved.slug, publishedAt: local(saved.publishedAt) }));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const published = p.status === 'published';
  const text = p.content.replace(/<[^>]+>/g, ' ');
  return (
    <div className="form post-form">
      <div className="a-head">
        <h1>{id ? 'Edit post' : 'New post'} <span className={`badge ${p.status}`}>{published ? 'Published' : 'Draft'}</span></h1>
        <div className="bar-inline">
          {msg && <span className="ok">{msg}</span>}
          {dirty && <span className="muted small">Unsaved changes</span>}
          {published && <a className="btn ghost" href={`/blog/${p.slug}`} target="_blank" rel="noopener">View ↗</a>}
          <button className="btn ghost" disabled={busy} onClick={() => save('draft')}>{published ? 'Unpublish (save as draft)' : 'Save draft'}</button>
          <button className="btn" disabled={busy} onClick={() => save('published')}>{published ? 'Update' : 'Publish'}</button>
        </div>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="post-grid">
        <div>
          <input className="post-title" placeholder="Post title" value={p.title} maxLength={200} onChange={(e) => set('title', e.target.value)} />
          {id && <p className="hint">Web address: <code>/blog/</code><input className="slug" value={p.slug} onChange={(e) => set('slug', e.target.value)} /> (old addresses keep working)</p>}
          <RichEditor value={p.content} onChange={(h) => set('content', h)} onWords={setWords} />
          <p className="muted small">{words} words · about {Math.max(1, Math.round(words / 200))} min read</p>
          <label>Short summary (shown on the blog list and in Google if no description is set) <small>{p.excerpt.length}/500</small>
            <textarea rows={3} maxLength={500} value={p.excerpt} onChange={(e) => set('excerpt', e.target.value)} /></label>
        </div>
        <aside>
          <fieldset className="card">
            <legend>Publish</legend>
            <p className="muted small">{published ? 'This post is live.' : 'Drafts are only visible here in the admin panel.'}</p>
            <label>Publish date <small>{published ? '' : 'set it to a future date to schedule'}</small>
              <input type="datetime-local" value={p.publishedAt} onChange={(e) => set('publishedAt', e.target.value)} /></label>
            <label>Author name<input value={p.author} onChange={(e) => set('author', e.target.value)} placeholder="Dr. S. Davidraj" /></label>
          </fieldset>
          <fieldset className="card">
            <legend>Organise</legend>
            <label>Category<input value={p.category} maxLength={60} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Book news" /></label>
            <TagInput label="Tags" value={p.tags} onChange={(v) => set('tags', v)} hint="Press Enter after each tag." />
          </fieldset>
          <fieldset className="card">
            <legend>Cover image</legend>
            <ImageField label="" value={p.cover} onChange={(v) => set('cover', v)} hint="Shown on the blog list and when the post is shared. 1200×630 works best." />
            <label>Picture description (alt text)<input value={p.coverAlt} onChange={(e) => set('coverAlt', e.target.value)} /></label>
          </fieldset>
        </aside>
      </div>
      <SeoFields title="SEO for this post" value={p.seo} onChange={(v) => set('seo', v)} fallbackTitle={p.title} fallbackDesc={p.excerpt || text.replace(/\s+/g, ' ').trim().slice(0, 160)} fallbackImage={p.cover || site?.defaultOgImage} url={`/blog/${p.slug || '…'}`} body={text} slug={p.slug || p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')} />
    </div>
  );
}
