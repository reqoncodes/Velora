// ============================================
// FIREBASE CONFIGURATION & INITIALIZATION
// ============================================
// SINGLE SOURCE OF TRUTH - Firebase initialized ONCE here
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// ============================================
// FIREBASE CONFIGURATION
// ============================================
// STEP 1: Go to https://console.firebase.google.com/
// STEP 2: Create a new project (or select existing)
// STEP 3: Enable Firestore Database (Start in test mode)
// STEP 4: Go to Project Settings > Your apps > Web app
// STEP 5: Copy the firebaseConfig object and paste it below
// 
// Quick Guide: See FIREBASE_QUICK_START.md for detailed instructions
// ============================================

const firebaseConfig = {
    apiKey: "YOUR_API_KEY",                    // ← Replace with your API key
    authDomain: "YOUR_PROJECT.firebaseapp.com", // ← Replace with your auth domain
    projectId: "YOUR_PROJECT_ID",              // ← Replace with your project ID
    storageBucket: "YOUR_PROJECT.appspot.com",  // ← Replace with your storage bucket
    messagingSenderId: "XXXX",                  // ← Replace with your sender ID
    appId: "XXXX"                               // ← Replace with your app ID
};

// Check if Firebase config is actually set (not placeholder values)
const isFirebaseConfigured = firebaseConfig.projectId !== "YOUR_PROJECT_ID" && 
                             firebaseConfig.apiKey !== "YOUR_API_KEY";

// Initialize ONCE (only if configured)
let app = null;
let db = null;

if (isFirebaseConfigured) {
    try {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        console.log("🔥 Firebase initialized once");
    } catch (error) {
        console.warn("Firebase initialization failed:", error);
        console.log("Continuing with localStorage only");
    }
} else {
    console.warn("⚠️ Firebase config not set - using localStorage only");
    console.log("To enable Firebase, update js/firebase.js with your project credentials");
}

export { app, db };
export const firebaseReady = isFirebaseConfigured && db !== null;

