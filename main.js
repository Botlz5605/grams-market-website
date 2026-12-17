/* ============================================================
   GRAMS MARKET — EDIT THIS SECTION
   Everything you'll want to change lives here.
   ============================================================ */

const CONFIG = {
  // WhatsApp number in international format, digits only (no +, spaces or dashes).
  // e.g. Indonesian number 0812-3456-7890  ->  "6281234567890"
  whatsapp: "6287798792875",
  whatsappDisplay: "+62 877-9879-2875", // how the number is shown on the page

  instagram: "gramsmarket",           // handle without the @

  address: "Jl. Pantai Munggu, Munggu, Kec. Mengwi, Kabupaten Badung, Bali 80351",
  mapsLink: "https://maps.google.com/?cid=17549351448169380056", // opens Grams Market in Google Maps
};

// Categories shown as filter chips (order matters), and each one's subcategories.
// These match the shop page (shop/categories.json, from the Grams category sheet).
const CATEGORIES = ["All", "Food", "Drinks", "Supplements", "Body Care", "Equipment", "Pets"];
const SUBCATEGORIES = {
  "Food": ["Fruit & veg", "Meat, fish & dairy", "Nuts, seeds & spreads", "Snacks & chips", "Sweets & treats", "Pantry"],
  "Drinks": ["Coffee & tea", "Milk & kefir", "Juice, kombucha & water", "Protein & energy drinks"],
  "Supplements": ["Protein", "Creatine", "Pre-workout & aminos", "Hydration", "Vitamins & wellness", "Superfoods & herbs"],
  "Body Care": ["Face care", "Body care", "Hair care", "Oils, candles & incense", "Home & cleaning", "Everyday care"],
  "Equipment": ["Activewear", "Cups, bottles & shakers", "Home & self-care", "Accessories"],
  "Pets": [],
};

// Products. `image` is a photo in the images/ folder; products without one
// show `glyph`, the faint two-letter brand mark, instead.
const PRODUCTS = [
  { name: "Seasonal fruit & veg",      category: "Food", sub: "Fruit & veg",          glyph: "Fv", image: "images/produce.jpg",          desc: "Whatever is good this week. Ask what came in." },
  { name: "Grams liquid egg white",    category: "Food", sub: "Meat, fish & dairy",          glyph: "Ew", image: "images/liquid-egg-white.jpg", desc: "Our own. 100% egg white, 500 ml — about 16 eggs' worth. Nothing added." },
  { name: "Free-range organic eggs",   category: "Food", sub: "Meat, fish & dairy",          glyph: "Eg", image: "images/eggs.jpg",             desc: "Free-range and organic. The yolks give it away." },
  { name: "Fermented foods",           category: "Food", sub: "Pantry",          glyph: "Fm", image: "images/fermented.jpg",        desc: "Vegan kimchi and sauerkraut, red and white. Lacto-fermented, not vinegar pickles." },
  { name: "Grass-fed meat & wild fish",category: "Food", sub: "Meat, fish & dairy", glyph: "Bf", image: "images/meat-fish-freezer.jpg", desc: "Grass-fed cuts and wild-caught seafood, frozen. Ask what's in this week." },
  { name: "Olive oil & cooking oils",  category: "Food", sub: "Pantry",         glyph: "Oo", image: "images/olive-oil.jpg",        desc: "Cold-pressed extra virgin olive oil and the oils worth cooking with." },
  { name: "Bulk nuts, seeds & grains", category: "Food", sub: "Nuts, seeds & spreads",         glyph: "Ns", image: "images/bulk-nuts-seeds.jpg",  desc: "Scoop what you need. Almonds, walnuts, chia, flax, oats and more." },
  { name: "Snacks & pantry",           category: "Food", sub: "Snacks & chips",         glyph: "Sn", image: "images/snacks.jpg",           desc: "Crackers, chips and bites with ingredient lists you can read." },
  { name: "The Protein Block",         category: "Food", sub: "Sweets & treats",         glyph: "Pb", image: "images/protein-block.jpg",    desc: "Our protein bar. 18–20 g protein. Choco Banana, Fudge Brownie, Pineapple Coconut." },
  { name: "Protein powder",            category: "Supplements", sub: "Protein",    glyph: "Pr", image: "images/protein-powder.jpg",   desc: "Whey, isolate and plant options from brands that list what's inside." },
  { name: "Creatine",                  category: "Supplements", sub: "Creatine",    glyph: "Cr", image: "images/creatine.jpg",         desc: "Plain creatine monohydrate. The most studied supplement there is." },
  { name: "Vitamins & minerals",       category: "Supplements", sub: "Vitamins & wellness",    glyph: "Vm", image: "images/vitamins.jpg",         desc: "Magnesium, vitamin D, zinc and the rest. Ask which ones you actually need." },
  { name: "Collagen",                  category: "Supplements", sub: "Vitamins & wellness",    glyph: "Co", image: "images/collagen.jpg",         desc: "Hydrolyzed collagen peptides, 450 g, unflavored. Dissolves in coffee." },
  { name: "Probiotics",                category: "Supplements", sub: "Superfoods & herbs",    glyph: "Bi", image: "images/probiotics.jpg",       desc: "Strain-labeled probiotics, like NOW BerryDophilus: 10 strains, chewable." },
  { name: "Psyllium husk & fiber",     category: "Supplements", sub: "Superfoods & herbs",    glyph: "Fi", image: "images/psyllium.jpg",         desc: "Nilaya psyllium husk, 250 g. Most people don't get enough fiber — this is the easy fix." },
  { name: "Natural body care",         category: "Body Care", sub: "Body care",      glyph: "Bc", image: "images/body-care.jpg",        desc: "Soaps, shampoos and oils without the chemistry set." },
];

