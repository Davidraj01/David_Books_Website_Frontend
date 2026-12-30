import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { ImageField, SeoFields, TagInput, useSaved } from './fields.jsx';

const SOCIALS = [
  ['facebook', 'Facebook page', 'https://www.facebook.com/…'], ['instagram', 'Instagram', 'https://www.instagram.com/…'],
  ['youtube', 'YouTube channel', 'https://www.youtube.com/@…'], ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/…'],
  ['x', 'X / Twitter', 'https://x.com/…'], ['amazon', 'Amazon author page', 'https://www.amazon.in/…'],
];

export default function SeoSettings() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [msg, flash] = useSaved();
  const [tab, setTab] = useState('home');
  useEffect(() => { api.get('/api/admin/settings').then((x) => setS({ ...x, homeSeo: x.homeSeo || {}, blogSeo: x.blogSeo || {}, social: x.social || {}, faqs: x.faqs || [] })).catch((e) => setErr(e.message)); }, []);
  if (!s) return err ? <p className="err">{err}</p> : <p>Loading…</p>;
  const set = (k, v) => setS({ ...s, [k]: v });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.put('/api/admin/settings', s); flash('Saved ✔'); } catch (x) { setErr(x.message); }
  };
  const T = ({ k, label, ph, type = 'text', hint }) => <label>{label}<input type={type} value={s[k] || ''} placeholder={ph} onChange={(e) => set(k, e.target.value)} />{hint && <small className="hint">{hint}</small>}</label>;
  const origin = window.location.origin;
  return (
    <form onSubmit={save} className="form">
      <div className="a-head"><h1>SEO &amp; site settings</h1><div className="bar-inline">{msg && <span className="ok">{msg}</span>}<button className="btn">Save all</button></div></div>
      {err && <p className="err">{err}</p>}
      <div className="tabs" role="tablist">
        {[['home', 'Home page'], ['blog', 'Blog page'], ['defaults', 'Sitewide defaults'], ['social', 'Social & business'], ['faq', 'FAQ (for Google & AI)'], ['tech', 'Tools & verification']].map(([k, l]) => <button type="button" role="tab" key={k} className={tab === k ? 'on' : ''} aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'home' && (
        <>
          <fieldset className="card">
            <legend>Home page text</legend>
            <T k="siteName" label="Site name" />
            <T k="homeHeading" label="Main heading" />
            <label>Sub heading<textarea rows={2} value={s.homeSubheading} onChange={(e) => set('homeSubheading', e.target.value)} /></label>
            <T k="footerText" label="Footer text" />
            <T k="authorAmazonUrl" label="Amazon author page link (shown in footer)" type="url" ph="https://www.amazon.com/author/…" />
          </fieldset>
          <SeoFields title="Home page SEO" value={s.homeSeo} onChange={(v) => set('homeSeo', v)} fallbackTitle={`${s.siteName} – ${s.homeHeading}`} fallbackDesc={s.homeSubheading} fallbackImage={s.defaultOgImage} url={origin + '/'} />
        </>
      )}

      {tab === 'blog' && (
        <>
          <fieldset className="card">
            <legend>Blog page</legend>
            <T k="blogTitle" label="Blog heading" ph="Blog" />
            <label>Intro text under the heading<textarea rows={3} value={s.blogIntro || ''} onChange={(e) => set('blogIntro', e.target.value)} /></label>
            <p className="hint">Write posts in <b>Blog posts</b> in the left menu.</p>
          </fieldset>
          <SeoFields title="Blog page SEO" value={s.blogSeo} onChange={(v) => set('blogSeo', v)} fallbackTitle={`${s.blogTitle || 'Blog'} | ${s.siteName}`} fallbackDesc={s.blogIntro} fallbackImage={s.defaultOgImage} url={origin + '/blog'} />
        </>
      )}

      {tab === 'defaults' && (
        <fieldset className="card">
          <legend>Sitewide defaults</legend>
          <p className="hint">Used on every page that has no value of its own.</p>
          <ImageField label="Default share image" value={s.defaultOgImage} onChange={(v) => set('defaultOgImage', v)} hint="Used on any page that has no image of its own. 1200×630 recommended." />
          <T k="titleSuffix" label="Title ending" ph=" | Davidraj Publications" hint="Added to the end of titles you type by hand. Keep it short; titles over 60 characters get cut in Google." />
          <TagInput label="Default keywords" value={s.defaultKeywords || ''} onChange={(v) => set('defaultKeywords', v)} hint="Added to every page, e.g. Tamil books, Christian books, Dr. S. Davidraj." />
          <TagInput label="Default hashtags" hash value={s.defaultHashtags || ''} onChange={(v) => set('defaultHashtags', v)} hint="Added to every share preview and article." placeholder="#DavidrajPublications" />
          <T k="twitterHandle" label="X / Twitter handle" ph="@name" />
        </fieldset>
      )}

      {tab === 'social' && (
        <>
          <fieldset className="card">
            <legend>Social profiles</legend>
            <p className="hint">Google reads these to link your website with your profiles (the “sameAs” list), and they are used in the structured data.</p>
            {SOCIALS.map(([k, l, ph]) => <label key={k}>{l}<input type="url" value={s.social[k] || ''} placeholder={ph} onChange={(e) => set('social', { ...s.social, [k]: e.target.value })} /></label>)}
          </fieldset>
          <fieldset className="card">
            <legend>Business details (structured data)</legend>
            <ImageField label="Logo" value={s.orgLogo} onChange={(v) => set('orgLogo', v)} hint="Square, at least 112×112. Falls back to the default share image." />
            <T k="orgLocality" label="City" ph="Chennai" />
            <T k="orgCountry" label="Country code" ph="IN" />
            <p className="hint">The phone and email come from <b>Payments &amp; Store</b>.</p>
          </fieldset>
        </>
      )}

      {tab === 'faq' && (
        <fieldset className="card">
          <legend>Frequently asked questions</legend>
          <p className="hint">These appear on the <a href="/faq" target="_blank" rel="noopener">/faq</a> page and in the data that Google and AI assistants (ChatGPT, Perplexity, Gemini…) read. Short, factual answers work best. If you leave this empty, the site shows a default set built from your settings.</p>
          {(s.faqs || []).map((f, i) => (
            <div key={i} className="faq-edit">
              <label>Question<input value={f.q} onChange={(e) => set('faqs', s.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} /></label>
              <label>Answer<textarea rows={3} value={f.a} onChange={(e) => set('faqs', s.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} /></label>
              <button type="button" className="pill danger" onClick={() => set('faqs', s.faqs.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => set('faqs', [...(s.faqs || []), { q: '', a: '' }])}>+ Add a question</button>
        </fieldset>
      )}

      {tab === 'tech' && (
        <>
          <fieldset className="card">
            <legend>Verification &amp; analytics</legend>
            <T k="googleVerification" label="Google Search Console verification code" ph="content value only" />
            <T k="bingVerification" label="Bing Webmaster verification code" />
            <T k="gaId" label="Google Analytics measurement ID" ph="G-XXXXXXXXXX" />
          </fieldset>
          <fieldset className="card">
            <legend>robots.txt &amp; sitemap</legend>
            <label>Extra robots.txt lines (advanced)<textarea rows={3} value={s.robotsExtra} onChange={(e) => set('robotsExtra', e.target.value)} /></label>
            <p className="hint">The sitemap (books, blog posts, pages) and robots file are generated automatically:</p>
            <p><a className="pill" href="/sitemap.xml" target="_blank" rel="noopener">sitemap.xml ↗</a> <a className="pill" href="/robots.txt" target="_blank" rel="noopener">robots.txt ↗</a> <a className="pill" href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console ↗</a> <a className="pill" href="https://search.google.com/test/rich-results" target="_blank" rel="noopener">Rich results test ↗</a></p>
            <p className="hint">Submit <code>{origin}/sitemap.xml</code> in Search Console once. New posts are added to it automatically.</p>
          </fieldset>
        </>
      )}
      <div className="bar"><button className="btn">Save</button>{msg && <span className="ok">{msg}</span>}</div>
    </form>
  );
}
