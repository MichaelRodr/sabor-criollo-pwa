/**
 * Firebase Web Auth Adapter (Optional Live Google OAuth + Email/Password)
 *
 * By default the PWA runs in Local MVP Mode so every feature (registration,
 * Google demo sign-in, admin user management, dashboard) works immediately.
 *
 * When a Firebase Web App config is saved via Admin Dashboard -> Google / Firebase
 * (or placed directly in DEFAULT_FIREBASE_CONFIG below), live Firebase Auth
 * is initialized dynamically using the official modular CDN SDK.
 */

export const FIREBASE_STORAGE_KEY = 'sc_firebase_config';

export const DEFAULT_FIREBASE_CONFIG = null;
/*
Example:
export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};
*/

const FIREBASE_SDK_VERSION = '11.1.0';

let cachedApp = null;
let cachedAuth = null;
let cachedMod = null;

export function getSavedFirebaseConfig() {
  if (DEFAULT_FIREBASE_CONFIG && DEFAULT_FIREBASE_CONFIG.apiKey) {
    return DEFAULT_FIREBASE_CONFIG;
  }
  try {
    const raw = localStorage.getItem(FIREBASE_STORAGE_KEY);
    if (!raw) return null;
    const cfg = JSON.parse(raw);
    if (cfg && cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId) {
      return cfg;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveFirebaseConfig(cfg) {
  localStorage.setItem(FIREBASE_STORAGE_KEY, JSON.stringify(cfg));
  cachedApp = null;
  cachedAuth = null;
  cachedMod = null;
}

export function clearFirebaseConfig() {
  localStorage.removeItem(FIREBASE_STORAGE_KEY);
  cachedApp = null;
  cachedAuth = null;
  cachedMod = null;
}

export function isFirebaseConfigured() {
  return Boolean(getSavedFirebaseConfig());
}

export async function getFirebaseAuthClient() {
  const cfg = getSavedFirebaseConfig();
  if (!cfg) return null;
  if (cachedAuth && cachedMod) return { auth: cachedAuth, mod: cachedMod };

  const [{ initializeApp, getApps }, authMod] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-auth.js`)
  ]);

  const existing = getApps().find((a) => a.name === 'sabor-criollo-app');
  cachedApp = existing || initializeApp(cfg, 'sabor-criollo-app');
  cachedAuth = authMod.getAuth(cachedApp);
  cachedMod = authMod;
  return { auth: cachedAuth, mod: cachedMod };
}

export async function signInWithLiveGoogle() {
  const client = await getFirebaseAuthClient();
  if (!client) throw new Error('FIREBASE_NOT_CONFIGURED');
  const provider = new client.mod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await client.mod.signInWithPopup(client.auth, provider);
  return {
    uid: cred.user.uid,
    name: cred.user.displayName || cred.user.email.split('@')[0],
    email: cred.user.email,
    photoURL: cred.user.photoURL || '',
    provider: 'google'
  };
}

export async function signOutLiveFirebase() {
  const client = await getFirebaseAuthClient();
  if (client) {
    try {
      await client.mod.signOut(client.auth);
    } catch {
      // Ignore signout error on uninitialized session
    }
  }
}
