// Backend base URL. Empty in dev (Vite proxies /api and /uploads to localhost:5070).
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const asset = (u) => (u && u.startsWith('/') ? API_BASE + u : u);

const TOKEN_KEY = 'author_admin_token';
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } };

// buyer sign-in (email + code); kept apart from the admin token
const CUST_KEY = 'dip_customer';
export const getCustomer = () => { try { return JSON.parse(localStorage.getItem(CUST_KEY) || 'null'); } catch { return null; } };
export const setCustomer = (c) => { try { c ? localStorage.setItem(CUST_KEY, JSON.stringify(c)) : localStorage.removeItem(CUST_KEY); window.dispatchEvent(new Event('dip-auth')); } catch { /* private mode */ } };

async function request(method, url, body, isForm) {
  const headers = {};
  const t = url.startsWith('/api/account/orders') ? getCustomer()?.token : getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(API_BASE + url, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/account/orders')) setCustomer(null);
    if (res.status === 401 && url.startsWith('/api/admin')) { setToken(null); window.location.href = '/admin/login'; }
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b),
  put: (u, b) => request('PUT', u, b),
  del: (u) => request('DELETE', u),
  postForm: (u, form) => request('POST', u, form, true),
  upload: (file) => { const f = new FormData(); f.append('image', file); return request('POST', '/api/admin/upload', f, true); },
};

export const useTitle = (title) => {
  // client-side navigation: keep the tab title right (the server already sends full SEO tags on first load)
  if (typeof document !== 'undefined' && title) document.title = title;
};

// fire-and-forget count of taps on "Buy on Amazon"
export const trackBuy = (id) => {
  try { navigator.sendBeacon(`/api/books/${id}/click`); } catch { /* ignore */ }
};
export const slugLink = (b) => `/books/${b.slug}`;

// ---------- store helpers ----------
export const money = (cfg, n) => `${cfg?.symbol || '₹'}${Number(n || 0).toLocaleString('en-IN')}`;
export const deviceId = () => {
  try {
    let d = localStorage.getItem('dip_device');
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : `${Math.random().toString(36).slice(2)}${Date.now()}`); localStorage.setItem('dip_device', d); }
    return d;
  } catch { return `session-${Math.random().toString(36).slice(2)}`; }
};
// orders placed on this device, so "My orders" works without logging in
export const myOrders = () => { try { return JSON.parse(localStorage.getItem('dip_orders') || '[]'); } catch { return []; } };
export const rememberOrder = (o) => {
  try { const l = myOrders().filter((x) => x._id !== o._id); l.unshift({ _id: o._id, key: o.key, number: o.number, bookTitle: o.bookTitle, type: o.type, at: Date.now() }); localStorage.setItem('dip_orders', JSON.stringify(l.slice(0, 30))); } catch { /* private mode */ }
};

// ---------- push notifications ----------
export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64ToU8 = (b) => { const p = '='.repeat((4 - (b.length % 4)) % 4); const r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
export async function enablePush(postUrl, extra = {}) {
  if (!pushSupported()) throw new Error('This browser does not support notifications. On iPhone, add this website to your Home Screen first.');
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings for this site.');
  const { key } = await api.get('/api/push/key');
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) }));
  await api.post(postUrl, { ...extra, subscription: sub.toJSON() });
}
export async function pushEnabled() {
  try { if (!pushSupported() || Notification.permission !== 'granted') return false; const reg = await navigator.serviceWorker.getRegistration('/sw.js'); return !!(reg && (await reg.pushManager.getSubscription())); } catch { return false; }
}
