# Quick Commerce Kisan Store

Area-locked quick commerce website: sirf service area ke andar order khulta hai,
bahar wale ko Coming Soon dikhta hai. Sirf in-stock product, cart se WhatsApp order,
bulk order form alag.

## Chalana / Build
- `npm install`
- `npm run dev` — local preview
- `npm run build` — Vercel ke liye build (dist/)

## Vercel par host
1. Ye folder GitHub repo mein daalo
2. Vercel mein repo import karo — framework Vite apne aap pehchan lega
3. Deploy — shuruaat mein Vercel ka domain (xxxx.vercel.app) chalega,
   baad mein apna domain jod sakte hain

## Badalna kahan hai
- `src/config.js` — brand naam, WhatsApp/call number, service PIN/gaon list,
  minimum order, delivery note
- `src/products.json` — product, pack, rate (photo public/images/products/ mein)
