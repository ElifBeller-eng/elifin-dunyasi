// Firebase modülleri
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Senin config’in
const firebaseConfig = {
  apiKey: "AIzaSyBq-HTndh4XTimlFt165TWQbL0AeBZ7J7U",
  authDomain: "elifblog-a4392.firebaseapp.com",
  projectId: "elifblog-a4392",
  storageBucket: "elifblog-a4392.appspot.com",
  messagingSenderId: "298021492430",
  appId: "1:298021492430:web:690531ef017580cd1b229f",
  measurementId: "G-LDS4D6SXG2"
};

// Firebase başlat
const app = initializeApp(firebaseConfig);

// Firestore ve Storage başlat
export const db = getFirestore(app);
export const storage = getStorage(app);