/* ============================================================
   Below here is site code — no need to edit.
   ============================================================ */

const waLink = (msg) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
const igLink = `https://instagram.com/${CONFIG.instagram}`;

function wireContactLinks(root = document) {
  root.querySelectorAll(".js-wa").forEach((a) => {
    a.href = waLink(a.dataset.msg || "Hi Grams!");
    a.target = "_blank";
    a.rel = "noopener";
  });
  root.querySelectorAll(".js-ig").forEach((a) => (a.href = igLink));
}

function renderFilters() {
  const wrap = document.querySelector(".filters");
  wrap.innerHTML = CATEGORIES.map(
    (c, i) =>
      `<button class="chip${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-cat="${c}">${c}</button>`
  ).join("");
  wrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    wrap.querySelectorAll(".chip").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
      b.setAttribute("aria-selected", b === btn);
    });
    renderProducts(btn.dataset.cat);
  });
}

const shopLink = (cat, sub) =>
  "/shop/?cat=" + encodeURIComponent(cat) + (sub ? "&sub=" + encodeURIComponent(sub) : "");

// Under the chips: the chosen category's subcategories, each opening that part of the shop.
function renderSublinks(cat) {
  const el = document.getElementById("sublinks");
  if (cat === "All") {
    el.innerHTML = `<a class="sublink sublink-all" href="/shop/">Shop all products &rarr;</a>`;
    return;
  }
  el.innerHTML =
    (SUBCATEGORIES[cat] || []).map((s) => `<a class="sublink" href="${shopLink(cat, s)}">${s}</a>`).join("") +
    `<a class="sublink sublink-all" href="${shopLink(cat)}">All ${cat} &rarr;</a>`;
}

function renderProducts(cat = "All") {
  renderSublinks(cat);
  const grid = document.getElementById("product-grid");
  const list = cat === "All" ? PRODUCTS : PRODUCTS.filter((p) => p.category === cat);
  if (!list.length) {
    grid.innerHTML = `<p class="grid-empty">Our full ${cat} range is in the shop. <a href="${shopLink(cat)}">Browse ${cat} &rarr;</a></p>`;
    return;
  }
  grid.innerHTML = list
    .map((p, i) => {
      const dark = i % 4 === 1 || i % 4 === 2 ? " card-dark" : ""; // checkerboard
      const media = p.image
        ? `<img class="card-img" src="${p.image}" alt="${p.name}" loading="lazy">`
        : `<span class="card-glyph" aria-hidden="true">${p.glyph}</span>`;
      return `
      <article class="card${dark}">
        <div class="card-media">${media}</div>
        <div class="card-body">
          <p class="card-cat">${p.sub || p.category}</p>
          <h3>${p.name}</h3>
          <p class="card-desc">${p.desc}</p>
          <a class="card-cta js-wa" href="#" data-msg="Hi Grams, I'm interested in: ${p.name}. Is it in stock and how much is it?">Ask on WhatsApp &rarr;</a>
        </div>
      </article>`;
    })
    .join("");
  wireContactLinks(grid);
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".js-wa-display").forEach((el) => (el.textContent = CONFIG.whatsappDisplay));
  document.querySelectorAll(".js-ig-display").forEach((el) => (el.textContent = "@" + CONFIG.instagram));
  document.querySelectorAll(".js-address").forEach((el) => (el.textContent = CONFIG.address));
  document.querySelectorAll(".js-maps").forEach((a) => (a.href = CONFIG.mapsLink));
  document.getElementById("year").textContent = new Date().getFullYear();
  renderFilters();
  renderProducts();
  wireContactLinks();
});
