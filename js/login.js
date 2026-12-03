import { auth } from "./firebase-init.js";
import {
  signInWithEmailAndPassword, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

const form = document.getElementById("login-form");
const emailEl = document.getElementById("email");
const passEl = document.getElementById("password");
const errorEl = document.getElementById("error");
const submitEl = document.getElementById("submit");

const MESSAGES = {
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/invalid-email": "Digite um e-mail válido.",
  "auth/user-disabled": "Esta conta está desativada.",
  "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
  "auth/network-request-failed": "Sem conexão. Verifique sua internet."
};

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

// Se já estiver logado, vai direto para o painel.
const unsub = onAuthStateChanged(auth, (user) => {
  unsub();
  if (user) location.replace("admin.html");
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");
  const email = emailEl.value.trim();
  const password = passEl.value;
  if (!email || !password) return showError("Preencha e-mail e senha.");

  submitEl.disabled = true;
  submitEl.textContent = "Entrando…";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    location.replace("admin.html");
  } catch (err) {
    showError(MESSAGES[err.code] || "Não foi possível entrar. Tente novamente.");
    submitEl.disabled = false;
    submitEl.textContent = "Entrar";
  }
});
