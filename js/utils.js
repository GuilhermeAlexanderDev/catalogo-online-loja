// Categorias iniciais. Usadas para popular o Firestore na 1ª visita ao painel
// e como alternativa no catálogo enquanto a coleção "categories" estiver vazia.
export const DEFAULT_CATEGORIES = [
  //{ id: "adega", name: "Adega" },
  //{ id: "tabacaria", name: "Tabacaria" },
  //{ id: "distribuidora", name: "Distribuidora" },
  //{ id: "roupas", name: "Roupas" },
  { id: "outras", name: "Outras" }
];

// Cria elementos sem innerHTML. Todo texto entra via textContent.
export function el(tag, { className, text, attrs, on } = {}, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (on) for (const [evt, fn] of Object.entries(on)) node.addEventListener(evt, fn);
  for (const child of children) if (child) node.append(child);
  return node;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export function formatPrice(value) {
  const n = Number(value);
  return Number.isFinite(n) ? brl.format(n) : "—";
}

// Aceita apenas URLs http(s); qualquer outra coisa (javascript:, data:…) vira null.
export function safeHttpUrl(value) {
  try {
    const u = new URL(String(value || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

export function buildImage(url, alt) {
  const safe = safeHttpUrl(url);
  if (!safe) return null;
  const img = el("img", { attrs: { src: safe, alt: alt || "", loading: "lazy", referrerpolicy: "no-referrer" } });
  img.addEventListener("error", () => img.remove(), { once: true });
  return img;
}

export function discountPercent(price, sale) {
  const p = Number(price), s = Number(sale);
  if (!(p > 0) || !(s > 0) || s >= p) return 0;
  return Math.max(1, Math.round((1 - s / p) * 100));
}

export const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function slugify(name) {
  return norm(name).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

// "" = vazio; null = inválido; senão só dígitos com DDI (ex.: 5511912345678 && 55XXXXXXXXXXX).
export function normalizeWhatsapp(input) {
  let d = String(input || "").replace(/\D/g, "").replace(/^0+/, "");
  if (!d) return "";
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.length >= 12 && d.length <= 15 ? d : null;
}

export function whatsappLink(digits, message) {
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
