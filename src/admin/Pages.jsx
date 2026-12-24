import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

function Editor({ p, onDone, onCancel }) {
  const [x, setX] = useState({ title: '', slug: '', body: '', published: true, inFooter: true, ...p });
  const [err, setErr] = useState('');
  const set = (k, v) => setX({ ...x, [k]: v });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { if (p._id) await api.put(`/api/admin/pages/${p._id}`, x); else await api.post('/api/admin/pages', x); onDone(); } catch (z) { setErr(z.message); }
  };
  return (
    <form className="form card" onSubmit={save}>
      {err && <p className="err">{err}</p>}
      <label>Page title *<input required value={x.title} onChange={(e) => set('title', e.target.value)} /></label>
      {!p._id && <label>Web address (optional)<input value={x.slug} onChange={(e) => set('slug', e.target.value)} placeholder="made from the title" /></label>}
      <label>Text
        <textarea rows={18} value={x.body} onChange={(e) => set('body', e.target.value)} />
      </label>
      <p className="hint">Write <code>## Heading</code> for a heading, start a line with <code>- </code> for a bullet, <code>**bold**</code> for bold, and leave a blank line between paragraphs. <code>{'{{siteName}}'}</code>, <code>{'{{supportPhone}}'}</code> and <code>{'{{supportEmail}}'}</code> are filled in automatically from your store settings.</p>
      <div className="two">
        <label className="check"><input type="checkbox" checked={x.published} onChange={(e) => set('published', e.target.checked)} /> Published</label>
        <label className="check"><input type="checkbox" checked={x.inFooter} onChange={(e) => set('inFooter', e.target.checked)} /> Link in the footer</label>
      </div>
      <div className="bar"><button className="btn">Save page</button><button type="button" className="btn ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function Pages() {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/api/admin/pages').then(setList).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const remove = async (p) => { if (window.confirm(`Delete “${p.title}”?`)) { await api.del(`/api/admin/pages/${p._id}`); load(); } };
  if (err) return <p className="err">{err}</p>;
  if (!list) return <p>Loading…</p>;
  return (
    <>
      <div className="a-head"><h1>Pages</h1><button className="btn" onClick={() => setEdit({})}>+ New page</button></div>
      <p className="hint">Terms, privacy, refund and shipping pages are shown in the website footer. Payment companies such as Razorpay ask for them. Please read each page and change anything that does not match how you work.</p>
      {edit && !edit._id && <Editor p={edit} onDone={() => { setEdit(null); load(); }} onCancel={() => setEdit(null)} />}
      {list.map((p) => (edit?._id === p._id
        ? <Editor key={p._id} p={p} onDone={() => { setEdit(null); load(); }} onCancel={() => setEdit(null)} />
        : (
          <article key={p._id} className="msg">
            <header><strong>{p.title}</strong><span>/page/{p.slug}</span></header>
            <p className="muted">{p.published ? 'Published' : 'Hidden'}{p.inFooter ? ' · in footer' : ''}</p>
            <a className="pill" href={`/page/${p.slug}`} target="_blank" rel="noopener">View</a>{' '}
            <button className="pill" onClick={() => setEdit(p)}>Edit</button>{' '}
            <button className="pill danger" onClick={() => remove(p)}>Delete</button>
          </article>
        )))}
    </>
  );
}
