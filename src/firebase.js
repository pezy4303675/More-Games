import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDbiHiwceuMS6x0zybmYMVL_Do7h4IYTuE",
  authDomain: "gameslint.firebaseapp.com",
  projectId: "gameslint",
  storageBucket: "gameslint.firebasestorage.app",
  messagingSenderId: "103155088844",
  appId: "1:103155088844:web:d9d31d4eefacbdfe5e7169",
  measurementId: "G-Q2LVWV74BR"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const googleAuthConfig = {
  apiKey: "AIzaSyDQhTZ81UGeJ1KJYmR4N_G48z41x2YL28I",
  authDomain: "moregames-8e707.firebaseapp.com",
  projectId: "moregames-8e707",
  storageBucket: "moregames-8e707.firebasestorage.app",
  messagingSenderId: "743362961369",
  appId: "1:743362961369:web:9aff13c00af4f7534cc3c8",
  measurementId: "G-30M17H0E4V"
};

const googleAuthApp = initializeApp(googleAuthConfig, 'google-auth');
export const googleAuth = getAuth(googleAuthApp);
export const progressDb = getFirestore(googleAuthApp);
export default app;
