// Live product list for gramsmarket.com/shop, read from the Grams POS.
//
// GET /api/products  ->  { ok, source, branch, updated, count, products: [{ id, name, cat, price, photo }] }
//
// Settings (Netlify → Project configuration → Environment variables):
//   POS_API_KEY    required. The POS read-only API key. Never put it in the code or the website.
//   POS_CABANG_ID  optional. Which POS branch's prices to show. Left empty, the lowest branch id is used.
//   POS_API_URL    optional. Defaults to https://pos.gramsmarket.id/api
//
// Only name, category, price and photo leave this function. Cost prices (HPP) and stock
// levels from the POS are dropped here and never reach visitors.
// Netlify's CDN keeps each answer for a week, so prices refresh weekly. Any new deploy
// (e.g. a photo upload, or Deploys → Trigger deploy in Netlify) clears it and refreshes prices at once.

const DEFAULT_API = "https://pos.gramsmarket.id/api";
const PAGE = 500; // the POS API's maximum page size
const MAX_PAGES = 40; // safety stop: 20,000 products
const SITE_CATS = ["Food", "Drinks", "Supplements", "Body Care", "Equipment", "Pets"];

const json = (body, status, cache) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=300",
      "netlify-cdn-cache-control": cache,
    },
  });

async function pos(base, key, path) {
  const res = await fetch(base + path, {
    headers: { "X-Api-Key": key, accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`POS ${path.split("?")[0]} answered ${res.status}`);
  const body = await res.json();
  if (!body || body.sukses !== true) throw new Error(`POS ${path.split("?")[0]} said it failed`);
  return body;
}

// The product file already on the site maps barcodes to the shop's categories and photo names.
async function knownProducts(origin) {
  try {
    const res = await fetch(new URL("/shop/products.js", origin), { signal: AbortSignal.timeout(8000) });
    const text = await res.text();
    const list = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));
    const map = new Map();
    for (const p of list) if (p && p.id) map.set(String(p.id), p);
    return map;
  } catch {
    return new Map();
  }
}

// Category and subcategory per product, from the Google Sheet export in shop/categories.json.
async function siteCategories(origin) {
  try {
    const res = await fetch(new URL("/shop/categories.json", origin), { signal: AbortSignal.timeout(8000) });
    const d = await res.json();
    return { order: d.order || {}, byId: d.byId || {}, byName: d.byName || {} };
  } catch {
    return { order: {}, byId: {}, byName: {} };
  }
}

// Fallback for POS categories the saved list can't vote on.
function guessCat(kategori, name) {
  const t = `${kategori || ""} ${name || ""}`.toLowerCase();
  if (/hewan|pet|kucing|anjing|\bdog\b|\bcat\b/.test(t)) return "Pets";
  if (/suplemen|supplement|vitamin|protein|whey|creatine|kolagen|collagen|probiotic|bcaa|eaa/.test(t)) return "Supplements";
  if (/minum|drink|jus|juice|susu|milk|yogurt|kopi|coffee|\bteh\b|\btea\b|water|syrup|sirup/.test(t)) return "Drinks";
  if (/sabun|soap|shampoo|perawatan|body|skin|kosmetik|beauty|lotion|sunscreen|deodor|toothpaste/.test(t)) return "Body Care";
  if (/alat|equipment|gym|aksesoris|accessor|bottle|shaker|botol|mat\b/.test(t)) return "Equipment";
  return "Food";
}

export default async (req) => {
  const key = process.env.POS_API_KEY || "";
  if (!key) return json({ ok: false, error: "not_configured" }, 503, "no-store");

  const base = (process.env.POS_API_URL || DEFAULT_API).replace(/\/+$/, "");

  try {
    let branch = parseInt(process.env.POS_CABANG_ID || "", 10);
    let branchName = null;
    if (!(branch > 0)) {
      const cab = await pos(base, key, "/cabang");
      const ids = (cab.data || []).map((c) => ({ id: parseInt(c.id, 10), nama: c.nama })).filter((c) => c.id > 0);
      ids.sort((a, b) => a.id - b.id);
      if (!ids.length) throw new Error("POS has no active branch");
      branch = ids[0].id;
      branchName = ids[0].nama;
    }

    const rows = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const body = await pos(base, key, `/stok?cabang_id=${branch}&limit=${PAGE}&offset=${page * PAGE}`);
      const data = body.data || [];
      rows.push(...data);
      if (data.length < PAGE) break;
    }
    if (!branchName && rows[0]) branchName = rows[0].cabang || null;

    const known = await knownProducts(req.url);

    // Learn which shop category each POS category mostly maps to, from products the saved list knows.
    const votes = new Map();
    for (const r of rows) {
      const k = known.get(String(r.barcode));
      if (!k || !SITE_CATS.includes(k.cat)) continue;
      const tally = votes.get(r.kategori) || {};
      tally[k.cat] = (tally[k.cat] || 0) + 1;
      votes.set(r.kategori, tally);
    }
    const catFor = (kategori, name) => {
      const tally = votes.get(kategori);
      if (tally) return Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
      return guessCat(kategori, name);
    };

    // Categories and subcategories chosen in the Google Sheet (shop/categories.json) win over everything else.
    const sheet = await siteCategories(req.url);

    const seen = new Set();
    const products = [];
    for (const r of rows) {
      const id = String(r.barcode || "").trim();
      let name = String(r.nama || "").trim();
      const picked = sheet.byId[id] || sheet.byName[name.toUpperCase()] || null;
      let price = Math.round(parseFloat(r.harga_jual));
      // Bulk and fresh items are priced per gram in the POS ("APPLE FUJI GR", Rp 80).
      // Show them per 100 g so the price makes sense to a shopper.
      if (/\bGR\b/i.test(name) && price > 0 && price < 5000) {
        name = name.replace(/\s*\bGR\b\s*/i, " ").replace(/\s+/g, " ").trim() + " (per 100 g)";
        price = price * 100;
      }
      if (!id || !name || !(price > 0) || seen.has(id)) continue;
      seen.add(id);
      const k = known.get(id);
      const cat = picked && SITE_CATS.includes(picked[0])
        ? picked[0]
        : k && SITE_CATS.includes(k.cat) ? k.cat : catFor(r.kategori, name);
      products.push({
        id,
        name,
        cat,
        sub: picked && picked[0] === cat ? picked[1] || "" : "",
        price,
        photo: (k && k.photo) || `${id}.jpg`,
      });
    }
    products.sort((a, b) => a.name.localeCompare(b.name));

    // A near-empty answer usually means something went wrong upstream: don't let it wipe the shop.
    if (products.length < 50) throw new Error(`POS returned only ${products.length} products`);

    return json(
      { ok: true, source: "pos", branch: branchName, updated: new Date().toISOString(), count: products.length, subcats: sheet.order, products },
      200,
      "public, durable, s-maxage=604800, stale-while-revalidate=86400"
    );
  } catch (err) {
    console.error("products sync failed:", err && err.message);
    return json({ ok: false, error: "pos_unavailable" }, 502, "public, s-maxage=60");
  }
};

export const config = { path: "/api/products" };
