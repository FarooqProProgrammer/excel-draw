import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBHUPmzpv7oi2a2BsdWYIkBFzTsiM8XDGk",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "excel-draw-93956.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "excel-draw-93956",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "excel-draw-93956.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1019790551904",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1019790551904:web:c49303273acd425187cc05",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-ML6WMCB7L1"
};

export const isFirebaseConfigured = true;

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

auth = getAuth(app);
db = getFirestore(app);
storage = getStorage(app);

if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      getAnalytics(app);
    }
  });
}

// Google Auth Provider with Google Drive scope consent
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleProvider.setCustomParameters({
  prompt: 'consent',
  access_type: 'offline',
});

export { app, auth, db, storage };
