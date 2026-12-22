import { getApp, getApps, initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

function sanitizeDatabaseUrl(value) {
  if (typeof value !== "string") return "";
  let url = value.trim();

  while (
    (url.startsWith('"') && url.endsWith('"')) ||
    (url.startsWith("'") && url.endsWith("'")) ||
    (url.startsWith("`") && url.endsWith("`"))
  ) {
    url = url.slice(1, -1).trim();
  }

  if (url.startsWith("<") && url.endsWith(">")) {
    url = url.slice(1, -1).trim();
  }

  const markdownMatch = url.match(/\((https:\/\/[^)\s]+)\)/i);
  if (markdownMatch) {
    url = markdownMatch[1];
  }

  const httpsMatch = url.match(/https:\/\/[^\s"'<>\]]+/i);
  if (httpsMatch) {
    url = httpsMatch[0];
  }

  return url.replace(/\/+$/, "");
}

function createDatabase(app, databaseUrl) {
  if (typeof window === "undefined") return null;
  if (!databaseUrl.startsWith("https://")) {
    console.error("HeyDJ Firebase database is inactive because DATABASE_URL is missing or invalid");
    return null;
  }

  try {
    return getDatabase(app);
  } catch (error) {
    console.error("HeyDJ Firebase database failed to initialize", error);
    return null;
  }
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

export const db = createDatabase(app, databaseUrl);

if (typeof window !== "undefined") {
  console.log("HeyDJ Firebase initialized", {
    dbActive: Boolean(db),
    hasDatabaseUrl: Boolean(databaseUrl),
    databaseUrlValid: databaseUrl.startsWith("https://"),
  });
}
