import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAyBi96uvaFy-yK_2IBSLIAxUxdl0DxEkI",
  authDomain: "racing-game-19a81.firebaseapp.com",
  projectId: "racing-game-19a81",
  storageBucket: "racing-game-19a81.firebasestorage.app",
  messagingSenderId: "702797204454",
  appId: "1:702797204454:web:9e706987dc94445eb46427",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
