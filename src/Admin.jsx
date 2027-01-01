import React, { useEffect, useMemo, useState } from 'react';
import products from './products.json';
import { BRAND } from './config.js';

// ============================================================
//  Khetibala Manager — professional management tool
//  Data backend (Supabase) par save hota hai — har phone par
//  wahi data dikhega. Backend na mile to phone mein save hota hai.
//  PIN: neeche badal sakte ho (default 1234).
// ============================================================

const ADMIN_PIN = '1234'; // TODO: Atul apna PIN rakhega
const SUPABASE_URL = 'https://yqxieivyamajhwohrfvl.supabase.co';
const SUPABASE_KEY = 'sb_publishable__KZfMSJBpHyLhXdOlqxtWg_udxVMAPo';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };

async function sb(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(await res.text());
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

// ---------- Graph components (bina library ke, halke) ----------
function BarChart({ data, color = '#16a34a', format = inr }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="chart">
      {data.map((d, i) => (
        <div className="chart-col" key={i}>
          <div className="chart-val">{d.value ? format(d.value) : ''}</div>
          <div className="chart-bar-wrap">
            <div className="chart-bar" style={{ height: `${Math.max((d.value / max) * 100, d.value ? 4 : 0)}%`, background: color }} />
          </div>
          <div className="chart-label">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

function Donut({ parts }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  let acc = 0;
  const stops = parts.map((p) => {
    const from = (acc / total) * 360; acc += p.value;
    const to = (acc / total) * 360;
    return `${p.color} ${from}deg ${to}deg`;
  }).join(', ');
  return (
    <div className="donut-wrap">
      <div className="donut" style={{ background: `conic-gradient(${stops})` }}>
        <div className="donut-hole">{inr(total)}</div>
      </div>
      <div className="donut-legend">
        {parts.map((p, i) => (
          <div key={i}><span className="dot" style={{ background: p.color }} />{p.label}: <b>{inr(p.value)}</b></div>
        ))}
      </div>
    </div>
  );
}

export default function Admin() {
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(sessionStorage.getItem('kb-admin') === '1');
  const [tab, setTab] = useState('dashboard');
  const [orders, setOrders] = useState(() => load('kb-orders', []));
  const [customers, setCustomers] = useState(() => load('kb-customers', []));
  const [stock, setStock] = useState(() => load('kb-stock', {}));
  const [backend, setBackend] = useState('checking'); // checking | on | off
  const [form, setForm] = useState({ name: '', mobile: '', village: '', product: '', amount: '', delivery: '49', payment: 'Cash' });
  const [msg, setMsg] = useState('');

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2600); };

  // Backend se data lao
  useEffect(() => {
    if (!unlocked) return;
    (async () => {
      try {
        const [o, c, s] = await Promise.all([
          sb('kb_orders?select=*&order=id.desc&limit=500'),
          sb('kb_customers?select=*&order=id.desc&limit=500'),
          sb('kb_stock?select=*'),
        ]);
        setOrders(o.map((x) => ({ id: x.id, date: x.order_date, name: x.customer_name, mobile: x.mobile, village: x.village, product: x.product, amount: Number(x.amount), delivery: Number(x.delivery_fee), payment: x.payment, status: x.status, repeat: x.is_repeat })));
        setCustomers(c.map((x) => ({ name: x.name, mobile: x.mobile, village: x.village, orders: x.orders_count, last: x.last_order })));
        const st = {}; s.forEach((x) => { st[x.product_name] = x.in_stock ? 'in' : 'out'; });
        setStock(st);
        setBackend('on');
      } catch {
        setBackend('off');
      }
    })();
  }, [unlocked]);

  const todays = useMemo(() => orders.filter((o) => o.date === today()), [orders]);
  const stats = useMemo(() => {
    const sum = (list) => list.reduce((s, o) => s + Number(o.amount || 0) + Number(o.delivery || 0), 0);
    return {
      count: todays.length,
      total: sum(todays),
      cash: sum(todays.filter((o) => o.payment === 'Cash')),
      upi: sum(todays.filter((o) => o.payment === 'UPI')),
      udhaar: sum(todays.filter((o) => o.payment === 'Udhaar')),
      repeat: todays.filter((o) => o.repeat).length,
      pending: orders.filter((o) => o.status === 'pending').length,
    };
  }, [todays, orders]);

  const last7 = useMemo(() => {
    const names = ['Ravi', 'Som', 'Mangal', 'Budh', 'Guru', 'Shukra', 'Shani'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = daysAgo(6 - i);
      const list = orders.filter((o) => o.date === d);
      return {
        label: names[new Date(d + 'T00:00:00').getDay()],
        value: list.reduce((s, o) => s + Number(o.amount || 0) + Number(o.delivery || 0), 0),
        count: list.length,
      };
    });
  }, [orders]);

  const topVillages = useMemo(() => {
    const map = {};
    orders.forEach((o) => { const v = (o.village || 'Bina gaon').trim(); map[v] = (map[v] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([label, value]) => ({ label, value }));
  }, [orders]);

  async function addOrder() {
    if (!form.name.trim() || !form.amount) { flash('Naam aur rakam bharo'); return; }
    const isRepeat = customers.some((c) => c.mobile && form.mobile && c.mobile === form.mobile);
    const order = { date: today(), name: form.name, mobile: form.mobile, village: form.village, product: form.product, amount: Number(form.amount), delivery: Number(form.delivery || 0), payment: form.payment, status: 'pending', repeat: isRepeat };
    try {
      const [row] = await sb('kb_orders', { method: 'POST', body: JSON.stringify({ customer_name: order.name, mobile: order.mobile || null, village: order.village || null, product: order.product || null, amount: order.amount, delivery_fee: order.delivery, payment: order.payment, status: 'pending', is_repeat: isRepeat }) });
      order.id = row.id;
      if (form.mobile) {
        if (isRepeat) {
          const cust = customers.find((c) => c.mobile === form.mobile);
          await sb(`kb_customers?mobile=eq.${encodeURIComponent(form.mobile)}`, { method: 'PATCH', body: JSON.stringify({ orders_count: (cust.orders || 1) + 1, last_order: today() }) }).catch(() => {});
        } else {
          await sb('kb_customers', { method: 'POST', body: JSON.stringify({ name: form.name, mobile: form.mobile, village: form.village || null, orders_count: 1, last_order: today() }) }).catch(() => {});
        }
      }
      setBackend('on');
    } catch {
      order.id = Date.now();
      setBackend('off');
    }
    const nextOrders = [order, ...orders];
    setOrders(nextOrders); save('kb-orders', nextOrders);
    if (form.mobile && !isRepeat) {
      const nextCust = [{ name: form.name, mobile: form.mobile, village: form.village, orders: 1, last: today() }, ...customers];
      setCustomers(nextCust); save('kb-customers', nextCust);
    } else if (form.mobile) {
      const nextCust = customers.map((c) => c.mobile === form.mobile ? { ...c, orders: (c.orders || 1) + 1, last: today() } : c);
      setCustomers(nextCust); save('kb-customers', nextCust);
    }
    setForm({ name: '', mobile: '', village: '', product: '', amount: '', delivery: '49', payment: 'Cash' });
    flash('Order jud gaya ✅');
  }

  async function setStatus(id, status) {
    const next = orders.map((o) => (o.id === id ? { ...o, status } : o));
    setOrders(next); save('kb-orders', next);
    sb(`kb_orders?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }).catch(() => {});
  }

  async function toggleStock(name) {
    const nextVal = stock[name] === 'out' ? 'in' : 'out';
    const next = { ...stock, [name]: nextVal };
    setStock(next); save('kb-stock', next);
    try {
      await sb('kb_stock', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ product_name: name, in_stock: nextVal === 'in', updated_at: new Date().toISOString() }) });
    } catch { /* phone par save ho gaya */ }
  }

  function exportCSV() {
    const rows = [['Tarih', 'Naam', 'Mobile', 'Gaon', 'Product', 'Rakam', 'Delivery', 'Payment', 'Status', 'Repeat'],
      ...orders.map((o) => [o.date, o.name, o.mobile, o.village, o.product, o.amount, o.delivery, o.payment, o.status, o.repeat ? 'Haan' : 'Nahi'])];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = `khetibala-orders-${today()}.csv`;
    a.click();
  }

  if (!unlocked) {
    const tryUnlock = () => {
      if (pin === ADMIN_PIN) { sessionStorage.setItem('kb-admin', '1'); setUnlocked(true); }
      else flash('Galat PIN');
    };
    return (
      <div className="admin-lock">
        <img src="/images/khetibala-logo-website.jpg" alt="Khetibala" className="admin-logo" />
        <h1>Khetibala Manager</h1>
        <p>PIN dalo</p>
        <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') tryUnlock(); }} placeholder="••••" />
        <button className="wa-btn" onClick={tryUnlock}>Kholo</button>
        {msg && <p className="warn">{msg}</p>}
      </div>
    );
  }

  const pending = orders.filter((o) => o.status === 'pending');

  return (
    <div className="admin">
      <header className="admin-head">
        <div className="brand">
          <img className="logo-mark" src="/images/khetibala-logo-website.jpg" alt="" />
          <div>
            <div className="brand-name">{BRAND.name} Manager</div>
            <div className="brand-tag">
              {new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              {' · '}{backend === 'on' ? '🟢 Backend jud gaya' : backend === 'off' ? '🟡 Phone par save ho raha hai' : '⏳ Backend check…'}
            </div>
          </div>
        </div>
        <a className="head-btn" href="/">Website</a>
      </header>

      <nav className="admin-tabs">
        {[['dashboard', '📊 Dashboard'], ['order', `📦 Order (${pending.length} baki)`], ['graahak', '👥 Graahak'], ['stock', '🏪 Stock']].map(([k, label]) => (
          <button key={k} className={tab === k ? 'admin-tab active' : 'admin-tab'} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>

      {tab === 'dashboard' && (
        <section className="admin-body">
          <div className="stat-grid">
            <div className="stat"><span>{stats.count}</span><label>Aaj ke order</label></div>
            <div className="stat"><span>{inr(stats.total)}</span><label>Aaj ki kul rakam</label></div>
            <div className="stat"><span>{stats.pending}</span><label>Delivery baki</label></div>
            <div className="stat"><span>{stats.repeat}</span><label>Repeat graahak (aaj)</label></div>
          </div>

          <div className="panel">
            <h3>📈 Pichhle 7 din ki kamai</h3>
            <BarChart data={last7} />
          </div>

          <div className="panel">
            <h3>📦 Pichhle 7 din ke order</h3>
            <BarChart data={last7.map((d) => ({ label: d.label, value: d.count }))} color="#f59e0b" format={(n) => n} />
          </div>

          <div className="panel">
            <h3>💰 Aaj ka paisa kahan se aaya</h3>
            <Donut parts={[
              { label: 'Cash', value: stats.cash, color: '#16a34a' },
              { label: 'UPI', value: stats.upi, color: '#2563eb' },
              { label: 'Udhaar', value: stats.udhaar, color: '#dc2626' },
            ]} />
          </div>

          {topVillages.length > 0 && (
            <div className="panel">
              <h3>🏡 Sabse zyada order wale gaon</h3>
              <BarChart data={topVillages} color="#14532d" format={(n) => n + ' order'} />
            </div>
          )}

          <p className="sheet-note">Lakshya: roz 5 order, per-order munafa positive. 90 din mein ye nahi hua to model badlo.</p>
          <button className="wa-btn" onClick={exportCSV}>📥 Order ki Excel/CSV download karo</button>
        </section>
      )}

      {tab === 'order' && (
        <section className="admin-body">
          <h2>Naya order likho</h2>
          <div className="form">
            <input placeholder="Graahak ka naam" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder="Mobile number" inputMode="numeric" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            <input placeholder="Gaon" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
            <input placeholder="Product (jaise Lihocin 1L x2)" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
            <div className="area-row">
              <input placeholder="Rakam ₹" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <input placeholder="Delivery ₹" inputMode="numeric" value={form.delivery} onChange={(e) => setForm({ ...form, delivery: e.target.value })} />
              <select value={form.payment} onChange={(e) => setForm({ ...form, payment: e.target.value })}>
                <option>Cash</option><option>UPI</option><option>Udhaar</option>
              </select>
            </div>
            <button className="wa-btn" onClick={addOrder}>Order jodo</button>
          </div>

          <h2 style={{ marginTop: 22 }}>Order list</h2>
          {orders.length === 0 && <p className="empty">Abhi koi order nahi likha.</p>}
          {orders.slice(0, 50).map((o) => (
            <div className="admin-order" key={o.id}>
              <div className="cart-info">
                <div className="cart-name">{o.name} {o.repeat ? '⭐' : ''} · {o.village}</div>
                <div className="fine">{o.date} · {o.product} · {inr(o.amount)} + delivery {inr(o.delivery)} · {o.payment}</div>
              </div>
              {o.status === 'pending' ? (
                <button className="add-btn" onClick={() => setStatus(o.id, 'delivered')}>Delivery ho gayi</button>
              ) : <span className="done-badge">✅ Ho gaya</span>}
            </div>
          ))}
        </section>
      )}

      {tab === 'graahak' && (
        <section className="admin-body">
          <h2>Graahak list ({customers.length})</h2>
          <p className="sheet-note">⭐ wala repeat graahak hai — yahi asal kamai hai. Season par inhe WhatsApp par yaad dilao.</p>
          {customers.length === 0 && <p className="empty">Order likhte hi graahak yahan jud jayega.</p>}
          {customers.map((c, i) => (
            <div className="admin-order" key={i}>
              <div className="cart-info">
                <div className="cart-name">{c.name} {(c.orders || 1) > 1 ? '⭐' : ''}</div>
                <div className="fine">{c.village} · {c.mobile} · {c.orders || 1} order</div>
              </div>
              {c.mobile && <a className="add-btn" href={`https://wa.me/91${String(c.mobile).replace(/\D/g, '').slice(-10)}`} target="_blank" rel="noreferrer">WhatsApp</a>}
            </div>
          ))}
        </section>
      )}

      {tab === 'stock' && (
        <section className="admin-body">
          <h2>Stock check — roz subah</h2>
          <p className="sheet-note">Jo product khatm ho, use "Khatm" kar do aur website se hatane ke liye Saathi ko bata do. Stock khatm par order cancel sabse bura hai.</p>
          {products.map((p) => (
            <div className="admin-order" key={p.name}>
              <img src={p.img} alt="" className="admin-thumb" />
              <div className="cart-info">
                <div className="cart-name">{p.hindi}</div>
                <div className="fine">{p.packs.map((pk) => `${pk.pack} ${inr(pk.price)}`).join(' · ')}</div>
              </div>
              <button className={stock[p.name] === 'out' ? 'stock-btn out' : 'stock-btn in'} onClick={() => toggleStock(p.name)}>
                {stock[p.name] === 'out' ? '❌ Khatm' : '✅ Hai'}
              </button>
            </div>
          ))}
        </section>
      )}

      {msg && <div className="toast">{msg}</div>}
    </div>
  );
}
