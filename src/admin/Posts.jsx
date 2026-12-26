import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const when = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export default function Posts() {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/api/admin/posts').then(setList).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (err) return <p className="err">{err}</p>;
  if (!list) return <p>Loading…</p>;
  const toggle = async (p) => { await api.put(`/api/admin/posts/${p._id}`, { status: p.status === 'published' ? 'draft' : 'published' }); load(); };
  const remove = async (p) => { if (window.confirm(`Delete “${p.title}”? This cannot be undone.`)) { await api.del(`/api/admin/posts/${p._id}`); load(); } };
  const n = (s) => list.filter((p) => p.status === s).length;
  const shown = list.filter((p) => (filter === 'all' || p.status === filter) && (!q || p.title.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <div className="a-head"><h1>Blog posts</h1><Link className="btn" to="/admin/posts/new">+ Write a post</Link></div>
      <div className="tabs">
        {[['all', `All (${list.length})`], ['published', `Published (${n('published')})`], ['draft', `Drafts (${n('draft')})`]].map(([k, l]) => <button key={k} type="button" className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}
        <input className="search" placeholder="Search posts…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!shown.length && <p className="muted">{list.length ? 'No posts match.' : 'No posts yet. Click “Write a post” to start. You can save it as a draft and publish it later.'}</p>}
      {shown.map((p) => (
        <article key={p._id} className="msg post-row">
          <header>
            <strong>{p.title}</strong>
            <span className={`badge ${p.status}`}>{p.status === 'published' ? (new Date(p.publishedAt) > new Date() ? 'Scheduled' : 'Published') : 'Draft'}</span>
          </header>
          <p className="muted small">{p.category && `${p.category} · `}{p.status === 'published' ? `Published ${when(p.publishedAt)}` : `Edited ${when(p.updatedAt)}`} · {p.readMinutes} min read{p.tags?.length ? ` · ${p.tags.map((t) => `#${t}`).join(' ')}` : ''}</p>
          <Link className="pill" to={`/admin/posts/${p._id}`}>Edit</Link>{' '}
          {p.status === 'published' && <><a className="pill" href={`/blog/${p.slug}`} target="_blank" rel="noopener">View ↗</a>{' '}</>}
          <button className="pill" onClick={() => toggle(p)}>{p.status === 'published' ? 'Unpublish (make draft)' : 'Publish now'}</button>{' '}
          <button className="pill danger" onClick={() => remove(p)}>Delete</button>
        </article>
      ))}
    </>
  );
}
