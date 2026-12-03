// Proteção de rota no cliente: melhora a experiência, mas NÃO é a segurança real.
// Quem protege os dados são as regras em firestore.rules.
import { auth } from "./firebase-init.js";
import {
  onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

export function requireAuth() {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      if (!user) {
        location.replace("login.html");
        return;
      }
      document.documentElement.removeAttribute("data-guard"); // mostra a página
      resolve(user);
    });
  });
}

export async function logout() {
  await signOut(auth);
  location.replace("login.html");
}
