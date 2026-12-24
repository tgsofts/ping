import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCsRvHUWfOKDAf7dK-ipS8_2PN9kgnrdqQ",
  authDomain: "tgsofts-cataforge.firebaseapp.com",
  projectId: "tgsofts-cataforge",
  storageBucket: "tgsofts-cataforge.firebasestorage.app",
  messagingSenderId: "385982995359",
  appId: "1:385982995359:web:764f0b3eef70de2f09fbaa"
};

// סיסמת המנהל לפתיחת וניהול קבוצות
export const ADMIN_PASSWORD = "1234";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
};
