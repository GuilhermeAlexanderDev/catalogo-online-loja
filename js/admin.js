import { requireAuth, logout } from "./guard.js";
import { db } from "./firebase-init.js";
import {
  collection, addDoc, updateDoc, deleteDoc, setDoc, doc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import {
  DEFAULT_CATEGORIES, slugify, el, formatPrice, buildImage, safeHttpUrl, normalizeWhatsapp
} from "./utils.js";
import { DEFAULT_THEME, normalizeTheme, applyTheme, contrast } from "./theme.js";
import { loadStore, loadCategories, loadProducts } from "./data.js";

await requireAuth();

const $ = (id) => document.getElementById(id);
let products = [];
let categories = [];

// ---------- Abas ----------
const tabButtons = document.querySelectorAll("[data-tab]");
function showTab(name) {
  tabButtons.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  ["products", "categories", "appearance", "store"].forEach((t) => { $(`tab-${t}`).hidden = t !== name; });
}
tabButtons.forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
$("logout").addEventListener("click", logout);

const catName = (id) => categories.find((c) => c.id === id)?.name || "Sem categoria";

// ---------- Produtos ----------
const form = $("product-form");
const f = {
  id: $("product-id"), name: $("name"), description: $("description"), price: $("price"),
  salePrice: $("salePrice"), buyUrl: $("buyUrl"), image: $("image"), category: $("category")
};
const formMsg = $("form-msg");

function showMsg(node, message) { node.textContent = message; node.hidden = !message; }

function fillCategorySelect() {
  const current = f.category.value;
  f.category.replaceChildren(...categories.map((c) => el("option", { text: c.name, attrs: { value: c.id } })));
  if (categories.some((c) => c.id === current)) f.category.value = current;
}

function resetForm() {
  form.reset();
  f.id.value = "";
  $("form-title").textContent = "Novo produto";
  $("save").textContent = "Salvar produto";
  $("cancel").hidden = true;
  showMsg(formMsg, "");
  renderProducts();
}

function startEdit(p) {
  f.id.value = p.id;
  f.name.value = p.name || "";
  f.description.value = p.description || "";
  f.price.value = p.price ?? "";
  f.salePrice.value = p.salePrice ?? "";
  f.buyUrl.value = p.buyUrl || "";
  f.image.value = p.image || "";
  f.category.value = p.category || "";
  $("form-title").textContent = "Editar produto";
  $("save").textContent = "Salvar alterações";
  $("cancel").hidden = false;
  showMsg(formMsg, "");
  renderProducts();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  f.name.focus();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showMsg(formMsg, "");

  const name = f.name.value.trim();
  const price = Number(f.price.value);
  const saleRaw = f.salePrice.value.trim();
  const sale = saleRaw === "" ? null : Number(saleRaw);
  const buyUrl = safeHttpUrl(f.buyUrl.value);
  const imageRaw = f.image.value.trim();

  if (!name) return showMsg(formMsg, "Informe o nome do produto.");
  if (f.price.value === "" || !Number.isFinite(price) || price <= 0) return showMsg(formMsg, "Informe um preço maior que zero.");
  if (sale !== null && (!Number.isFinite(sale) || sale <= 0 || sale >= price)) return showMsg(formMsg, "O preço com desconto deve ser menor que o preço.");
  if (!buyUrl) return showMsg(formMsg, "Informe um link de compra começando com http:// ou https://.");
  if (imageRaw && !safeHttpUrl(imageRaw)) return showMsg(formMsg, "A URL da imagem deve começar com http:// ou https://.");
  if (!categories.some((c) => c.id === f.category.value)) return showMsg(formMsg, "Escolha uma categoria.");

  const data = {
    name, description: f.description.value.trim(), price, salePrice: sale,
    buyUrl, image: imageRaw, category: f.category.value
  };
  $("save").disabled = true;
  try {
    if (f.id.value) await updateDoc(doc(db, "products", f.id.value), { ...data, updatedAt: serverTimestamp() });
    else await addDoc(collection(db, "products"), { ...data, createdAt: serverTimestamp() });
    resetForm();
    await refreshProducts();
  } catch (err) {
    console.error(err);
    showMsg(formMsg, "Não foi possível salvar. Verifique suas permissões e tente de novo.");
  } finally {
    $("save").disabled = false;
  }
});
$("cancel").addEventListener("click", resetForm);

