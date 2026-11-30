import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

export interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  databaseURL?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

/**
 * Default Firebase Project configuration for 'ibraat's collection'
 */
export const IBRAATS_COLLECTION_CONFIG: FirebaseAppletConfig = {
  projectId: appletConfig.projectId || 'ibraat-s-collection',
  appId: appletConfig.appId || '1:159423858252:web:72f5a87b28ea81d5ec96e9',
  apiKey: appletConfig.apiKey || 'AIzaSyCFhm7kwGZ_iHUNtZafJ-8m7NKkXK-t7gU',
  authDomain: appletConfig.authDomain || 'ibraat-s-collection.firebaseapp.com',
  storageBucket: appletConfig.storageBucket || 'ibraat-s-collection.firebasestorage.app',
  messagingSenderId: appletConfig.messagingSenderId || '159423858252',
  firestoreDatabaseId: appletConfig.firestoreDatabaseId || '(default)',
};

/**
 * Resolves a safe Firestore database ID for getFirestore().
 * If databaseId is a Realtime Database URL or empty, defaults to '(default)'.
 */
export function resolveFirestoreDbId(databaseId?: string): string {
  if (!databaseId || typeof databaseId !== 'string') return '(default)';
  const trimmed = databaseId.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.includes('/') ||
    trimmed.includes('.firebase') ||
    trimmed === 'ai-studio-ibraatscollectio-e9ca70c5-37f9-409f-aed0-5c6bcf041bc4'
  ) {
    return '(default)';
  }
  return trimmed;
}

// Load active configuration with support for environment variables and custom overrides
function loadActiveConfig(): FirebaseAppletConfig {
  let config: FirebaseAppletConfig = { ...IBRAATS_COLLECTION_CONFIG };

  // 1. Overlay official applet configuration from firebase-applet-config.json
  if (appletConfig && appletConfig.projectId) {
    config = {
      ...config,
      projectId: appletConfig.projectId,
      appId: appletConfig.appId || config.appId,
      apiKey: appletConfig.apiKey || config.apiKey,
      authDomain: appletConfig.authDomain || `${appletConfig.projectId}.firebaseapp.com`,
      storageBucket: appletConfig.storageBucket || `${appletConfig.projectId}.firebasestorage.app`,
      messagingSenderId: appletConfig.messagingSenderId || config.messagingSenderId,
      firestoreDatabaseId: appletConfig.firestoreDatabaseId || config.firestoreDatabaseId,
      oAuthClientId: appletConfig.oAuthClientId || config.oAuthClientId,
    };
  }

  // 2. Check client-side Vite environment variables if provided
  const env = (typeof import.meta !== 'undefined' && import.meta && import.meta.env) ? import.meta.env : undefined;
  const envProjectId = env?.VITE_FIREBASE_PROJECT_ID;
  const envApiKey = env?.VITE_FIREBASE_API_KEY;
  const envAuthDomain = env?.VITE_FIREBASE_AUTH_DOMAIN;
  const envAppId = env?.VITE_FIREBASE_APP_ID;
  const envStorageBucket = env?.VITE_FIREBASE_STORAGE_BUCKET;
  const envDatabaseId = env?.VITE_FIREBASE_DATABASE_ID;

  if (envProjectId) {
    config.projectId = envProjectId;
    config.authDomain = envAuthDomain || `${envProjectId}.firebaseapp.com`;
    config.storageBucket = envStorageBucket || `${envProjectId}.firebasestorage.app`;
  }
  if (envApiKey && !envApiKey.includes('NKKX') && envApiKey !== 'AIzaSyCFhm7kwGZ_iHUNtZafJ-8m7NKKX-t7gGU' && !envApiKey.includes('t7gGU')) {
    config.apiKey = envApiKey;
  }
  if (envAppId) {
    config.appId = envAppId;
    const match = envAppId.match(/^1:(\d+):/);
    if (match) {
      config.messagingSenderId = match[1];
    }
  }
  if (envDatabaseId) {
    config.databaseURL = (typeof envDatabaseId === 'string' && envDatabaseId.startsWith('http')) ? envDatabaseId : config.databaseURL;
    const resolvedDb = resolveFirestoreDbId(envDatabaseId);
    if (resolvedDb && resolvedDb !== '(default)') {
      config.firestoreDatabaseId = resolvedDb;
    }
  }

  // 3. Check local storage overrides (and clean up any stale legacy overrides pointing to excellent-wonder-99v0l or invalid API key)
  try {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ibraats_firebase_config_custom');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed) {
          if (
            parsed.projectId === 'excellent-wonder-99v0l' ||
            parsed.authDomain?.includes('excellent-wonder-99v0l') ||
            parsed.storageBucket?.includes('excellent-wonder-99v0l') ||
            parsed.apiKey?.includes('NKKX') ||
            parsed.apiKey === 'AIzaSyCFhm7kwGZ_iHUNtZafJ-8m7NKKX-t7gGU'
          ) {
            localStorage.removeItem('ibraats_firebase_config_custom');
            localStorage.removeItem('ic_firebase_config_override');
          } else if (parsed.projectId || parsed.apiKey) {
            config = { ...config, ...parsed };
          }
        }
      }
    }
  } catch (e) {
    console.warn('Firebase config override parse note:', e);
  }

  // Guarantee apiKey always uses the verified active key from firebase-applet-config.json
  if (!config.apiKey || config.apiKey.includes('NKKX-t7gGU') || config.apiKey === 'AIzaSyCFhm7kwGZ_iHUNtZafJ-8m7NKKX-t7gGU') {
    config.apiKey = appletConfig.apiKey || 'AIzaSyCFhm7kwGZ_iHUNtZafJ-8m7NKkXK-t7gU';
  }

  return config;
}

