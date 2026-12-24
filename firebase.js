
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyCvj915qs9Gbwv612kqB-qhztEnW6ygNMs",
  authDomain: "gamix-e88dd.firebaseapp.com",
  projectId: "gamix-e88dd",
  storageBucket: "gamix-e88dd.firebasestorage.app",
  messagingSenderId: "1094240691747",
  appId: "1:1094240691747:web:91768a6176e4c711317396"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
