import { getApp, getApps, initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

function sanitizeDatabaseUrl(value) {
  if (typeof value !== "string") return "";
  let url = value.trim();
  if (
    (url.startsWith('"') && url.endsWith('"')) ||
    (url.startsWith("'") && url.endsWith("'"))
  ) {
    url = url.slice(1, -1).trim();
  }
  return url;
}

const databaseUrl = sanitizeDatabaseUrl(process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL);

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: databaseUrl,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db =
  typeof window !== "undefined" && databaseUrl.startsWith("https://")
    ? getDatabase(app)
    : null;
