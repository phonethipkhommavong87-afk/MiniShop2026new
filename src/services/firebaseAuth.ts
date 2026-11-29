import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/gmail.send',
];

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);

// Workspace OAuth provider (Sheets + Gmail scopes for Admin Workspace integration)
const workspaceProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => workspaceProvider.addScope(scope));
workspaceProvider.setCustomParameters({
  prompt: 'consent',
});

// Lightweight Customer/Account Google Sign-In provider for cross-device Firebase Firestore sync
const customerGoogleProvider = new GoogleAuthProvider();
customerGoogleProvider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
// Strictly cache OAuth access token in memory only (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const observeFirebaseAuth = (
  callback: (user: User | null) => void
): (() => void) => {
  return onAuthStateChanged(auth, callback);
};

function formatGoogleAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';

  if (code === 'auth/unauthorized-domain') {
    return new Error(
      `ໂດເມນນີ້ (${host}) ຍັງບໍ່ໄດ້ເພີ່ມໃນ Firebase Authentication → Settings → Authorized domains — ກະລຸນາເພີ່ມ "${host}" ໃນ Firebase Console ແລ້ວລອງໃໝ່`
    );
  }
  if (code === 'auth/popup-blocked') {
    return new Error(
      'ບຣາວເຊີບລັອກໜ້າຕ່າງປັອບອັບ Google Sign-In ກະລຸນາກົດອະນຸຍາດປັອບອັບ (Allow Pop-ups) ແລ້ວລອງອີກຄັ້ງ'
    );
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('ຍົກເລີກການເຂົ້າສູ່ລະບົບ Google ແລ້ວ ກະລຸນາກົດລອງໃໝ່ອີກຄັ້ງ');
  }
  if (err instanceof Error) return err;
  return new Error('ບໍ່ສາມາດເຂົ້າສູ່ລະບົບ Google ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
}

export const googleCustomerSignIn = async (): Promise<User> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, customerGoogleProvider);
    return result.user;
  } catch (err) {
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, workspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ບໍ່ສາມາດຮັບສິດເຂົ້າເຖິງ Google Workspace ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const logoutGoogle = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};
