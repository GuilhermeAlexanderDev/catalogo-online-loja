export const CATEGORIES = [
  { id: "adega", label: "Adega" },
  { id: "tabacaria", label: "Tabacaria" },
  { id: "distribuidora", label: "Distribuidora" },
  { id: "roupas", label: "Roupas" }
];

export function categoryLabel(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.label : "Outros";
}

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

// Aceita apenas URLs http(s); qualquer outra coisa vira null.
export function safeImageUrl(value) {
  try {
    const u = new URL(String(value || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

// Monta <img> com fallback; retorna null se a URL não for válida.
export function buildImage(url, alt) {
  const safe = safeImageUrl(url);
  if (!safe) return null;
  const img = el("img", { attrs: { src: safe, alt: alt || "", loading: "lazy", referrerpolicy: "no-referrer" } });
  img.addEventListener("error", () => img.remove(), { once: true });
  return img;
}
