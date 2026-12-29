import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { HeroId, OutfitId } from '../game/types';
import { auth, db } from './config';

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
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  score: number;
  highestLevel: number;
  kills: number;
  heroId: HeroId;
  outfitId: OutfitId;
  updatedAt?: Date | null;
}

const LEADERBOARD_COLLECTION = 'leaderboard';
const DISPLAY_NAME_MAX = 24;
const DISPLAY_NAME_MIN = 2;
const DISPLAY_NAME_PATTERN = /[^a-zA-Z0-9_\- .]/g;

const VALID_HERO_IDS = new Set<string>([
  'meerkat',
  'jaguar',
  'fennec',
  'polar_bear',
  'eagle',
  'crocodile',
  'komodo',
  'sea_turtle',
  'panda',
  'night_wolf',
  'crystal_lynx',
  'sky_griffin',
  'eclipse_panther',
  'rudolph',
]);

const VALID_OUTFIT_IDS = new Set<string>([
  'default',
  'grey_hoodie',
  'red_cape',
  'safari',
  'ninja',
  'swamp_cloak',
  'pirate',
  'arctic_coat',
  'volcano_armor',
  'samurai',
  'royal',
  'cloud_robe',
  'cyber_hoodie',
  'golden_fur',
  'shadow_aura',
  'neon_glow',
  'emerald_spirit',
  'lava_king',
  'star_king',
  'street_hoodie',
  'jungle_crown',
  'frost_viking',
  'sky_armor',
  'reef_pirate',
  'magma_scales',
  'bamboo_monk',
  'eclipse_cloak',
]);

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.replace(DISPLAY_NAME_PATTERN, '').replace(/\s+/g, ' ').trim();
  const sliced = cleaned.slice(0, DISPLAY_NAME_MAX).trim();
  if (sliced.length >= DISPLAY_NAME_MIN) return sliced;
  return 'Stokstaart';
}

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export async function signInForLeaderboard(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutLeaderboard(): Promise<void> {
  await signOut(auth);
}

export async function fetchLeaderboard(maxEntries: number = 25): Promise<LeaderboardEntry[]> {
  const safeLimit = clampInt(maxEntries, 1, 50);
  try {
    const q = query(
      collection(db, LEADERBOARD_COLLECTION),
      where('score', '>=', 0),
      orderBy('score', 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
        score: typeof data.score === 'number' ? data.score : 0,
        highestLevel: typeof data.highestLevel === 'number' ? data.highestLevel : 1,
        kills: typeof data.kills === 'number' ? data.kills : 0,
        heroId: VALID_HERO_IDS.has(data.heroId) ? (data.heroId as HeroId) : 'meerkat',
        outfitId: VALID_OUTFIT_IDS.has(data.outfitId) ? (data.outfitId as OutfitId) : 'default',
        updatedAt: ts,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
  }
}

export async function submitLeaderboardEntry(input: {
  displayName: string;
  score: number;
  highestLevel: number;
  kills: number;
  heroId: HeroId;
  outfitId: OutfitId;
}): Promise<{ saved: boolean; entry: LeaderboardEntry }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Je bent niet ingelogd.');
  }

  const uid = user.uid;
  const path = `${LEADERBOARD_COLLECTION}/${uid}`;
  const docRef = doc(db, LEADERBOARD_COLLECTION, uid);

  const sanitized: LeaderboardEntry = {
    uid,
    displayName: sanitizeDisplayName(input.displayName),
    score: clampInt(input.score, 0, 50000000),
    highestLevel: clampInt(input.highestLevel, 1, 130),
    kills: clampInt(input.kills, 0, 100000),
    heroId: VALID_HERO_IDS.has(input.heroId) ? input.heroId : 'meerkat',
    outfitId: VALID_OUTFIT_IDS.has(input.outfitId) ? input.outfitId : 'default',
  };

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
      return { saved: true, entry: sanitized };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const prev = existingSnap.data();
  const prevScore = typeof prev.score === 'number' ? prev.score : 0;
  const prevLevel = typeof prev.highestLevel === 'number' ? prev.highestLevel : 1;
  const prevKills = typeof prev.kills === 'number' ? prev.kills : 0;

  const bestScore = Math.max(prevScore, sanitized.score);
  const bestLevel = Math.max(prevLevel, sanitized.highestLevel);
  const bestKills = Math.max(prevKills, sanitized.kills);

  // Skip no-op write when nothing meaningful changed
  if (
    bestScore === prevScore &&
    bestLevel === prevLevel &&
    bestKills === prevKills &&
    sanitized.displayName === prev.displayName &&
    sanitized.heroId === prev.heroId &&
    sanitized.outfitId === prev.outfitId
  ) {
    return {
      saved: false,
      entry: { ...sanitized, score: bestScore, highestLevel: bestLevel, kills: bestKills },
    };
  }

  try {
    await updateDoc(docRef, {
      displayName: sanitized.displayName,
      score: bestScore,
      highestLevel: bestLevel,
      kills: bestKills,
      heroId: sanitized.heroId,
      outfitId: sanitized.outfitId,
      updatedAt: serverTimestamp(),
    });
    return {
      saved: true,
      entry: { ...sanitized, score: bestScore, highestLevel: bestLevel, kills: bestKills },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMyLeaderboardEntry(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `${LEADERBOARD_COLLECTION}/${user.uid}`;
  try {
    await deleteDoc(doc(db, LEADERBOARD_COLLECTION, user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== SURVIVAL TIME LEADERBOARD ====================

export interface SurvivalEntry {
  uid: string;
  displayName: string;
  survivalSeconds: number;
  wave: number;
  kills: number;
  heroId: HeroId;
  outfitId: OutfitId;
  updatedAt?: Date | null;
}

const SURVIVAL_COLLECTION = 'survivalLeaderboard';

export function formatSurvivalTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export async function fetchSurvivalLeaderboard(maxEntries: number = 25): Promise<SurvivalEntry[]> {
  const safeLimit = clampInt(maxEntries, 1, 50);
  try {
    const q = query(
      collection(db, SURVIVAL_COLLECTION),
      where('survivalSeconds', '>=', 0),
      orderBy('survivalSeconds', 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
        survivalSeconds: typeof data.survivalSeconds === 'number' ? data.survivalSeconds : 0,
        wave: typeof data.wave === 'number' ? data.wave : 1,
        kills: typeof data.kills === 'number' ? data.kills : 0,
        heroId: VALID_HERO_IDS.has(data.heroId) ? (data.heroId as HeroId) : 'meerkat',
        outfitId: VALID_OUTFIT_IDS.has(data.outfitId) ? (data.outfitId as OutfitId) : 'default',
        updatedAt: ts,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SURVIVAL_COLLECTION);
  }
}

export async function submitSurvivalEntry(input: {
  displayName: string;
  survivalSeconds: number;
  wave: number;
  kills: number;
  heroId: HeroId;
  outfitId: OutfitId;
}): Promise<{ saved: boolean; entry: SurvivalEntry }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Je bent niet ingelogd.');
  }
  const uid = user.uid;
  const path = `${SURVIVAL_COLLECTION}/${uid}`;
  const docRef = doc(db, SURVIVAL_COLLECTION, uid);

  const sanitized: SurvivalEntry = {
    uid,
    displayName: sanitizeDisplayName(input.displayName),
    survivalSeconds: clampInt(input.survivalSeconds, 0, 86400),
    wave: clampInt(input.wave, 1, 999),
    kills: clampInt(input.kills, 0, 100000),
    heroId: VALID_HERO_IDS.has(input.heroId) ? input.heroId : 'meerkat',
    outfitId: VALID_OUTFIT_IDS.has(input.outfitId) ? input.outfitId : 'default',
  };

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
      return { saved: true, entry: sanitized };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const prev = existingSnap.data();
  const prevSec = typeof prev.survivalSeconds === 'number' ? prev.survivalSeconds : 0;
  const prevWave = typeof prev.wave === 'number' ? prev.wave : 1;
  const prevKills = typeof prev.kills === 'number' ? prev.kills : 0;

  const bestSec = Math.max(prevSec, sanitized.survivalSeconds);
  const bestWave = Math.max(prevWave, sanitized.wave);
  const bestKills = Math.max(prevKills, sanitized.kills);

  if (
    bestSec === prevSec &&
    bestWave === prevWave &&
    bestKills === prevKills &&
    sanitized.displayName === prev.displayName &&
    sanitized.heroId === prev.heroId &&
    sanitized.outfitId === prev.outfitId
  ) {
    return {
      saved: false,
      entry: { ...sanitized, survivalSeconds: bestSec, wave: bestWave, kills: bestKills },
    };
  }

  try {
    await updateDoc(docRef, {
      displayName: sanitized.displayName,
      survivalSeconds: bestSec,
      wave: bestWave,
      kills: bestKills,
      heroId: sanitized.heroId,
      outfitId: sanitized.outfitId,
      updatedAt: serverTimestamp(),
    });
    return {
      saved: true,
      entry: { ...sanitized, survivalSeconds: bestSec, wave: bestWave, kills: bestKills },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMySurvivalEntry(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `${SURVIVAL_COLLECTION}/${user.uid}`;
  try {
    await deleteDoc(doc(db, SURVIVAL_COLLECTION, user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
