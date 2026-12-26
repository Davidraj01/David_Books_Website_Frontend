import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, enablePush, getToken, pushEnabled, pushSupported, setToken } from '../api.js';

export default function AdminLayout() {
  const nav = useNavigate();
  const [ok, setOk] = useState(false);
  const [badge, setBadge] = useState(0);
  const [push, setPush] = useState(null); // null = unknown, false = off, true = on
  const [pushErr, setPushErr] = useState('');
  useEffect(() => {
    if (!getToken()) return nav('/admin/login', { replace: true });
    api.get('/api/auth/me').then(() => { setOk(true); api.get('/api/admin/orders').then((r) => setBadge(r.counts.verify + r.counts.todo)).catch(() => {}); pushEnabled().then(setPush); }).catch(() => { setToken(null); nav('/admin/login', { replace: true }); });
  }, [nav]);
  if (!ok) return null;
  const turnOn = async () => { setPushErr(''); try { await enablePush('/api/admin/push/subscribe'); setPush(true); await api.post('/api/admin/push/test', {}); } catch (e) { setPushErr(e.message); } };
  return (
    <div className="admin">
      <aside>
        <div className="a-brand">Admin panel</div>
        <NavLink to="/admin/orders">Orders{badge > 0 && <b className="dot">{badge}</b>}</NavLink>
        <NavLink to="/admin/books">Books</NavLink>
        <NavLink to="/admin/posts">Blog posts</NavLink>
        <NavLink to="/admin/payments">Payments &amp; Store</NavLink>
        <NavLink to="/admin/pages">Pages (Terms…)</NavLink>
        <NavLink to="/admin/author">About Author</NavLink>
        <NavLink to="/admin/messages">Messages</NavLink>
        <NavLink to="/admin/seo">SEO &amp; Site</NavLink>
        <NavLink to="/admin/account">Password</NavLink>
        {pushSupported() && push === false && <button className="linkbtn" onClick={turnOn}>🔔 Turn on notifications</button>}
        {push && <span className="muted small" style={{ padding: '0 12px' }}>🔔 Notifications on</span>}
        {pushErr && <span className="err small" style={{ padding: '0 12px' }}>{pushErr}</span>}
        <a href="/" target="_blank" rel="noopener">View website ↗</a>
        <button className="linkbtn" onClick={() => { setToken(null); nav('/admin/login'); }}>Sign out</button>
      </aside>
      <section className="a-main"><Outlet /></section>
    </div>
  );
}
