import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import type { SaveData } from './game/constants.ts';

// User-provided Firebase configuration (GAMURA Carom Board - gamuracarom)
// Can also be overridden via VITE_FIREBASE_* environment variables on Vercel.
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBPf1gOM29w9mVccKjXG9iplFOlz0uHzN8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'gamuracarom.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gamuracarom',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'gamuracarom.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '132703807507',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:132703807507:web:d3eef2cfbd36721d77b7e6',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-0HTPRHTZ2N',
};

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let analyticsInstance: Analytics | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === 'undefined') return null;
  if (appInstance) return appInstance;
  try {
    appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
    return appInstance;
  } catch (err) {
    console.warn('Firebase init failed:', err);
    return null;
  }
}

export function getFirebaseAuth(): Auth | null {
  if (authInstance) return authInstance;
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    authInstance = getAuth(app);
    authInstance.useDeviceLanguage();
    return authInstance;
  } catch (err) {
    console.warn('Firebase Auth init failed:', err);
    return null;
  }
}

export function getFirebaseDb(): Firestore | null {
  if (dbInstance) return dbInstance;
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    dbInstance = getFirestore(app);
    return dbInstance;
  } catch (err) {
    console.warn('Firestore init failed:', err);
    return null;
  }
}

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  if (analyticsInstance) return analyticsInstance;
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    const supported = await isAnalyticsSupported();
    if (supported) {
      analyticsInstance = getAnalytics(app);
      return analyticsInstance;
    }
  } catch {
    // Analytics is optional (may be blocked by privacy extensions or sandbox iframes)
  }
  return null;
}

export function subscribeToAuth(cb: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogleFirebase(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw Object.assign(new Error('Firebase Auth is unavailable.'), {
      code: 'auth/unavailable',
    });
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // ignore sign-out errors
  }
}

export type CloudSaveSubset = Pick<
  SaveData,
  | 'coins'
  | 'striker'
  | 'puck'
  | 'board'
  | 'own'
  | 'ownP'
  | 'ownB'
  | 'up'
  | 'chests'
  | 'gold'
  | 'spin'
  | 'daily'
  | 'streak'
  | 'xp'
  | 'name'
  | 'color'
  | 'lang'
  | 'hist'
  | 'bot'
  | 'career'
  | 'acc'
  | 'st'
  | 'set'
  | 'gems'
  | 'tickets'
  | 'cp'
  | 'goal'
  | 'goalClaimed'
  | 'royalDay'
  | 'royalClaimed'
  | 'jackpotFree'
>;

export function extractCloudSave(save: SaveData): CloudSaveSubset {
  return {
    coins: save.coins,
    striker: save.striker,
    puck: save.puck,
    board: save.board,
    own: save.own,
    ownP: save.ownP,
    ownB: save.ownB,
    up: save.up,
    chests: save.chests,
    gold: save.gold,
    spin: save.spin,
    daily: save.daily,
    streak: save.streak,
    xp: save.xp,
    name: save.name,
    color: save.color,
    lang: save.lang,
    hist: save.hist,
    bot: save.bot,
    career: save.career,
    acc: save.acc,
    st: save.st,
    set: save.set,
    gems: save.gems,
    tickets: save.tickets,
    cp: save.cp,
    goal: save.goal,
    goalClaimed: save.goalClaimed,
    royalDay: save.royalDay,
    royalClaimed: save.royalClaimed,
    jackpotFree: save.jackpotFree,
  };
}

export async function loadCloudProgress(uid: string): Promise<Partial<CloudSaveSubset> | null> {
  const db = getFirebaseDb();
  if (!db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as Partial<CloudSaveSubset>;
  } catch {
    // Firestore may not be enabled or rules may block access; fail silently so localStorage remains seamless
    return null;
  }
}

export async function saveCloudProgress(uid: string, save: SaveData): Promise<boolean> {
  const db = getFirebaseDb();
  if (!db || !uid) return false;
  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        ...extractCloudSave(save),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export function getFirebaseAuthErrorMessage(code: string): string {
  const messages: Record<string, string> = {
    'auth/popup-blocked':
      'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
    'auth/unauthorized-domain':
      'This domain is not yet added in Firebase Console → Authentication → Settings → Authorized domains.',
    'auth/operation-not-allowed':
      'Please turn on the Google sign-in provider in Firebase Console → Authentication → Sign-in method.',
    'auth/network-request-failed': 'No internet connection. Please check your connection and try again.',
    'auth/invalid-api-key': 'Firebase API key is invalid. Please check your configuration.',
    'auth/unavailable': 'Google sign-in is temporarily unavailable. Please try again later.',
  };
  return messages[code] || `Sign-in failed (${code || 'unknown error'}).`;
}

// Initialize app & analytics safely on load
if (typeof window !== 'undefined') {
  getFirebaseApp();
  void initFirebaseAnalytics();
}
