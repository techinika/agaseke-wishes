import defaultFirebaseConfig from '../firebase-applet-config.json';

export const serverFirebaseConfig = {
  projectId:
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    defaultFirebaseConfig.projectId,
  apiKey:
    process.env.FIREBASE_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    defaultFirebaseConfig.apiKey,
  firestoreDatabaseId:
    process.env.FIREBASE_DATABASE_ID ||
    process.env.VITE_FIREBASE_DATABASE_ID ||
    defaultFirebaseConfig.firestoreDatabaseId ||
    '(default)',
  authDomain:
    process.env.VITE_FIREBASE_AUTH_DOMAIN ||
    defaultFirebaseConfig.authDomain,
  storageBucket:
    process.env.VITE_FIREBASE_STORAGE_BUCKET ||
    defaultFirebaseConfig.storageBucket,
  messagingSenderId:
    process.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    defaultFirebaseConfig.messagingSenderId,
  appId:
    process.env.VITE_FIREBASE_APP_ID ||
    defaultFirebaseConfig.appId,
  measurementId:
    process.env.VITE_FIREBASE_MEASUREMENT_ID ||
    defaultFirebaseConfig.measurementId,
};
