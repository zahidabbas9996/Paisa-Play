
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyCTtUC4t6L8pcSlGc_Zyxi9v3e-fvu7ltY",
  authDomain: "paisa-play-7cc1e.firebaseapp.com",
  projectId: "paisa-play-7cc1e",
  storageBucket: "paisa-play-7cc1e.firebasestorage.app",
  messagingSenderId: "81188327738",
  appId: "1:81188327738:web:f25508b3eb8dff1da88003",
  measurementId: "G-431QL1SQ0Z"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
