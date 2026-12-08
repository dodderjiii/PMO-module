// firebase-config.js
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    updatePassword,
    sendPasswordResetEmail,
    signOut
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    getDoc, 
    setDoc, 
    updateDoc, 
    collection, 
    getDocs, 
    query, 
    where 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCPxzyffxhBZYeNk6F7msD4DCtvbP3T9Dc",
    authDomain: "fir-demo-15121.firebaseapp.com",
    projectId: "fir-demo-15121",
    storageBucket: "fir-demo-15121.firebasestorage.app",
    messagingSenderId: "520577491880",
    appId: "1:520577491880:web:c3754c834e2bd1915bb39d",
    measurementId: "G-22124R1JR9"
};

console.log("Firebase Project:", firebaseConfig.projectId);
console.log("Firebase Auth Domain:", firebaseConfig.authDomain);
console.log("Firebase API Key:", firebaseConfig.apiKey);

// Initialize Primary App
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Secondary App Function for PMO Creating Users
export async function createSecondaryUser(email, password) {
    let secondaryApp;
    if (!getApps().some(a => a.name === "SecondaryApp")) {
        secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
    } else {
        secondaryApp = getApps().find(a => a.name === "SecondaryApp");
    }
    const secondaryAuth = getAuth(secondaryApp);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    await signOut(secondaryAuth);
    return cred;
}

// Export All Firebase Functions Needed across Project
export { 
    auth, 
    db, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    updatePassword,
    sendPasswordResetEmail,
    doc, 
    getDoc, 
    setDoc, 
    updateDoc, 
    collection, 
    getDocs, 
    query, 
    where 
};