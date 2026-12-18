
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyC8FyFrpURwP7PvbHASnKrcQdWJRSslmXY",
    authDomain: "califnco-ecommerce-7cdb7.firebaseapp.com",
    projectId: "califnco-ecommerce-7cdb7",
    storageBucket: "califnco-ecommerce-7cdb7.firebasestorage.app",
    messagingSenderId: "924067448153",
    appId: "1:924067448153:web:90e14906cfaf317995b848"
  };

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