export const firebaseConfig = loadActiveConfig();

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

// Use the resolved Firestore Database ID for 'ibraat's collection'
export const db = getFirestore(app, resolveFirestoreDbId(firebaseConfig.firestoreDatabaseId));

// Export Firebase Storage instance for assets and branding with responsive timeouts
export const storage = getStorage(app);
storage.maxUploadRetryTime = 5000;
storage.maxOperationRetryTime = 5000;

/**
 * Parses a raw JavaScript or JSON snippet copied from Firebase Console into a Firebase config object
 */
export function parseFirebaseConfigSnippet(input: string): Partial<FirebaseAppletConfig> | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Try direct JSON parse
  try {
    const jsonParsed = JSON.parse(trimmed);
    if (typeof jsonParsed === 'object' && jsonParsed !== null) {
      return {
        projectId: jsonParsed.projectId || jsonParsed.project_id,
        apiKey: jsonParsed.apiKey || jsonParsed.api_key,
        authDomain: jsonParsed.authDomain || jsonParsed.auth_domain,
        appId: jsonParsed.appId || jsonParsed.app_id,
        storageBucket: jsonParsed.storageBucket || jsonParsed.storage_bucket,
        messagingSenderId: jsonParsed.messagingSenderId || jsonParsed.messaging_sender_id,
        firestoreDatabaseId: jsonParsed.firestoreDatabaseId || jsonParsed.databaseId || '(default)',
      };
    }
  } catch {
    // Continue to regex pattern matching
  }

  // Regex extraction for JS object assignment: apiKey: "...", projectId: "...", etc.
  const extractField = (key: string): string => {
    const match = trimmed.match(new RegExp(`${key}\\s*:\\s*["']([^"']+)["']`, 'i'));
    return match ? match[1].trim() : '';
  };

  const apiKey = extractField('apiKey');
  const projectId = extractField('projectId');
  const authDomain = extractField('authDomain');
  const appId = extractField('appId');
  const storageBucket = extractField('storageBucket');
  const messagingSenderId = extractField('messagingSenderId');

  if (apiKey || projectId) {
    return {
      apiKey: apiKey || undefined,
      projectId: projectId || undefined,
      authDomain: authDomain || (projectId ? `${projectId}.firebaseapp.com` : undefined),
      appId: appId || undefined,
      storageBucket: storageBucket || undefined,
      messagingSenderId: messagingSenderId || undefined,
      firestoreDatabaseId: '(default)',
    };
  }

  return null;
}

export function saveFirebaseConfigOverride(customConfig: Partial<FirebaseAppletConfig>) {
  if (typeof window !== 'undefined') {
    const updated = { ...firebaseConfig, ...customConfig };
    localStorage.setItem('ibraats_firebase_config_custom', JSON.stringify(updated));
    window.location.reload();
  }
}

export function resetFirebaseConfigOverride() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('ibraats_firebase_config_custom');
    window.location.reload();
  }
}

export default app;
