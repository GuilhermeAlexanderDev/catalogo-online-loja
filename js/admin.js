import { requireAuth, logout } from "./guard.js";
import { db } from "./firebase-init.js";
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, setDoc, getDoc,
  doc, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { CATEGORIES, categoryLabel, el, formatPrice, buildImage, safeImageUrl } from "./utils.js";

await requireAuth();

const $ = (id) => document.getElementById(id);
const form = $("product-form");
const fields = {
  id: $("product-id"), name: $("name"), description: $("description"),
  price: $("price"), image: $("image"), category: $("category")
};
const formTitle = $("form-title");
const formMsg = $("form-msg");
const saveBtn = $("save");
const cancelBtn = $("cancel");
const listEl = $("list");
const listStatus = $("list-status");
const countEl = $("count");

let products = [];

function showFormMsg(message) {
  formMsg.textContent = message;
  formMsg.hidden = !message;
}

// ---------- Formulário ----------
CATEGORIES.forEach((c) => fields.category.append(el("option", { text: c.label, attrs: { value: c.id } })));

function resetForm() {
  form.reset();
  fields.id.value = "";
  formTitle.textContent = "Novo produto";
  saveBtn.textContent = "Salvar produto";
  cancelBtn.hidden = true;
  showFormMsg("");
  renderList();
}

function startEdit(p) {
  fields.id.value = p.id;
  fields.name.value = p.name || "";
  fields.description.value = p.description || "";
  fields.price.value = p.price ?? "";
  fields.image.value = p.image || "";
  fields.category.value = p.category || CATEGORIES[0].id;
  formTitle.textContent = "Editar produto";
  saveBtn.textContent = "Salvar alterações";
  cancelBtn.hidden = false;
  showFormMsg("");
  renderList();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  fields.name.focus();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showFormMsg("");

  const name = fields.name.value.trim();
  const description = fields.description.value.trim();
  const price = Number(fields.price.value);
  const imageRaw = fields.image.value.trim();
  const category = fields.category.value;

  if (!name) return showFormMsg("Informe o nome do produto.");
  if (fields.price.value === "" || !Number.isFinite(price) || price < 0) return showFormMsg("Informe um preço válido.");
  if (imageRaw && !safeImageUrl(imageRaw)) return showFormMsg("A URL da imagem deve começar com http:// ou https://.");
  if (!CATEGORIES.some((c) => c.id === category)) return showFormMsg("Escolha uma categoria.");

  const data = { name, description, price, image: imageRaw, category };
  saveBtn.disabled = true;
  try {
    if (fields.id.value) {
      await updateDoc(doc(db, "products", fields.id.value), { ...data, updatedAt: serverTimestamp() });
    } else {
      await addDoc(collection(db, "products"), { ...data, createdAt: serverTimestamp() });
    }
    resetForm();
    await loadProducts();
  } catch (err) {
    console.error(err);
    showFormMsg("Não foi possível salvar. Verifique suas permissões e tente de novo.");
  } finally {
    saveBtn.disabled = false;
  }
});

cancelBtn.addEventListener("click", resetForm);

// ---------- Lista ----------
function renderList() {
  listEl.replaceChildren();
  countEl.textContent = products.length ? `(${products.length})` : "";
  listStatus.hidden = products.length > 0;
  if (!products.length) listStatus.textContent = "Nenhum produto cadastrado. Use o formulário para adicionar o primeiro.";

  products.forEach((p) => {
    const thumb = el("div", { className: "thumb" });
    const img = buildImage(p.image, p.name);
    if (img) thumb.append(img);

    const info = el("div", { className: "info" },
      el("div", { className: "title", text: p.name }),
      el("div", { className: "meta", text: `${categoryLabel(p.category)} • ${formatPrice(p.price)}` })
    );

    const actions = el("div", { className: "actions" },
      el("button", { className: "btn small", text: "Editar", attrs: { type: "button" }, on: { click: () => startEdit(p) } }),
      el("button", { className: "btn small danger", text: "Excluir", attrs: { type: "button" }, on: { click: () => removeProduct(p) } })
    );

    const item = el("li", { className: "admin-item" + (fields.id.value === p.id ? " editing" : "") }, thumb, info, actions);
    listEl.append(item);
  });
}

async function removeProduct(p) {
  if (!confirm(`Excluir "${p.name}"? Esta ação não pode ser desfeita.`)) return;
  try {
    await deleteDoc(doc(db, "products", p.id));
    if (fields.id.value === p.id) resetForm();
    await loadProducts();
  } catch (err) {
    console.error(err);
    alert("Não foi possível excluir. Verifique suas permissões.");
  }
}

async function loadProducts() {
  listStatus.hidden = false;
  listStatus.textContent = "Carregando…";
  try {
    const snap = await getDocs(query(collection(db, "products"), orderBy("name")));
    products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderList();
  } catch (err) {
    console.error(err);
    listStatus.textContent = "Não foi possível carregar os produtos.";
  }
}

// ---------- Nome da loja ----------
const settingsForm = $("settings-form");
const storeInput = $("store");
const settingsMsg = $("settings-msg");

async function loadSettings() {
  try {
    const snap = await getDoc(doc(db, "settings", "store"));
    if (snap.exists()) storeInput.value = snap.data().name || "";
  } catch { /* campo fica vazio */ }
}

settingsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  settingsMsg.textContent = "Salvando…";
  try {
    await setDoc(doc(db, "settings", "store"), { name: storeInput.value.trim() });
    settingsMsg.textContent = "Nome salvo.";
  } catch (err) {
    console.error(err);
    settingsMsg.textContent = "Não foi possível salvar o nome.";
  }
});

$("logout").addEventListener("click", logout);

loadSettings();
loadProducts();