function renderProducts() {
  const list = $("list");
  list.replaceChildren();
  $("count").textContent = products.length ? `(${products.length})` : "";
  $("list-status").hidden = products.length > 0;
  if (!products.length) $("list-status").textContent = "Nenhum produto cadastrado. Use o formulário para adicionar o primeiro.";

  products.forEach((p) => {
    const thumb = el("div", { className: "thumb" });
    const img = buildImage(p.image, p.name);
    if (img) thumb.append(img);

    const hasSale = Number(p.salePrice) > 0 && Number(p.salePrice) < Number(p.price);
    const meta = hasSale
      ? `${catName(p.category)} • ${formatPrice(p.salePrice)} (de ${formatPrice(p.price)})`
      : `${catName(p.category)} • ${formatPrice(p.price)}`;

    const info = el("div", { className: "info" },
      el("div", { className: "title", text: p.name }),
      el("div", { className: "meta", text: meta })
    );
    const actions = el("div", { className: "actions" },
      el("button", { className: "btn small", text: "Editar", attrs: { type: "button" }, on: { click: () => startEdit(p) } }),
      el("button", { className: "btn small danger", text: "Excluir", attrs: { type: "button" }, on: { click: () => removeProduct(p) } })
    );
    list.append(el("li", { className: "admin-item" + (f.id.value === p.id ? " editing" : "") }, thumb, info, actions));
  });
}

async function removeProduct(p) {
  if (!confirm(`Excluir "${p.name}"? Esta ação não pode ser desfeita.`)) return;
  try {
    await deleteDoc(doc(db, "products", p.id));
    if (f.id.value === p.id) resetForm();
    await refreshProducts();
  } catch (err) {
    console.error(err);
    alert("Não foi possível excluir. Verifique suas permissões.");
  }
}

async function refreshProducts() {
  try {
    products = await loadProducts();
    renderProducts();
    renderCategories();
  } catch (err) {
    console.error(err);
    $("list-status").hidden = false;
    $("list-status").textContent = "Não foi possível carregar os produtos.";
  }
}

// ---------- Categorias ----------
const catMsg = $("cat-msg");

function renderCategories() {
  const list = $("cat-list");
  list.replaceChildren();
  categories.forEach((c) => {
    const used = products.filter((p) => p.category === c.id).length;
    list.append(el("li", { className: "cat-item" },
      el("div", {},
        el("div", { className: "title", text: c.name }),
        el("div", { className: "meta", text: used === 1 ? "1 produto" : `${used} produtos` })
      ),
      el("button", { className: "btn small danger", text: "Excluir", attrs: { type: "button" }, on: { click: () => removeCategory(c, used) } })
    ));
  });
}

async function refreshCategories() {
  categories = await loadCategories();
  if (!categories.length) { // primeira vez: cria as categorias padrão
    for (const [i, c] of DEFAULT_CATEGORIES.entries()) {
      await setDoc(doc(db, "categories", c.id), { name: c.name, order: i + 1 });
    }
    categories = await loadCategories();
  }
  fillCategorySelect();
  renderCategories();
}

$("category-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  showMsg(catMsg, "");
  const name = $("cat-name").value.trim();
  const id = slugify(name);
  if (!name || !id) return showMsg(catMsg, "Digite o nome da categoria.");
  if (categories.some((c) => c.id === id)) return showMsg(catMsg, "Essa categoria já existe.");
  try {
    const order = Date.now(); // sempre depois das existentes
    await setDoc(doc(db, "categories", id), { name, order });
    $("cat-name").value = "";
    await refreshCategories();
  } catch (err) {
    console.error(err);
    showMsg(catMsg, "Não foi possível adicionar. Verifique suas permissões.");
  }
});

