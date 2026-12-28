import React, { useCallback, useEffect, useState } from 'react';
import { API_BASE, api } from '../api.js';
import { ImageField, useSaved } from './fields.jsx';

const KINDS = {
  razorpay: { label: 'Online payment (Razorpay)', help: 'Cards, UPI, netbanking and wallets. Payment is confirmed automatically.' },
  manual: { label: 'UPI / Bank transfer (manual)', help: 'The buyer pays you directly and sends the transaction number. You approve it in Orders.' },
  cod: { label: 'Cash on delivery', help: 'Paperback only. The courier collects the money.' },
};
const BLANK = { type: 'manual', name: '', enabled: true, forEbook: true, forPaperback: true, instructions: '', qrImage: '', upiId: '', upiName: '', keyId: '', keySecret: '', webhookSecret: '' };

function Editor({ m, onDone, onCancel }) {
  const [x, setX] = useState({ ...BLANK, ...m, keySecret: '', webhookSecret: '' });
  const [err, setErr] = useState('');
  const set = (k, v) => setX({ ...x, [k]: v });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try { if (m._id) await api.put(`/api/admin/payment-methods/${m._id}`, x); else await api.post('/api/admin/payment-methods', x); onDone(); } catch (z) { setErr(z.message); }
  };
  const hook = `${API_BASE || window.location.origin}/api/webhooks/razorpay`;
  return (
    <form className="form card" onSubmit={save}>
      {err && <p className="err">{err}</p>}
      {!m._id && (
        <label>Type
          <select value={x.type} onChange={(e) => setX({ ...x, type: e.target.value, forEbook: e.target.value !== 'cod', name: x.name || '' })}>
            {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
      )}
      <p className="hint">{KINDS[x.type].help}</p>
      <label>Name shown to buyers *<input required value={x.name} onChange={(e) => set('name', e.target.value)} placeholder={x.type === 'manual' ? 'UPI / GPay / PhonePe' : x.type === 'cod' ? 'Cash on delivery' : 'Cards, UPI & Netbanking'} /></label>
      {x.type === 'razorpay' && (
        <>
          <label>Razorpay Key ID<input value={x.keyId} onChange={(e) => set('keyId', e.target.value)} placeholder="rzp_live_…" autoComplete="off" /></label>
          <label>Razorpay Key Secret<input type="password" value={x.keySecret} onChange={(e) => set('keySecret', e.target.value)} placeholder={m.hasSecret ? 'Saved. Leave blank to keep it.' : ''} autoComplete="new-password" /></label>
          <label>Webhook secret (recommended)<input type="password" value={x.webhookSecret} onChange={(e) => set('webhookSecret', e.target.value)} placeholder={m.hasWebhookSecret ? 'Saved. Leave blank to keep it.' : ''} autoComplete="new-password" /></label>
          <p className="hint">Get the keys from the Razorpay dashboard → Settings → API Keys. For the webhook, add <code>{hook}</code> under Settings → Webhooks with the event <b>payment.captured</b>, and paste the secret you choose there. It confirms payments even if a buyer closes the page.</p>
        </>
      )}
      {x.type !== 'razorpay' && <label>{x.type === 'manual' ? 'Payment instructions (UPI ID, bank account, IFSC…)' : 'Note for the buyer'}<textarea rows={4} value={x.instructions} onChange={(e) => set('instructions', e.target.value)} /></label>}
      {x.type === 'manual' && (
        <div className="card">
          <b>Automatic UPI QR (recommended)</b>
          <p className="hint">Type your UPI ID once. Every order then shows a fresh QR with the exact amount and order number filled in, plus a “Pay with UPI app” button on phones. If your UPI ID changes, change it here and nothing else.</p>
          <label>UPI ID<input value={x.upiId || ''} onChange={(e) => set('upiId', e.target.value.trim())} placeholder="name@okicici" autoComplete="off" /></label>
          <label>Name shown in the payment app<input value={x.upiName || ''} onChange={(e) => set('upiName', e.target.value)} placeholder="Davidraj International Publications" /></label>
        </div>
      )}
      {x.type === 'manual' && <ImageField label="Fixed QR image (only used when no UPI ID is set above)" value={x.qrImage} onChange={(v) => set('qrImage', v)} hint="Upload a screenshot of your payment QR." />}
      <div className="two">
        {x.type !== 'cod' && <label className="check"><input type="checkbox" checked={x.forEbook} onChange={(e) => set('forEbook', e.target.checked)} /> Use for e-books</label>}
        <label className="check"><input type="checkbox" checked={x.forPaperback} onChange={(e) => set('forPaperback', e.target.checked)} /> Use for paperbacks</label>
      </div>
      <label className="check"><input type="checkbox" checked={x.enabled} onChange={(e) => set('enabled', e.target.checked)} /> Switched on</label>
      <div className="bar"><button className="btn">Save method</button><button type="button" className="btn ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function StoreSettings() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [msg, flash] = useSaved();
  useEffect(() => { api.get('/api/admin/settings').then(setS).catch((e) => setErr(e.message)); }, []);
  if (!s) return err ? <p className="err">{err}</p> : null;
  const set = (k, v) => setS({ ...s, [k]: v });
  const save = async (e) => { e.preventDefault(); setErr(''); try { await api.put('/api/admin/settings', s); flash('Saved.'); } catch (x) { setErr(x.message); } };
  return (
    <form onSubmit={save} className="form card">
      <h2>Store settings</h2>
      {err && <p className="err">{err}</p>}
      <label className="check"><input type="checkbox" checked={s.storeOpen} onChange={(e) => set('storeOpen', e.target.checked)} /> Store is open (untick to pause all orders)</label>
      <label className="check"><input type="checkbox" checked={!!s.paperbackOpen} onChange={(e) => set('paperbackOpen', e.target.checked)} /> Paperback orders are open (untick to show “Coming soon” and block paperback payments)</label>
      <div className="two">
        <label>Currency code<input value={s.currency} onChange={(e) => set('currency', e.target.value.toUpperCase())} /></label>
        <label>Currency symbol<input value={s.currencySymbol} onChange={(e) => set('currencySymbol', e.target.value)} /></label>
      </div>
      <div className="two">
        <label>Courier charge per paperback order<input type="number" min="0" value={s.shippingFee} onChange={(e) => set('shippingFee', e.target.value)} /></label>
        <label>Free courier above (0 = never)<input type="number" min="0" value={s.freeShippingAbove} onChange={(e) => set('freeShippingAbove', e.target.value)} /></label>
      </div>
      <div className="two">
        <label>Support phone / WhatsApp (shown to buyers)<input value={s.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} /></label>
        <label>Support email<input type="email" value={s.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} /></label>
        <label>Email me about new orders and payments waiting for approval<input type="email" value={s.adminEmail || ''} onChange={(e) => set('adminEmail', e.target.value)} placeholder="empty = the support email above" /></label>
      </div>
      <label>Devices allowed per e-book purchase<input type="number" min="1" max="10" value={s.maxReaderDevices} onChange={(e) => set('maxReaderDevices', e.target.value)} style={{ maxWidth: 120 }} /></label>
      <p className="hint">Stops a bought e-book from being passed around. Each buyer's phone and laptop count as devices.</p>
      <div className="bar"><button className="btn">Save</button>{msg && <span className="ok">{msg}</span>}</div>
    </form>
  );
}

function EmailSetup() {
  const [s, setS] = useState(null);
  const [to, setTo] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.get('/api/admin/settings').then((x) => setS({ smtpHost: x.smtpHost || '', smtpPort: x.smtpPort || 587, smtpSecure: !!x.smtpSecure, smtpUser: x.smtpUser || '', smtpFrom: x.smtpFrom || '', smtpPass: '', has: x.hasSmtpPass })).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  if (!s) return null;
  const set = (k, v) => setS({ ...s, [k]: v });
  const run = async (fn) => { setBusy(true); setErr(''); setMsg(''); try { await fn(); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  const save = (e) => { e.preventDefault(); run(async () => { await api.put('/api/admin/settings', { smtpHost: s.smtpHost, smtpPort: s.smtpPort, smtpSecure: s.smtpSecure, smtpUser: s.smtpUser, smtpFrom: s.smtpFrom, smtpPass: s.smtpPass }); setMsg('Saved'); load(); }); };
  const test = () => run(async () => { const r = await api.post('/api/admin/mail/test', { to }); if (r.ok) setMsg(r.message); else setErr(r.message); });
  return (
    <form onSubmit={save} className="form card">
      <h2>Email (login codes and order emails)</h2>
      <p className="hint">Buyers log in with a code sent by email, and get an email for each order and payment. For Gmail: turn on 2-step verification, create an <b>App password</b> in your Google account, then use host smtp.gmail.com, port 587, your Gmail address as the user, and the 16-letter app password.</p>
      <p>{s.smtpHost && s.smtpUser && s.has ? <span className="ok">● Set up</span> : <span className="warn">● Not set up. Buyers cannot log in until this is filled in.</span>}</p>
      {err && <p className="err">{err}</p>}{msg && <p className="ok">{msg}</p>}
      <div className="two">
        <label>SMTP host<input value={s.smtpHost} onChange={(e) => set('smtpHost', e.target.value)} placeholder="smtp.gmail.com" autoComplete="off" /></label>
        <label>Port<input type="number" value={s.smtpPort} onChange={(e) => set('smtpPort', e.target.value)} /></label>
      </div>
      <div className="two">
        <label>User name (your email)<input value={s.smtpUser} onChange={(e) => set('smtpUser', e.target.value)} autoComplete="off" /></label>
        <label>Password / app password<input type="password" value={s.smtpPass} onChange={(e) => set('smtpPass', e.target.value)} placeholder={s.has ? 'Saved. Leave blank to keep it.' : ''} autoComplete="new-password" /></label>
      </div>
      <label>Send from (optional)<input value={s.smtpFrom} onChange={(e) => set('smtpFrom', e.target.value)} placeholder='"Davidraj Publications" <you@gmail.com>' /></label>
      <label className="check"><input type="checkbox" checked={s.smtpSecure} onChange={(e) => set('smtpSecure', e.target.checked)} /> Use SSL (tick for port 465, leave off for 587)</label>
      <div className="bar"><button className="btn" disabled={busy}>{busy ? 'Working…' : 'Save'}</button>
        <input style={{ maxWidth: 260, margin: 0 }} type="email" placeholder="Send a test email to…" value={to} onChange={(e) => setTo(e.target.value)} />
        <button type="button" className="btn ghost" disabled={busy || !to} onClick={test}>Send test</button></div>
    </form>
  );
}

function ImageStorage() {
  const [st, setSt] = useState(null);
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { api.get('/api/admin/storage').then(setSt).catch(() => {}); api.get('/api/admin/settings').then((x) => setS({ cloudName: x.cloudName || '', cloudApiKey: x.cloudApiKey || '', cloudApiSecret: '', hasSecret: x.hasCloudSecret })).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);
  if (!s) return null;
  const set = (k, v) => setS({ ...s, [k]: v });
  const run = async (fn) => { setBusy(true); setErr(''); setMsg(''); try { await fn(); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  const save = (e) => { e.preventDefault(); run(async () => { await api.put('/api/admin/settings', { cloudName: s.cloudName, cloudApiKey: s.cloudApiKey, cloudApiSecret: s.cloudApiSecret }); const r = await api.post('/api/admin/storage/test', {}); setMsg(r.ok ? r.message : ''); if (!r.ok) setErr(r.message); load(); }); };
  const migrate = () => run(async () => { const r = await api.post('/api/admin/storage/migrate', {}); setMsg(`Moved ${r.moved} image(s) to Cloudinary${r.missing ? `. ${r.missing} file(s) were already gone from the server and need to be uploaded again` : ''}${r.failed ? `. ${r.failed} failed` : ''}.`); });
  return (
    <form onSubmit={save} className="form card">
      <h2>Image storage (Cloudinary)</h2>
      <p className="hint">Photos, covers and QR codes you upload are kept on Cloudinary so they never disappear when the server restarts. Create a free account at cloudinary.com, then copy the three values from its dashboard.</p>
      <p>{st?.configured ? <span className="ok">● Active ({st.cloud}{st.source === 'env' ? ', set on the server' : ''})</span> : <span className="warn">● Not set up. Images are saved on the server and may be lost on restart.</span>}</p>
      {err && <p className="err">{err}</p>}{msg && <p className="ok">{msg}</p>}
      <div className="two">
        <label>Cloud name<input value={s.cloudName} onChange={(e) => set('cloudName', e.target.value)} autoComplete="off" /></label>
        <label>API key<input value={s.cloudApiKey} onChange={(e) => set('cloudApiKey', e.target.value)} autoComplete="off" /></label>
      </div>
      <label>API secret<input type="password" value={s.cloudApiSecret} onChange={(e) => set('cloudApiSecret', e.target.value)} placeholder={s.hasSecret ? 'Saved. Leave blank to keep it.' : ''} autoComplete="new-password" /></label>
      <div className="bar"><button className="btn" disabled={busy}>{busy ? 'Working…' : 'Save & test connection'}</button>
        {st?.configured && <button type="button" className="btn ghost" disabled={busy} onClick={migrate}>Move existing images to Cloudinary</button>}</div>
    </form>
  );
}

export default function Payments() {
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/api/admin/payment-methods').then(setList).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const toggle = async (m) => { await api.put(`/api/admin/payment-methods/${m._id}`, { enabled: !m.enabled }); load(); };
  const remove = async (m) => { if (window.confirm(`Delete “${m.name}”?`)) { await api.del(`/api/admin/payment-methods/${m._id}`); load(); } };
  if (err) return <p className="err">{err}</p>;
  if (!list) return <p>Loading…</p>;
  return (
    <>
      <div className="a-head"><h1>Payments &amp; Store</h1><button className="btn" onClick={() => setEdit({})}>+ Add payment method</button></div>
      <p className="hint">Buyers see only the methods that are switched on. Add as many as you like. Nothing here needs any code.</p>
      {edit && !edit._id && <Editor m={edit} onDone={() => { setEdit(null); load(); }} onCancel={() => setEdit(null)} />}
      {list.length === 0 && !edit && <p className="muted">No payment methods yet. Add one so buyers can pay.</p>}
      {list.map((m) => (edit?._id === m._id
        ? <Editor key={m._id} m={m} onDone={() => { setEdit(null); load(); }} onCancel={() => setEdit(null)} />
        : (
          <article key={m._id} className="msg">
            <header><strong>{m.name}</strong><span>{KINDS[m.type].label}</span></header>
            <p className="muted">{[m.forEbook && 'E-books', m.forPaperback && 'Paperbacks'].filter(Boolean).join(' · ')}{m.type === 'razorpay' && (m.keyId && m.hasSecret ? ' · keys saved' : ' · keys missing')}</p>
            <button className={`pill ${m.enabled ? 'on' : ''}`} onClick={() => toggle(m)}>{m.enabled ? 'On' : 'Off'}</button>{' '}
            <button className="pill" onClick={() => setEdit(m)}>Edit</button>{' '}
            <button className="pill danger" onClick={() => remove(m)}>Delete</button>
          </article>
        )))}
      <StoreSettings />
      <EmailSetup />
      <ImageStorage />
    </>
  );
}
