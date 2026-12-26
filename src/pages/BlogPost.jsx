import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, asset, useTitle } from '../api.js';
import NotFound from './NotFound.jsx';
import { PostCard, postDate } from './Blog.jsx';

export default function BlogPost() {
  const { slug } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState(undefined);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setP(undefined);
    api.get(`/api/posts/${slug}`).then((x) => (x.redirectTo ? nav(`/blog/${x.redirectTo}`, { replace: true }) : setP(x))).catch(() => setP(null));
    window.scrollTo(0, 0);
  }, [slug, nav]);
  useTitle(p ? p.seo?.metaTitle || p.title : undefined);
  if (p === null) return <NotFound />;
  if (!p) return <div className="wrap"><p className="muted">Loading…</p></div>;
  const url = window.location.href;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('Copy this link', url); } };
  const tags = [...new Set([...p.tags, ...String(p.seo?.hashtags || '').split(/[\s,]+/).map((x) => x.replace(/^#/, '')).filter(Boolean)])];
  return (
    <article className="wrap post">
      <Link to="/blog" className="back">← All posts</Link>
      {p.category && <Link className="pc-cat" to={`/blog?category=${encodeURIComponent(p.category)}`}>{p.category}</Link>}
      <h1>{p.title}</h1>
      <p className="muted small">{p.author && `${p.author} · `}<time dateTime={p.publishedAt}>{postDate(p.publishedAt)}</time> · {p.readMinutes} min read</p>
      {p.cover && <img className="post-cover" src={asset(p.cover)} alt={p.coverAlt || p.title} />}
      <div className="prose post-body" dangerouslySetInnerHTML={{ __html: p.content }} />
      {tags.length > 0 && <p className="pc-tags">{tags.map((t) => <Link key={t} to={`/blog?tag=${encodeURIComponent(t)}`}>#{t}</Link>)}</p>}
      <div className="share">
        <span className="muted">Share:</span>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${p.title}\n${url}`)}`} target="_blank" rel="noopener">WhatsApp</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener">Facebook</a>
        <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(p.title)}`} target="_blank" rel="noopener">X</a>
        <button onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
      </div>
      {p.more?.length > 0 && <section className="more-posts"><h2>More to read</h2><div className="post-list">{p.more.map((m) => <PostCard key={m._id} p={m} />)}</div></section>}
    </article>
  );
}
