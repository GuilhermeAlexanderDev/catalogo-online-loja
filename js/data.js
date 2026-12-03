import { db } from "./firebase-init.js";
import {
  collection, getDocs, getDoc, doc, query, orderBy
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// settings/store: { name, announcement, whatsapp, theme: { background, text, primary, accent } }
export async function loadStore() {
  const snap = await getDoc(doc(db, "settings", "store"));
  return snap.exists() ? snap.data() : {};
}

// categories/{id}: { name, order }
export async function loadCategories() {
  const snap = await getDocs(query(collection(db, "categories"), orderBy("order")));
  return snap.docs.map((d) => ({ id: d.id, name: d.data().name }));
}

export async function loadProducts() {
  const snap = await getDocs(query(collection(db, "products"), orderBy("name")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
