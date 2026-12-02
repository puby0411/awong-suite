/* CWRVC Suite — © AJWONG. All rights reserved. */
// Firebase connection — the only file you normally edit
/* =====================================================================
   1) FIREBASE CONFIG — paste your web-app config here (see FIREBASE_SETUP.md)
   While apiKey still starts with "PASTE_", the app runs in DEMO MODE and
   saves data to this browser only (localStorage).
   ===================================================================== */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDjTl09AzPv3P4GBx1-AlcuKN4_AOim1r4",
  authDomain: "awong-suite.firebaseapp.com",
  projectId: "awong-suite",
  storageBucket: "awong-suite.firebasestorage.app",
  messagingSenderId: "623963058308",
  appId: "1:623963058308:web:377e8bc8a5fbe0c4d412d1"
};
const FIREBASE_ON = !/^PASTE_/.test(FIREBASE_CONFIG.apiKey);
const FB_VER = '10.12.2';