async function removeCategory(c, used) {
  showMsg(catMsg, "");
  if (used) return showMsg(catMsg, `“${c.name}” tem ${used} produto(s). Mude esses produtos de categoria antes de excluir.`);
  if (!confirm(`Excluir a categoria "${c.name}"?`)) return;
  try {
    await deleteDoc(doc(db, "categories", c.id));
    await refreshCategories();
  } catch (err) {
    console.error(err);
    showMsg(catMsg, "Não foi possível excluir. Verifique suas permissões.");
  }
}

// ---------- Cores ----------
const colorInputs = { background: $("c-background"), text: $("c-text"), primary: $("c-primary"), accent: $("c-accent") };
const themeWarn = $("theme-warn");

function currentTheme() {
  return normalizeTheme(Object.fromEntries(Object.entries(colorInputs).map(([k, i]) => [k, i.value])));
}

function updatePreview() {
  const t = applyTheme(currentTheme(), $("preview"));
  const warnings = [];
  if (contrast(t.text, t.background) < 4.5) warnings.push("O texto está com pouco contraste em relação ao fundo e pode ficar difícil de ler.");
  if (contrast(t.primary, t.background) < 3) warnings.push("A cor do site está muito parecida com o fundo.");
  if (contrast(t.accent, t.background) < 3) warnings.push("O destaque está muito parecido com o fundo e o preço com desconto pode sumir.");
  themeWarn.replaceChildren(...warnings.map((w) => el("li", { text: w })));
  themeWarn.hidden = warnings.length === 0;
}

function setColorInputs(theme) {
  const t = normalizeTheme(theme);
  Object.entries(colorInputs).forEach(([k, i]) => { i.value = t[k].toLowerCase(); });
  updatePreview();
}

Object.values(colorInputs).forEach((i) => i.addEventListener("input", updatePreview));
$("theme-reset").addEventListener("click", () => { setColorInputs(DEFAULT_THEME); $("theme-msg").textContent = "Cores padrão aplicadas. Clique em Salvar cores para confirmar."; });

$("theme-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("theme-msg").textContent = "Salvando…";
  try {
    await setDoc(doc(db, "settings", "store"), { theme: currentTheme() }, { merge: true });
    $("theme-msg").textContent = "Cores salvas.";
  } catch (err) {
    console.error(err);
    $("theme-msg").textContent = "Não foi possível salvar as cores.";
  }
});

// ---------- Loja e WhatsApp ----------
$("store-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("store-msg");
  const whatsapp = normalizeWhatsapp($("whatsapp").value);
  if (whatsapp === null) { msg.textContent = "WhatsApp inválido. Use o DDD e o número, ex.: (11) 91234-5678."; return; }
  msg.textContent = "Salvando…";
  try {
    await setDoc(doc(db, "settings", "store"), {
      name: $("store").value.trim(),
      whatsapp,
      announcement: $("announcement").value.trim()
    }, { merge: true });
    $("whatsapp").value = whatsapp;
    msg.textContent = "Salvo.";
  } catch (err) {
    console.error(err);
    msg.textContent = "Não foi possível salvar.";
  }
});

// ---------- Início ----------
async function init() {
  try {
    const store = await loadStore();
    $("store").value = store.name || "";
    $("whatsapp").value = store.whatsapp || "";
    $("announcement").value = store.announcement || "";
    setColorInputs(store.theme);
  } catch (err) {
    console.error(err);
    setColorInputs(DEFAULT_THEME);
  }
  try {
    await refreshCategories();
  } catch (err) {
    console.error(err);
    showMsg(formMsg, "Não foi possível carregar as categorias. Publique as regras do Firestore atualizadas (veja o README).");
  }
  await refreshProducts();
}
init();
