import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCrzkt576-KZuJhNd9M5ZXkTLzOjFuzOXQ",
  authDomain: "encendi-o.firebaseapp.com",
  projectId: "encendi-o",
  storageBucket: "encendi-o.firebasestorage.app",
  messagingSenderId: "801569871374",
  appId: "1:801569871374:web:d1eece8e94666522514e5f"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();