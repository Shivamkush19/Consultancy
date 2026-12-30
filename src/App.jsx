import React, { useEffect, useMemo, useRef, useState } from 'react';
import products from './products.json';
import {
  BRAND, WHATSAPP_NUMBER, CALL_NUMBER,
  SERVICE_PINCODES, SERVICE_VILLAGES, MIN_ORDER, DELIVERY_NOTE,
  FREE_DELIVERY_ABOVE, DELIVERY_FEE,
} from './config.js';

const inr = (n) => '₹' + n.toLocaleString('en-IN');
const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

// Category tiles (Blinkit style) — product ki cat se match
// Shop by Crop (Gramiti style) — fasal ke hisab se product
const CROPS = [
  { label: '🥔 आलू', match: ['Lihocin', 'M-45', 'SAAF', 'Antracol', 'Biovita', 'Coragen', 'EKKA', 'Samras', 'Apache', 'FertiMAX', 'Carbendazim', 'Bavistin', 'Blue Copper', 'Bhagam'] },
  { label: '🌼 सरसों', match: ['Biovita', 'Samras', 'EKKA', 'Coragen', 'Apache', 'FertiMAX', 'Bhagam'] },
  { label: '🌾 गेहूं', match: ['Total', 'Biovita', 'Samras', 'Apache', 'FertiMAX', 'Carbendazim', 'Bavistin', 'Bhagam'] },
  { label: '🥦 सब्जी', match: ['Coragen', 'EKKA', 'Antracol', 'SAAF', 'M-45', 'Biovita', 'Samras', 'Coriander', 'Carbendazim', 'Bavistin', 'Blue Copper', 'Bhagam'] },
];

// Search ke aam shabd — kisan jaise likhta hai waise mile
const SEARCH_WORDS = {
  dawai: 'फसल सुरक्षा', dava: 'फसल सुरक्षा', fungicide: 'फसल सुरक्षा',
  khaad: 'खाद', khad: 'खाद', fertilizer: 'खाद', npk: 'FertiMAX',
  spray: 'स्प्रे मशीन', machine: 'स्प्रे मशीन', pump: 'स्प्रे मशीन',
  beej: 'बीज', seed: 'बीज', dhaniya: 'Coriander', suar: 'Bhagam', jangli: 'Bhagam',
};

// Product ki kaam ki baat — dose hamesha label se, yahan sirf pehchan
function productUse(p) {
  if (p.cat === 'स्प्रे मशीन और औज़ार') return 'खेत में दवाई छिड़कने की मशीन। चलाने और देखभाल की जानकारी WhatsApp पर मिल जाएगी।';
  if (p.cat === 'सब्जी बीज') return 'सब्जी का बीज। बुवाई का समय और तरीका WhatsApp पर पूछ लो।';
  if (p.cat === 'खाद / उर्वरक') return 'फसल की बढ़वार और ताकत के लिए। कितना और कब डालना है, फसल देखकर WhatsApp पर सलाह लो।';
  return 'फसल सुरक्षा की दवाई। कौन सी बीमारी/कीड़े पर और कितना dose — पत्ता की photo WhatsApp पर भेजो, सही सलाह मिलेगी। Dose हमेशा label के हिसाब से रखो।';
}

const TILES = [
  { label: 'सभी', icon: '🛒' },
  { label: 'फसल सुरक्षा / दवाई', icon: '🌿' },
  { label: 'खाद / उर्वरक', icon: '🧪' },
  { label: 'सब्जी बीज', icon: '🌱' },
  { label: 'स्प्रे मशीन और औज़ार', icon: '💦' },
];

