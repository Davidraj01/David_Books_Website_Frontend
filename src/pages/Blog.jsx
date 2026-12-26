import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, asset, useTitle } from '../api.js';

export const postDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export function PostCard({ p }) {
  return (
    <article className="post-card">
      <Link to={`/blog/${p.slug}`} className="pc-img" aria-label={p.title}>{p.cover ? <img src={asset(p.cover)} alt={p.coverAlt || ''} loading="lazy" /> : <span>✎</span>}</Link>
      <div>
        {p.category && <span className="pc-cat">{p.category}</span>}
        <h2><Link to={`/blog/${p.slug}`}>{p.title}</Link></h2>
        {p.excerpt && <p>{p.excerpt}</p>}
        <p className="muted small">{postDate(p.publishedAt)} · {p.readMinutes} min read</p>
        {p.tags?.length > 0 && <p className="pc-tags">{p.tags.slice(0, 4).map((t) => <Link key={t} to={`/blog?tag=${encodeURIComponent(t)}`}>#{t}</Link>)}</p>}
      </div>
    </article>
  );
}

export default function Blog() {
  const [sp, setSp] = useSearchParams();
  const tag = sp.get('tag') || '';
  const category = sp.get('category') || '';
  const [data, setData] = useState(null);
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/api/settings').then(setS).catch(() => {}); }, []);
  useEffect(() => { setData(null); api.get(`/api/posts?${new URLSearchParams({ ...(tag && { tag }), ...(category && { category }) })}`).then(setData).catch(() => setData({ posts: [], tags: [], categories: [] })); }, [tag, category]);
  useTitle(`${s?.blogTitle || 'Blog'} | ${s?.siteName || ''}`);
  return (
    <div className="wrap blog">
      <h1>{s?.blogTitle || 'Blog'}</h1>
      {s?.blogIntro && <p className="lead">{s.blogIntro}</p>}
      {data && (data.categories.length > 0 || data.tags.length > 0) && (
        <div className="filters">
          <button className={!tag && !category ? 'on' : ''} onClick={() => setSp({})}>All</button>
          {data.categories.map((c) => <button key={c} className={category === c ? 'on' : ''} onClick={() => setSp({ category: c })}>{c}</button>)}
          {data.tags.map((t) => <button key={t} className={tag === t ? 'on' : ''} onClick={() => setSp({ tag: t })}>#{t}</button>)}
        </div>
      )}
      {!data && <p className="muted">Loading…</p>}
      {data && !data.posts.length && <p className="muted">{tag || category ? 'No posts here yet.' : 'New articles are coming soon.'}</p>}
      <div className="post-list">{data?.posts.map((p) => <PostCard key={p._id} p={p} />)}</div>
    </div>
  );
}
