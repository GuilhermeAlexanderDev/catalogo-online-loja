import { db } from "./firebase-init.js";
import {
  collection, getDocs, query, orderBy, doc, getDoc
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { CATEGORIES, categoryLabel, el, formatPrice, buildImage } from "./utils.js";

const grid = document.getElementById("grid");
const filters = document.getElementById("filters");
const statusEl = document.getElementById("status");
const storeNameEl = document.getElementById("store-name");

let products = [];
let activeCategory = "all";

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
  statusEl.hidden = !message;
}

function buildCard(p) {
  const media = el("div", { className: "card-media" });
  const img = buildImage(p.image, p.name);
  if (img) media.append(img); else media.textContent = "Sem imagem";

  const body = el("div", { className: "card-body" },
    el("span", { className: "badge", text: categoryLabel(p.category) }),
    el("h3", { text: p.name }),
    p.description ? el("p", { className: "desc", text: p.description }) : null,
    el("p", { className: "price", text: formatPrice(p.price) })
  );
  return el("article", { className: "card" }, media, body);
}

function render() {
  grid.replaceChildren();
  const list = activeCategory === "all" ? products : products.filter((p) => p.category === activeCategory);
  if (list.length === 0) {
    setStatus(products.length ? "Nenhum produto nesta categoria." : "Nenhum produto cadastrado ainda.");
    return;
  }
  setStatus("");
  list.forEach((p) => grid.append(buildCard(p)));
}

function buildFilters() {
  const options = [{ id: "all", label: "Todos" }, ...CATEGORIES];
  options.forEach((opt) => {
    const btn = el("button", {
      className: "chip", text: opt.label,
      attrs: { type: "button", "aria-pressed": String(opt.id === activeCategory) },
      on: {
        click: () => {
          activeCategory = opt.id;
          filters.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
          btn.setAttribute("aria-pressed", "true");
          render();
        }
      }
    });
    filters.append(btn);
  });
}

async function loadStoreName() {
  try {
    const snap = await getDoc(doc(db, "settings", "store"));
    const name = snap.exists() ? snap.data().name : "";
    if (name) {
      storeNameEl.textContent = name;
      document.title = name;
    }
  } catch { /* mantém o nome padrão */ }
}

async function loadProducts() {
  try {
    const snap = await getDocs(query(collection(db, "products"), orderBy("name")));
    products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    render();
  } catch (err) {
    console.error(err);
    setStatus("Não foi possível carregar os produtos. Tente novamente mais tarde.", true);
  }
}

buildFilters();
loadStoreName();
loadProducts();
