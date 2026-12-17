import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyAB8Sdrp6IlyMhPnAeEzPCHvom4RHIAeZM",
  authDomain: "sarom-88c83.firebaseapp.com",
  projectId: "sarom-88c83",
  storageBucket: "sarom-88c83.firebasestorage.app",
  messagingSenderId: "371276721276",
  appId: "1:371276721276:web:a7fa4e718fcea105c7edf9",
  measurementId: "G-YKECYKLCG3"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
