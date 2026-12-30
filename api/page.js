// Vercel serverless function. Every public page goes through here so that search engines and AI
// assistants (which mostly do not run JavaScript) receive real titles, descriptions, structured
// data and readable text, exactly as the backend builds them. The React app then starts as usual.
const API = 'https://api.davidrajpublications.com';
const FILES = { sitemap: '/sitemap.xml', robots: '/robots.txt', llms: '/llms.txt', 'llms-full': '/llms-full.txt' };

const get = async (url) => {
  const r = await fetch(url, { headers: { 'user-agent': 'dip-vercel-render' } });
  return r;
};

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const url = new URL(req.url, `https://${host}`);
  try {
    const kind = url.searchParams.get('kind');
    if (kind && FILES[kind]) {
      const r = await get(API + FILES[kind]);
      const text = await r.text();
      // the sitemap and robots are built for whatever SITE_URL the backend knows; make sure they name this site
      res.setHeader('Content-Type', r.headers.get('content-type') || 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
      return res.status(r.status).send(text);
    }

    let path = url.searchParams.get('path') || '/';
    if (!path.startsWith('/')) path = `/${path}`;
    if (path.startsWith('/assets/') || /\.[a-z0-9]{2,5}$/i.test(path)) return res.status(404).send('Not found');

    // on Vercel the build renames index.html to shell.html so that "/" also goes through this function
    const shellP = get(`https://${host}/shell.html`).then((r) => (r.ok ? r : get(`https://${host}/index.html`))).then((r) => r.text());
    const dataP = get(`${API}/seo-render?path=${encodeURIComponent(path)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [shell, data] = await Promise.all([shellP, dataP]);

    if (data && data.redirect) {
      res.setHeader('Location', data.redirect);
      return res.status(301).end();
    }
    let html = shell;
    if (data && data.head) {
      html = html.replace('<!--SEO_HEAD-->', data.head).replace('<div id="root"></div>', `<div id="root">${data.body || ''}</div>`);
    } else {
      html = html.replace('<!--SEO_HEAD-->', '');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    return res.status(data && data.status ? data.status : 200).send(html);
  } catch (e) {
    return res.status(502).send('Temporarily unavailable. Please refresh in a moment.');
  }
}
