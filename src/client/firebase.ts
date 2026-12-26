import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CaptainProfileData } from '../shared/types';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) ?? [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function normalizeLocalhostRedirect(): boolean {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return true;
  }
  return false;
}

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getStandaloneUrlString(): string {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
  return u.toString();
}

export interface SignInResult {
  user: User | null;
  needsExternalBrowser: boolean;
  errorMessage?: string;
}

export async function signInWithGoogle(): Promise<SignInResult> {
  if (normalizeLocalhostRedirect()) {
    return { user: null, needsExternalBrowser: false };
  }
  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user, needsExternalBrowser: false };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    const needsExternal =
      isEmbeddedPreview() ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain';
    return {
      user: null,
      needsExternalBrowser: needsExternal,
      errorMessage: err instanceof Error ? err.message : 'Sign-in cancelled.',
    };
  }
}

export async function signOutCaptain(): Promise<void> {
  await signOut(auth);
}

export function watchAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export async function ensureCaptainProfile(
  user: User,
  captainName: string,
  shipColor: string
): Promise<CaptainProfileData | null> {
  const ref = doc(db, 'captains', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const safeName = (captainName.trim() || user.displayName || 'Captain').slice(0, 32);
      const safeColor = /^#[0-9a-fA-F]{6}$/.test(shipColor) ? shipColor : '#d9483b';
      await setDoc(ref, {
        uid: user.uid,
        captainName: safeName,
        shipColor: safeColor,
        treasuryGold: 0,
        notoriety: 0,
        shipsSunk: 0,
        hullLevel: 1,
        cannonLevel: 1,
        sailLevel: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        captainName: safeName,
        shipColor: safeColor,
        treasuryGold: 0,
        notoriety: 0,
        shipsSunk: 0,
        hullLevel: 1,
        cannonLevel: 1,
        sailLevel: 1,
      };
    }
    const d = snap.data();
    return {
      uid: String(d.uid ?? user.uid),
      captainName: String(d.captainName ?? 'Captain'),
      shipColor: String(d.shipColor ?? '#d9483b'),
      treasuryGold: Number(d.treasuryGold ?? 0),
      notoriety: Number(d.notoriety ?? 0),
      shipsSunk: Number(d.shipsSunk ?? 0),
      hullLevel: Number(d.hullLevel ?? 1),
      cannonLevel: Number(d.cannonLevel ?? 1),
      sailLevel: Number(d.sailLevel ?? 1),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `captains/${user.uid}`);
  }
}

export async function saveCaptainCustomization(
  captainName: string,
  shipColor: string
): Promise<void> {
  let user = auth.currentUser;
  if (!user) {
    const res = await signInWithGoogle();
    user = res.user;
    if (!user) throw new Error(res.errorMessage ?? 'Sign in required.');
  }
  const safeName = captainName.trim().slice(0, 32);
  if (!safeName) throw new Error('Captain name cannot be empty.');
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(shipColor) ? shipColor : '#d9483b';

  const ref = doc(db, 'captains', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await ensureCaptainProfile(user, safeName, safeColor);
      return;
    }
    await updateDoc(ref, {
      captainName: safeName,
      shipColor: safeColor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `captains/${user.uid}`);
  }
}

export function subscribeLeaderboard(
  onUpdate: (entries: CaptainProfileData[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'captains'), orderBy('notoriety', 'desc'), limit(15));
  return onSnapshot(
    q,
    (snap) => {
      const rows: CaptainProfileData[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid ?? docSnap.id),
          captainName: String(d.captainName ?? 'Captain'),
          shipColor: String(d.shipColor ?? '#d9483b'),
          treasuryGold: Number(d.treasuryGold ?? 0),
          notoriety: Number(d.notoriety ?? 0),
          shipsSunk: Number(d.shipsSunk ?? 0),
          hullLevel: Number(d.hullLevel ?? 1),
          cannonLevel: Number(d.cannonLevel ?? 1),
          sailLevel: Number(d.sailLevel ?? 1),
        };
      });
      onUpdate(rows);
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'captains');
    }
  );
}

export interface TavernPostRecord {
  id: string;
  ownerId: string;
  authorName: string;
  message: string;
}

export function subscribeTavernPosts(
  onUpdate: (posts: TavernPostRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'tavern_posts'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const rows: TavernPostRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          authorName: String(d.authorName ?? 'Captain'),
          message: String(d.message ?? ''),
        };
      });
      onUpdate(rows);
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'tavern_posts');
    }
  );
}

export async function createTavernPost(authorName: string, message: string): Promise<void> {
  let user = auth.currentUser;
  if (!user) {
    const res = await signInWithGoogle();
    user = res.user;
    if (!user) throw new Error(res.errorMessage ?? 'Sign in required.');
  }
  const safeMsg = message.trim().slice(0, 240);
  if (!safeMsg) throw new Error('Enter a message first.');
  const safeAuthor = (authorName.trim() || user.displayName || 'Captain').slice(0, 32);

  try {
    await addDoc(collection(db, 'tavern_posts'), {
      ownerId: user.uid,
      authorName: safeAuthor,
      message: safeMsg,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'tavern_posts');
  }
}

export async function removeTavernPost(postId: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Sign in required.');
  try {
    await deleteDoc(doc(db, 'tavern_posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tavern_posts/${postId}`);
  }
}
