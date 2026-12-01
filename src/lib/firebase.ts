import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Configuration publique du projet Firebase (non secrète : l'accès est protégé
// par la connexion Google et les règles Firestore).
const firebaseConfig = {
  apiKey: "AIzaSyBRV1fJ3VkXSWEuvylxLE95pJ_rbp353g8",
  authDomain: "cpc-compte-depenses.firebaseapp.com",
  projectId: "cpc-compte-depenses",
  storageBucket: "cpc-compte-depenses.firebasestorage.app",
  messagingSenderId: "473828361690",
  appId: "1:473828361690:web:7369b00729b35a56d22ce3",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
// Cache hors ligne : l'app fonctionne sans réseau et se synchronise au retour.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
