// js/firebase-config.js
// CDN-compatible Firebase config

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";

// Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyCLw6wZy8IC7OhakCfgrTu50egZXlK3coE",
    authDomain: "recipeplannerpwa.firebaseapp.com",
    projectId: "recipeplannerpwa",
    storageBucket: "recipeplannerpwa.firebasestorage.app",
    messagingSenderId: "692146431101",
    appId: "1:692146431101:web:85dbb3501bb8c029f37d14"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
