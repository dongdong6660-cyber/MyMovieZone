import { initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyA9tlfQDNZ5qQAQrmi2Cv8poxMcPW8MLeI",
    authDomain: "mymoviezone-789c5.firebaseapp.com",
    projectId: "mymoviezone-789c5",
    storageBucket: "mymoviezone-789c5.firebasestorage.app",
    messagingSenderId: "413509898923",
    appId: "1:413509898923:web:57c1f9f8dff05a99019dee",
    measurementId: "G-4FT9QK5EB9"
  };

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export { app, firebaseConfig, initializeApp, getAuth };