export default function App() {
  const [area, setArea] = useState(() => localStorage.getItem('kb-area') || ''); // '', 'in', 'out'
  const [areaInput, setAreaInput] = useState('');
  const [waitMobile, setWaitMobile] = useState('');
  const [waitDone, setWaitDone] = useState(false);
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem('kb-cart') || '{}'); } catch { return {}; } });
  const [detail, setDetail] = useState(null); // product detail sheet
  const [sort, setSort] = useState('season'); // season | low | high | name
  const [wish, setWish] = useState(() => { try { return JSON.parse(localStorage.getItem('kb-wish') || '[]'); } catch { return []; } });
  const [packSel, setPackSel] = useState({});
  const [sheet, setSheet] = useState(''); // '', 'cart', 'bulk', 'login', 'chat'
  const [cust, setCust] = useState({ name: '', mobile: '', village: '' });
  const [bulk, setBulk] = useState({ name: '', mobile: '', village: '', product: '', qty: '', type: 'किसान' });
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qc-user') || 'null'); } catch { return null; }
  });
  const [loginForm, setLoginForm] = useState({ name: '', mobile: '', village: '' });
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('सभी');
  const [crop, setCrop] = useState('');
  const [toast, setToast] = useState('');
  const [chatMsgs, setChatMsgs] = useState([
    { from: 'bot', text: 'Namaste kisan bhai! Main aapka sahayak hu. Fasal ki bimari, dawai ya order — kuch bhi puchho.' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef(null);

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cartItems.reduce((s, i) => s + i.qty * i.price, 0);
  const deliveryFee = cartTotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const grandTotal = cartTotal + deliveryFee;

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  useEffect(() => {
    if (user) setCust((c) => ({ ...c, name: user.name, mobile: user.mobile, village: user.village }));
  }, [user]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMsgs, sheet]);
  useEffect(() => { localStorage.setItem('kb-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { if (area) localStorage.setItem('kb-area', area); }, [area]);
  useEffect(() => { localStorage.setItem('kb-wish', JSON.stringify(wish)); }, [wish]);
  const toggleWish = (name) => setWish((w) => w.includes(name) ? w.filter((x) => x !== name) : [...w, name]);

  function checkArea() {
    const v = areaInput.trim().toLowerCase();
    if (!v) return;
    const ok = SERVICE_PINCODES.includes(v) || SERVICE_VILLAGES.some((g) => v.includes(g));
    setArea(ok ? 'in' : 'out');
    if (ok) flash('✅ आपके area में delivery उपलब्ध है');
  }

  function addToCart(product) {
    if (area !== 'in') { flash('पहले ऊपर गाँव/PIN डालकर area check करो'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const pack = product.packs[packSel[product.name] || 0];
    const key = product.name + '|' + pack.pack;
    setCart((c) => ({ ...c, [key]: { product, pack: pack.pack, price: pack.price, qty: (c[key]?.qty || 0) + 1 } }));
    flash('Cart में जुड़ गया');
  }

  function qtyInCart(product) {
    const pack = product.packs[packSel[product.name] || 0];
    return cart[product.name + '|' + pack.pack]?.qty || 0;
  }

  function setQty(key, qty) {
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[key];
      else next[key] = { ...next[key], qty };
      return next;
    });
  }

  function orderOnWhatsApp() {
    if (cartTotal < MIN_ORDER) { flash(`Minimum order ${inr(MIN_ORDER)} है`); return; }
    if (!cust.name.trim() || cust.mobile.trim().length < 10 || !cust.village.trim()) { flash('Naam, mobile aur gaon bharo'); return; }
    const lines = cartItems.map((i) => `• ${i.product.name} (${i.pack}) x ${i.qty} = ${inr(i.qty * i.price)}`);
    const text = ['Namaste, mujhe order karna hai:', ...lines,
      `Subtotal: ${inr(cartTotal)}`,
      deliveryFee === 0 ? 'Delivery: FREE' : `Delivery: ${inr(deliveryFee)}`,
      `Total: ${inr(grandTotal)} (COD)`,
      `Naam: ${cust.name}`, `Mobile: ${cust.mobile}`, `Gaon: ${cust.village}`].join('\n');
    window.open(waLink(text), '_blank');
  }

  function bulkOnWhatsApp() {
    if (!bulk.name.trim() || bulk.mobile.trim().length < 10 || !bulk.product.trim()) { flash('Naam, mobile aur product bharo'); return; }
    const text = ['Bulk order enquiry:', `Naam: ${bulk.name} (${bulk.type})`, `Mobile: ${bulk.mobile}`,
      `Gaon: ${bulk.village}`, `Product: ${bulk.product}`, `Quantity: ${bulk.qty}`,
      'Kripya wholesale rate batayein.'].join('\n');
    window.open(waLink(text), '_blank');
  }

  function doLogin() {
    if (!loginForm.name.trim() || loginForm.mobile.trim().length < 10) { flash('Naam aur sahi mobile number dalo'); return; }
    localStorage.setItem('qc-user', JSON.stringify(loginForm));
    setUser(loginForm);
    setSheet('');
    flash(`Namaste ${loginForm.name}! Login ho gaya`);
  }

  function doLogout() {
    localStorage.removeItem('qc-user');
    setUser(null);
    setSheet('');
    flash('Logout ho gaya');
  }

  // Chatbot: simple jawab + product sujhav, dose par WhatsApp bhejta hai
  function botReply(q) {
    const s = q.toLowerCase();
    const found = products.filter((p) =>
      p.name.toLowerCase().includes(s) || p.hindi.includes(q.trim()));
    if (found.length && q.trim().length >= 3) {
      const p = found[0];
      return `${p.hindi} uplabdh hai — ${p.packs.map((pk) => `${pk.pack} ${inr(pk.price)}`).join(', ')}. Neeche product list mein "ADD" dabakar cart mein dalo.`;
    }
    if (/jhulsa|झुलसा|bimari|बीमारी|rog|रोग|dhabbe|धब्बे/.test(s))
      return 'Fasal ki bimari mein sahi dawai patta dekhkar hi batayi ja sakti hai. Photo WhatsApp par bhejo, wahi se sahi salah milegi. Dose hamesha label ke hisab se rakho.';
    if (/keeda|कीड़ा|mahu|माहू|illi|इल्ली/.test(s))
      return 'Keede ke liye fasal aur keede ki pehchan zaroori hai. Photo WhatsApp par bhejo, sahi dawai batayenge. Bina pehchan dawai mat dalo.';
    if (/rate|रेट|price|daam|दाम/.test(s))
      return 'Har product ka rate uske card par likha hai. Bulk/wholesale rate ke liye upar "Bulk Order" dabao.';
    if (/delivery|डिलीवरी|kab|कब/.test(s))
      return `${DELIVERY_NOTE}. Minimum order ${inr(MIN_ORDER)} hai, ${inr(FREE_DELIVERY_ABOVE)} se upar delivery bilkul FREE. Paisa delivery par (COD).`;
    if (/order|ऑर्डर/.test(s))
      return 'Pehle gaon/PIN dalo, product cart mein dalo, phir Cart se WhatsApp par order bhej do. Bas 1 minute lagega.';
    if (/bulk|wholesale|थोक/.test(s))
      return 'Bulk order ke liye upar "Bulk Order" wala button dabao, form bharo — wholesale rate WhatsApp par milega.';
    if (/namaste|hello|hi|नमस्ते/.test(s))
      return 'Namaste! Batao, kis fasal ke liye kya chahiye — aalu, sarso ya gehu?';
    return 'Ye sawal dukaan wale se seedha puchhna behtar hoga. WhatsApp par message karo, turant jawab milega.';
  }

  function sendChat(text) {
    const q = (text ?? chatInput).trim();
    if (!q) return;
    setChatMsgs((m) => [...m, { from: 'me', text: q }]);
    setChatInput('');
    setTimeout(() => setChatMsgs((m) => [...m, { from: 'bot', text: botReply(q) }]), 450);
  }

  const shown = useMemo(() => {
    let list = cat === 'सभी' ? products : products.filter((p) => p.cat === cat);
    if (crop) {
      const c = CROPS.find((x) => x.label === crop);
      if (c) list = list.filter((p) => c.match.some((m) => p.name.includes(m)));
    }
    const q = search.trim().toLowerCase();
    if (q) {
      const mapped = SEARCH_WORDS[q] || q;
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.hindi.includes(search.trim())
        || p.cat.includes(mapped) || p.name.includes(mapped));
    }
    if (sort === 'low') list = [...list].sort((a, b) => a.packs[0].price - b.packs[0].price);
    if (sort === 'high') list = [...list].sort((a, b) => b.packs[0].price - a.packs[0].price);
    if (sort === 'name') list = [...list].sort((a, b) => a.hindi.localeCompare(b.hindi, 'hi'));
    return list;
  }, [cat, crop, search, sort]);

  const tiles = TILES.filter((t) => t.label === 'सभी' || products.some((p) => p.cat === t.label));

  return (
    <div className="app">
      {/* Header — Blinkit style */}
      <header className="topbar">
        <div className="brand">
          <img className="logo-mark" src="/images/logo-mark.jpg" alt="Khetibala logo" />
          <div>
            <div className="brand-name">{BRAND.name}</div>
            <div className="brand-tag">{area === 'in' ? '📍 Delivery उपलब्ध' : BRAND.tagline}</div>
          </div>
        </div>
        <div className="head-actions">
          <button className="head-btn" onClick={() => setSheet('login')}>
            {user ? `👤 ${user.name.split(' ')[0]}` : 'Login'}
          </button>
          <button className="cart-btn" onClick={() => setSheet('cart')}>
            🛒{cartCount > 0 ? ` ${cartCount}` : ''}
          </button>
        </div>
      </header>

      {/* Search */}
      <div className="search-wrap">
        <input
          className="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='🔍 "Lihocin", "M-45", "spray machine" search karo'
        />
      </div>

      {/* Hero + area check */}
      <section className="hero">
        <div className="hero-text">
          <p className="hero-kicker">🌿 करहल के किसानों के लिए</p>
          <h1>हर फसल की सुरक्षा,<br />बेहतर पैदावार का भरोसा</h1>
          <p className="hero-sub">बीज, खाद, दवाई — फटाफट खेत तक</p>
          <p>{DELIVERY_NOTE} · Minimum {inr(MIN_ORDER)} · COD</p>
        </div>
        <p className="free-delivery">🚚 {inr(FREE_DELIVERY_ABOVE)} se upar order par <b>FREE Delivery!</b></p>
        {area === '' && (
          <div className="area-box">
            <p className="area-q">अपना गाँव या PIN code डालो — delivery है या नहीं बता देते हैं</p>
            <div className="area-row">
              <input value={areaInput} onChange={(e) => setAreaInput(e.target.value)}
                placeholder="गाँव का नाम या PIN code"
                onKeyDown={(e) => e.key === 'Enter' && checkArea()} />
              <button onClick={checkArea}>Check करो</button>
            </div>
          </div>
        )}
        {area === 'in' && <p className="area-ok">✅ आपके area में delivery उपलब्ध है — order करो</p>}
        {area === 'out' && (
          <div className="coming-soon">
            <h2>🚜 Coming Soon!</h2>
            <p>आपके area में अभी delivery शुरू नहीं हुई, जल्द आ रहे हैं।</p>
            {!waitDone ? (
              <div className="area-row">
                <input value={waitMobile} onChange={(e) => setWaitMobile(e.target.value)}
                  placeholder="Mobile number डालो" inputMode="numeric" />
                <button onClick={() => {
                  if (waitMobile.trim().length < 10) { flash('Sahi mobile number dalo'); return; }
                  window.open(waLink(`Namaste, mere area (${areaInput}) mein delivery shuru ho to bata dijiye. Mobile: ${waitMobile}`), '_blank');
                  setWaitDone(true);
                }}>बताना जब शुरू हो</button>
              </div>
            ) : <p className="area-ok dark">✅ नोट हो गया — शुरू होते ही बताएंगे</p>}
            <button className="link-btn" onClick={() => setArea('')}>दूसरा गाँव/PIN डालो</button>
          </div>
        )}
      </section>

      <section className="trust-strip">
        <span>✅ असली pack</span><span>💵 COD — पैसा delivery पर</span>
        <span>🚚 {inr(FREE_DELIVERY_ABOVE)}+ FREE delivery</span><span>🍃 Photo पर मुफ्त सलाह</span>
      </section>

      {area !== 'out' && (
        <>
          {/* Shop by Crop */}
          <p className="section-kicker">अपनी फसल के लिए सही हल चुनो</p>
          <h2 className="section-title big">🌾 फसल के हिसाब से खरीदो</h2>
          <nav className="crop-row">
            {CROPS.map((c) => (
              <button key={c.label} className={crop === c.label ? 'crop-chip active' : 'crop-chip'}
                onClick={() => setCrop(crop === c.label ? '' : c.label)}>{c.label}</button>
            ))}
          </nav>

          {/* Category tiles */}
          <p className="section-kicker">Category के हिसाब से</p>
          <nav className="tiles">
            {tiles.map((t) => (
              <button key={t.label} className={cat === t.label ? 'tile active' : 'tile'} onClick={() => setCat(t.label)}>
                <span className="tile-icon">{t.icon}</span>
                <span className="tile-label">{t.label}</span>
              </button>
            ))}
          </nav>

          <p className="section-kicker">आज के सबसे अच्छे दाम</p>
          <div className="title-row">
            <h2 className="section-title big">{crop ? `${crop} के लिए product` : cat === 'सभी' ? 'आज उपलब्ध product' : cat}</h2>
            <select className="sort-sel" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="season">Season ke hisaab se</option>
              <option value="low">Rate: kam se zyada</option>
              <option value="high">Rate: zyada se kam</option>
              <option value="name">Naam ke hisaab se</option>
            </select>
          </div>
          {shown.length === 0 && <p className="empty">Ye product nahi mila — WhatsApp par puchh lo, dukaan par ho sakta hai.</p>}
          <main className="grid">
            {shown.map((p) => {
              const idx = packSel[p.name] || 0;
              const pack = p.packs[idx];
              const qty = qtyInCart(p);
              return (
                <article className="card" key={p.name}>
                  <div className="card-img" onClick={() => setDetail(p)}>
                    <img src={p.img} alt={p.name} loading="lazy" />
                    <span className="card-cat">{p.cat.split(' /')[0]}</span>
                    {pack.mrp && pack.mrp > pack.price && (
                      <span className="off-badge">{Math.round((1 - pack.price / pack.mrp) * 100)}% OFF</span>
                    )}
                    <button className="wish-btn" aria-label="Pasand"
                      onClick={(e) => { e.stopPropagation(); toggleWish(p.name); }}>
                      {wish.includes(p.name) ? '❤️' : '🤍'}
                    </button>
                  </div>
                  <h3 onClick={() => setDetail(p)}>{p.hindi}</h3>
                  <p className="en-name">{p.name}</p>
                  {p.packs.length > 1 && (
                    <div className="pack-row">
                      {p.packs.map((pk, i) => (
                        <button key={pk.pack} className={i === idx ? 'pack active' : 'pack'}
                          onClick={() => setPackSel((s) => ({ ...s, [p.name]: i }))}>{pk.pack}</button>
                      ))}
                    </div>
                  )}
                  <div className="price-row">
                    <div>
                      <div className="price">{inr(pack.price)}
                        {pack.mrp && pack.mrp > pack.price && <span className="mrp">{inr(pack.mrp)}</span>}
                      </div>
                      <div className="pack-label">{pack.pack}</div>
                    </div>
                    {qty === 0 ? (
                      <button className="add-btn" onClick={() => addToCart(p)}>ADD</button>
                    ) : (
                      <div className="qty">
                        <button onClick={() => setQty(p.name + '|' + pack.pack, qty - 1)}>−</button>
                        <span>{qty}</span>
                        <button onClick={() => addToCart(p)}>+</button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </main>
        </>
      )}

      {/* Photo bhejo strip */}
      <section className="help">
        <div>
          <h2>🍃 पत्ता की photo भेजो, दवाई बताते हैं</h2>
          <p>बीमारी समझ न आए तो photo WhatsApp पर भेजो, सही सलाह मिलेगी।</p>
        </div>
        <a className="wa-btn inline" href={waLink('Namaste, meri fasal mein bimari hai, photo bhej raha hu. Salah dijiye.')} target="_blank" rel="noreferrer">Photo भेजो</a>
      </section>

      <footer>
        <button className="footer-bulk" onClick={() => setSheet('bulk')}>📦 Bulk Order</button>
        <img className="footer-logo" src="/images/logo.jpg" alt="Khetibala" />
        <p>{BRAND.name} · करहल, मैनपुरी · Call: <a href={`tel:${CALL_NUMBER}`}>{CALL_NUMBER}</a></p>
        <p className="fine">दवाई का dose label के हिसाब से ही इस्तेमाल करें।</p>
        <p className="copyright">© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
      </footer>

      {/* Floating cart bar */}
      {cartCount > 0 && sheet === '' && (
        <button className="float-cart" onClick={() => setSheet('cart')}>
          <span>{cartCount} item · {inr(cartTotal)}</span>
          <span>Cart देखो →</span>
        </button>
      )}

      {/* Chatbot button */}
      <button className="chat-fab" onClick={() => setSheet('chat')} aria-label="Sahayak se puchho">💬</button>

      {/* Sheets */}
      {sheet !== '' && (
        <div className="drawer-bg" onClick={() => setSheet('')}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>
                {sheet === 'cart' && 'आपका Cart'}
                {sheet === 'bulk' && '📦 Bulk Order'}
                {sheet === 'login' && (user ? 'आपका Account' : 'Login करो')}
                {sheet === 'chat' && '💬 किसान सहायक'}
              </h2>
              <button className="link-btn" onClick={() => setSheet('')}>✕ बंद करो</button>
            </div>

            {sheet === 'cart' && (
              cartItems.length === 0 ? <p>Cart खाली है — product में ADD दबाओ।</p> : (
                <>
                  {cartItems.map((i) => {
                    const key = i.product.name + '|' + i.pack;
                    return (
                      <div className="cart-line" key={key}>
                        <img src={i.product.img} alt="" />
                        <div className="cart-info">
                          <div className="cart-name">{i.product.hindi}</div>
                          <div className="fine">{i.pack} · {inr(i.price)}</div>
                        </div>
                        <div className="qty">
                          <button onClick={() => setQty(key, i.qty - 1)}>−</button>
                          <span>{i.qty}</span>
                          <button onClick={() => setQty(key, i.qty + 1)}>+</button>
                        </div>
                        <div className="cart-amt">{inr(i.qty * i.price)}</div>
                      </div>
                    );
                  })}
                  <div className="bill">
                    <div className="bill-line"><span>Subtotal</span><span>{inr(cartTotal)}</span></div>
                    <div className="bill-line"><span>Delivery</span>
                      <span>{deliveryFee === 0 ? <b className="free">FREE</b> : inr(deliveryFee)}</span></div>
                    {deliveryFee > 0 && (
                      <>
                        <div className="free-bar"><div style={{ width: `${Math.min((cartTotal / FREE_DELIVERY_ABOVE) * 100, 100)}%` }} /></div>
                        <p className="free-hint">🚚 {inr(FREE_DELIVERY_ABOVE - cartTotal)} ka aur dalo, delivery FREE ho jayegi!</p>
                      </>
                    )}
                    <div className="bill-line total"><span>Total (COD)</span><span>{inr(grandTotal)}</span></div>
                  </div>
                  {cartTotal < MIN_ORDER && <p className="warn">Minimum order {inr(MIN_ORDER)} है — {inr(MIN_ORDER - cartTotal)} का और डालो।</p>}
                  <div className="form">
                    <input placeholder="आपका नाम" value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} />
                    <input placeholder="Mobile number" inputMode="numeric" value={cust.mobile} onChange={(e) => setCust({ ...cust, mobile: e.target.value })} />
                    <input placeholder="गाँव" value={cust.village} onChange={(e) => setCust({ ...cust, village: e.target.value })} />
                    <button className="wa-btn" onClick={orderOnWhatsApp}>WhatsApp पर Order करो</button>
                  </div>
                </>
              )
            )}

            {sheet === 'bulk' && (
              <>
                <p className="sheet-note">दुकान या बड़े किसान के लिए — wholesale rate website पर नहीं दिखता, form भरते ही WhatsApp पर rate मिलेगा।</p>
                <div className="form">
                  <input placeholder="आपका नाम" value={bulk.name} onChange={(e) => setBulk({ ...bulk, name: e.target.value })} />
                  <input placeholder="Mobile number" inputMode="numeric" value={bulk.mobile} onChange={(e) => setBulk({ ...bulk, mobile: e.target.value })} />
                  <input placeholder="गाँव / शहर" value={bulk.village} onChange={(e) => setBulk({ ...bulk, village: e.target.value })} />
                  <input placeholder="Product का नाम" value={bulk.product} onChange={(e) => setBulk({ ...bulk, product: e.target.value })} />
                  <input placeholder="Quantity (जैसे 50 kg / 100 packet)" value={bulk.qty} onChange={(e) => setBulk({ ...bulk, qty: e.target.value })} />
                  <select value={bulk.type} onChange={(e) => setBulk({ ...bulk, type: e.target.value })}>
                    <option>किसान</option>
                    <option>दुकानदार</option>
                  </select>
                  <button className="wa-btn" onClick={bulkOnWhatsApp}>WhatsApp पर rate पूछो</button>
                </div>
              </>
            )}

            {sheet === 'login' && (
              user ? (
                <div className="form">
                  <p>👤 <b>{user.name}</b><br />📱 {user.mobile}{user.village ? <><br />📍 {user.village}</> : null}</p>
                  <p className="fine">Order karte time naam-mobile apne aap bhar jayega.</p>
                  <button className="wa-btn danger" onClick={doLogout}>Logout करो</button>
                </div>
              ) : (
                <div className="form">
                  <p className="sheet-note">Naam aur mobile dalo — agli baar order mein apne aap bhar jayega. Password nahi chahiye.</p>
                  <input placeholder="आपका नाम" value={loginForm.name} onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })} />
                  <input placeholder="Mobile number" inputMode="numeric" value={loginForm.mobile} onChange={(e) => setLoginForm({ ...loginForm, mobile: e.target.value })} />
                  <input placeholder="गाँव" value={loginForm.village} onChange={(e) => setLoginForm({ ...loginForm, village: e.target.value })} />
                  <button className="wa-btn" onClick={doLogin}>Login करो</button>
                </div>
              )
            )}

            {sheet === 'chat' && (
              <div className="chat-box">
                <div className="chat-msgs">
                  {chatMsgs.map((m, i) => (
                    <div key={i} className={m.from === 'me' ? 'msg me' : 'msg bot'}>{m.text}</div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <div className="chat-chips">
                  {['Aalu mein jhulsa hai', 'Delivery kab hogi?', 'Bulk rate chahiye'].map((c) => (
                    <button key={c} onClick={() => sendChat(c)}>{c}</button>
                  ))}
                </div>
                <div className="area-row">
                  <input value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Apna sawal likho…"
                    onKeyDown={(e) => e.key === 'Enter' && sendChat()} />
                  <button onClick={() => sendChat()}>भेजो</button>
                </div>
                <a className="link-btn center" href={waLink('Namaste, mujhe salah chahiye.')} target="_blank" rel="noreferrer">
                  Seedha WhatsApp par baat karo →
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product detail sheet */}
      {detail && (
        <div className="drawer-bg" onClick={() => setDetail(null)}>
          <div className="drawer detail-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>{detail.hindi}</h2>
              <button className="link-btn" onClick={() => setDetail(null)}>✕ बंद करो</button>
            </div>
            <div className="detail-img"><img src={detail.img} alt={detail.name} /></div>
            <p className="en-name">{detail.name} · {detail.cat}</p>
            <p className="detail-use">{productUse(detail)}</p>
            <div className="pack-row big">
              {detail.packs.map((pk, i) => (
                <button key={pk.pack} className={i === (packSel[detail.name] || 0) ? 'pack active' : 'pack'}
                  onClick={() => setPackSel((s) => ({ ...s, [detail.name]: i }))}>
                  {pk.pack} · {inr(pk.price)}
                </button>
              ))}
            </div>
            <div className="detail-actions">
              <button className="wa-btn" onClick={() => { addToCart(detail); setDetail(null); }}>
                Cart में डालो — {inr(detail.packs[packSel[detail.name] || 0].price)}
              </button>
              <a className="wa-btn outline" target="_blank" rel="noreferrer"
                href={waLink(`Namaste, ${detail.hindi} ke baare mein salah chahiye. Meri fasal: `)}>
                🍃 Salah ke liye WhatsApp
              </a>
              <button className="wa-btn outline" onClick={() => {
                const text = `${detail.hindi} — ${detail.packs.map((pk) => `${pk.pack} ${inr(pk.price)}`).join(', ')} | Khetibala par order karo`;
                if (navigator.share) navigator.share({ title: 'Khetibala', text });
                else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
              }}>📤 Dost kisan ko bhejo</button>
            </div>
            <p className="fine">🚚 {DELIVERY_NOTE} · {inr(FREE_DELIVERY_ABOVE)} से ऊपर FREE delivery · COD उपलब्ध</p>
          </div>
        </div>
      )}

      {/* Neeche wala menu — phone ke liye */}
      <nav className="bottom-nav">
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>🏠<span>Home</span></button>
        <button onClick={() => document.querySelector('.search')?.focus()}>🔍<span>Search</span></button>
        <button onClick={() => setSheet('cart')}>🛒<span>Cart{cartCount ? ` (${cartCount})` : ''}</span></button>
        <a href={waLink('Namaste, mujhe order/salah chahiye.')} target="_blank" rel="noreferrer">💬<span>WhatsApp</span></a>
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
