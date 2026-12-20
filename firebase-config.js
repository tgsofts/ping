import { initializeApp } from "https://gstatic.com";
import { getFirestore } from "https://gstatic.com";

const firebaseConfig = {
  apiKey: "AIzaSyCsRvHUWfOKDAf7dK-ipS8_2PN9kgnrdqQ",
  authDomain: "https://firebaseapp.com",
  projectId: "tgsofts-cataforge",
  storageBucket: "tgsofts-cataforge.firebasestorage.app",
  messagingSenderId: "385982995359",
  appId: "1:385982995359:web:764f0b3eef70de2f09fbaa"
};

// סיסמת המנהל לפתיחת וניהול קבוצות (שנה לסיסמה שלך)
export const ADMIN_PASSWORD = "2175";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
