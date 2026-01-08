import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
  limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const env = window.__FIREBASE_ENV || {};

export const isConfigured = Boolean(env.apiKey && env.projectId && env.authDomain);

if (!isConfigured) {
  console.warn(
    "Firebase config नहीं मिला। firebase-config.example.js को कॉपी करके config.js बनाएँ और अपने Firebase प्रोजेक्ट का कॉन्फ़िग पेस्ट करें।"
  );
}

const firebaseApp = isConfigured
  ? initializeApp({
      apiKey: env.apiKey,
      authDomain: env.authDomain,
      projectId: env.projectId,
      storageBucket: env.storageBucket,
      messagingSenderId: env.messagingSenderId,
      appId: env.appId,
      measurementId: env.measurementId
    })
  : null;

export const db = firebaseApp ? getFirestore(firebaseApp) : null;
export const auth = firebaseApp ? getAuth(firebaseApp) : null;

export const firestore = {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  serverTimestamp
};

export const firebaseAuth = {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
};
