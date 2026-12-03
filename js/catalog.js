import { applyCachedTheme, applyTheme, cacheTheme } from "./theme.js";
applyCachedTheme(); // evita piscar o tema padrão

import { loadStore, loadCategories, loadProducts } from "./data.js";
import {
  DEFAULT_CATEGORIES, el, formatPrice, buildImage, safeHttpUrl,
  discountPercent, whatsappLink, norm
} from "./utils.js";

const $ = (id) => document.getElementById(id);
const grid = $("grid"), tabsEl = $("tabs"), statusEl = $("status"), searchEl = $("search");

let products = [];
let categories = [];
let activeCategory = "all";

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.hidden = !message;
  statusEl.classList.toggle("is-error", isError);
}

function buildCard(p) {
  const media = el("div", { className: "media" });
  const img = buildImage(p.image, p.name);
  media.append(img || el("span", { className: "noimg", text: "Sem imagem" }));

  const pct = discountPercent(p.price, p.salePrice);
  if (pct) media.append(el("span", { className: "tag", text: `-${pct}%` }));

  const prices = el("div", { className: "prices" },
    pct ? el("span", { className: "sale", text: formatPrice(p.salePrice) })
        : el("span", { className: "now", text: formatPrice(p.price) }),
    pct ? el("s", { className: "old", text: formatPrice(p.price) }) : null
  );

  const buyUrl = safeHttpUrl(p.buyUrl);
  const cta = buyUrl
    ? el("a", { className: "cta", text: "Comprar", attrs: { href: buyUrl, target: "_blank", rel: "noopener noreferrer" } })
    : null;

  const info = el("div", { className: "info" },
    el("h3", { className: "name", text: p.name }),
    p.description ? el("p", { className: "desc", text: p.description }) : null,
    prices,
    cta
  );
  return el("article", { className: "card" }, media, info);
}

function render() {
  grid.replaceChildren();
  const q = norm(searchEl.value.trim());
  const list = products.filter((p) =>
    (activeCategory === "all" || p.category === activeCategory) &&
    (!q || norm(p.name).includes(q) || norm(p.description).includes(q))
  );
  if (!list.length) {
    setStatus(products.length ? "Nenhum produto encontrado." : "Nenhum produto cadastrado ainda.");
    return;
  }
  setStatus("");
  list.forEach((p) => grid.append(buildCard(p)));
}

function buildTabs() {
  tabsEl.replaceChildren();
  const used = new Set(products.map((p) => p.category));
  const options = [{ id: "all", name: "Todos" }, ...categories.filter((c) => used.has(c.id))];
  options.forEach((opt) => {
    const btn = el("button", {
      className: "tab", text: opt.name,
      attrs: { type: "button", "aria-selected": String(opt.id === activeCategory) },
      on: {
        click: () => {
          activeCategory = opt.id;
          tabsEl.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", "false"));
          btn.setAttribute("aria-selected", "true");
          render();
        }
      }
    });
    tabsEl.append(btn);
  });
}

function applyStore(store) {
  const t = applyTheme(store.theme);
  cacheTheme(t);

  const name = (store.name || "").trim();
  if (name) {
    $("store-name").textContent = name;
    document.title = name;
  }
  $("footer-text").textContent = `© ${new Date().getFullYear()} ${name || "Catálogo"}.`;

  const ann = (store.announcement || "").trim();
  $("announcement").textContent = ann;
  $("announcement").hidden = !ann;

  const wa = String(store.whatsapp || "").replace(/\D/g, "");
  if (wa) {
    $("wa-btn").href = whatsappLink(wa, `Olá! Vim pelo catálogo${name ? " da " + name : ""} e gostaria de mais informações.`);
    $("wa-btn").hidden = false;
  }
}

async function init() {
  const [storeR, catsR, prodsR] = await Promise.allSettled([loadStore(), loadCategories(), loadProducts()]);

  if (storeR.status === "fulfilled") applyStore(storeR.value);
  categories = catsR.status === "fulfilled" && catsR.value.length ? catsR.value : DEFAULT_CATEGORIES;

  if (prodsR.status === "rejected") {
    console.error(prodsR.reason);
    setStatus("Não foi possível carregar os produtos. Tente novamente mais tarde.", true);
    return;
  }
  products = prodsR.value;
  buildTabs();
  render();
}

searchEl.addEventListener("input", render);
init();
