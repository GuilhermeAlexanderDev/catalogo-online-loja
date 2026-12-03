// Tema da loja: 4 cores definidas pelo usuário (padrão: preto e branco).
// As demais cores (texto secundário, linhas, texto sobre botões) são calculadas.
export const DEFAULT_THEME = {
  background: "#FFFFFF", // fundo
  text: "#000000",       // texto
  primary: "#000000",    // cor do site: cabeçalho, botões, abas
  accent: "#000000"      // destaque: preço promocional e selo de desconto
};

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v) => typeof v === "string" && HEX.test(v);

export function normalizeTheme(raw) {
  const t = { ...DEFAULT_THEME };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(t)) if (isHex(raw[k])) t[k] = raw[k].toUpperCase();
  }
  return t;
}

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v * t + B[i] * (1 - t))); };

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const onColor = (bg) => (contrast(bg, "#FFFFFF") >= contrast(bg, "#000000") ? "#FFFFFF" : "#000000");

export function applyTheme(raw, target = document.documentElement) {
  const t = normalizeTheme(raw);
  const s = target.style;
  s.setProperty("--bg", t.background);
  s.setProperty("--text", t.text);
  s.setProperty("--primary", t.primary);
  s.setProperty("--accent", t.accent);
  s.setProperty("--muted", mix(t.text, t.background, 0.62));
  s.setProperty("--line", mix(t.text, t.background, 0.14));
  s.setProperty("--surface", mix(t.text, t.background, 0.05));
  s.setProperty("--on-primary", onColor(t.primary));
  s.setProperty("--on-accent", onColor(t.accent));
  return t;
}

// Cache local só para evitar "piscar" o tema padrão antes do Firestore responder.
const KEY = "catalogo:theme";
export function applyCachedTheme() {
  try { const raw = localStorage.getItem(KEY); if (raw) applyTheme(JSON.parse(raw)); } catch { /* ignora */ }
}
export function cacheTheme(t) {
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* ignora */ }
}
