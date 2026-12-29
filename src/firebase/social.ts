import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  AvatarIconId,
  ClubCoopPlayer,
  HeroId,
  MapId,
  OutfitId,
  ShowdownPlayerState,
} from '../game/types';
import { auth, db } from './config';
import { handleFirestoreError, OperationType, sanitizeDisplayName } from './leaderboard';

export const NEWS_ADMIN_EMAIL = 'daan123456780@gmail.com';

export function isCurrentUserNewsAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    (user.email ?? '').toLowerCase() === NEWS_ADMIN_EMAIL.toLowerCase()
  );
}

export type NewsCategory = 'Update' | 'Nieuw' | 'Event' | 'Belangrijk';

export interface PublicProfile {
  uid: string;
  displayName: string;
  friendCode: string;
  iconId: AvatarIconId;
  titleId: string;
  heroId: HeroId;
  outfitId: OutfitId;
  highestLevel: number;
  highScore: number;
  clubId: string;
  updatedAt?: Date | null;
}

export interface NewsPost {
  id: string;
  title: string;
  body: string;
  category: NewsCategory;
  imageDataUrl?: string;
  authorUid: string;
  authorName: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface ClubDoc {
  id: string;
  name: string;
  tag: string;
  description: string;
  mapId: MapId;
  accentColor: string;
  clubIcon?: AvatarIconId;
  ownerUid: string;
  memberCount: number;
  clubScore: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface ClubMemberDoc {
  uid: string;
  displayName: string;
  iconId: AvatarIconId;
  titleId: string;
  heroId: HeroId;
  outfitId: OutfitId;
  role: 'owner' | 'member';
  ready: boolean;
  joinedAt?: Date | null;
}

export interface ClubMessageDoc {
  id: string;
  uid: string;
  displayName: string;
  text: string;
  createdAt?: Date | null;
}

export interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  fromIcon: AvatarIconId;
  fromTitle: string;
  toName: string;
  toIcon: AvatarIconId;
  toTitle: string;
  status: 'pending' | 'accepted';
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

const VALID_ICONS = new Set<string>([
  'hoodie_meerkat',
  'meerkat',
  'crown',
  'shield',
  'flame',
  'crystal',
  'paw',
  'sword',
  'moon',
  'banana',
  'bolt',
  'compass',
  'star',
  'phoenix',
  'dragon',
  'trident',
  'trophy',
  'diamond',
  'jaguar_badge',
  'fennec_badge',
  'polar_badge',
  'eagle_badge',
  'croc_badge',
  'komodo_badge',
  'turtle_badge',
  'panda_badge',
  'wolf_badge',
  'lynx_badge',
  'griffin_badge',
  'panther_badge',
  'viking_helm',
  'samurai_helm',
  'golden_mask',
  'ice_crown',
  'meteor',
  'galaxy_orb',
]);

export function formatSocialError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.includes('"error"')) {
    if (trimmed.includes('Missing or insufficient permissions') || trimmed.includes('permission-denied')) {
      return 'Geen toegang. Controleer of je bent ingelogd met een geverifieerd Google-account.';
    }
    if (trimmed.includes('unavailable') || trimmed.includes('offline') || trimmed.includes('network')) {
      return 'Geen verbinding met de server. Probeer het zo opnieuw.';
    }
    return fallback;
  }
  if (/permission[-_ ]denied|missing or insufficient permissions/i.test(raw)) {
    return 'Geen toegang. Log opnieuw in met Google en probeer het nog eens.';
  }
  if (/failed-precondition|index/i.test(raw)) {
    return 'De server werkt de lijst nog bij. Probeer het over een moment opnieuw.';
  }
  if (/network|unavailable|offline/i.test(raw)) {
    return 'Geen verbinding. Controleer je internet en probeer het opnieuw.';
  }
  if (raw.length > 180) return fallback;
  return raw;
}

const VALID_HEROES = new Set<string>([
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

const VALID_OUTFITS = new Set<string>([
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

const VALID_MAPS = new Set<string>([
  'savanna',
  'jungle',
  'desert',
  'tundra',
  'mountains',
  'swamp',
  'volcano',
  'ocean',
  'bamboo',
  'nightwood',
  'crystal',
  'sky_ruins',
  'shadow_citadel',
]);

const VALID_CATEGORIES = new Set<string>(['Update', 'Nieuw', 'Event', 'Belangrijk']);

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function safeIcon(val: unknown): AvatarIconId {
  return typeof val === 'string' && VALID_ICONS.has(val) ? (val as AvatarIconId) : 'meerkat';
}

function safeHero(val: unknown): HeroId {
  return typeof val === 'string' && VALID_HEROES.has(val) ? (val as HeroId) : 'meerkat';
}

function safeOutfit(val: unknown): OutfitId {
  return typeof val === 'string' && VALID_OUTFITS.has(val) ? (val as OutfitId) : 'default';
}

function safeMap(val: unknown): MapId {
  return typeof val === 'string' && VALID_MAPS.has(val) ? (val as MapId) : 'savanna';
}

function safeTitle(val: unknown): string {
  if (typeof val !== 'string') return 'scout';
  const cleaned = val.toLowerCase().replace(/[^a-z_]/g, '').slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'scout';
}

function safeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

/** Deterministic 6-char friend code derived from Firebase UID (zero PII). */
export function deriveFriendCode(uid: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let code = '';
  let n = hash >>> 0;
  for (let i = 0; i < 6; i++) {
    code += alphabet[n % alphabet.length];
    n = Math.imul(n ^ (i + 17), 2246822519) >>> 0;
  }
  return code;
}

export function normalizeFriendPairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

// ==================== PUBLIC PROFILES ====================

function mapProfile(id: string, data: Record<string, unknown>): PublicProfile {
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
    friendCode: typeof data.friendCode === 'string' ? data.friendCode : deriveFriendCode(id),
    iconId: safeIcon(data.iconId),
    titleId: safeTitle(data.titleId),
    heroId: safeHero(data.heroId),
    outfitId: safeOutfit(data.outfitId),
    highestLevel: typeof data.highestLevel === 'number' ? data.highestLevel : 1,
    highScore: typeof data.highScore === 'number' ? data.highScore : 0,
    clubId: typeof data.clubId === 'string' ? data.clubId : '',
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
}

export async function syncPublicProfile(input: {
  displayName: string;
  iconId: AvatarIconId;
  titleId: string;
  heroId: HeroId;
  outfitId: OutfitId;
  highestLevel: number;
  highScore: number;
  clubId?: string;
}): Promise<PublicProfile | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const uid = user.uid;
  const path = `publicProfiles/${uid}`;
  const docRef = doc(db, 'publicProfiles', uid);
  const cleanName = sanitizeDisplayName(input.displayName);
  const cleanIcon = safeIcon(input.iconId);
  const cleanTitle = safeTitle(input.titleId);
  const cleanHero = safeHero(input.heroId);
  const cleanOutfit = safeOutfit(input.outfitId);
  const cleanLevel = clampInt(input.highestLevel, 1, 130);
  const cleanScore = clampInt(input.highScore, 0, 50000000);
  const cleanClub = (input.clubId ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const friendCode = deriveFriendCode(uid);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const payload = {
      uid,
      displayName: cleanName,
      friendCode,
      iconId: cleanIcon,
      titleId: cleanTitle,
      heroId: cleanHero,
      outfitId: cleanOutfit,
      highestLevel: cleanLevel,
      highScore: cleanScore,
      clubId: cleanClub,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(docRef, payload);
      return {
        ...payload,
        updatedAt: new Date(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const prev = snap.data() as Record<string, unknown>;
  const bestLevel = Math.max(cleanLevel, typeof prev.highestLevel === 'number' ? prev.highestLevel : 1);
  const bestScore = Math.max(cleanScore, typeof prev.highScore === 'number' ? prev.highScore : 0);
  const nextClub = input.clubId === undefined ? (typeof prev.clubId === 'string' ? prev.clubId : '') : cleanClub;

  if (
    prev.displayName === cleanName &&
    prev.iconId === cleanIcon &&
    prev.titleId === cleanTitle &&
    prev.heroId === cleanHero &&
    prev.outfitId === cleanOutfit &&
    prev.highestLevel === bestLevel &&
    prev.highScore === bestScore &&
    prev.clubId === nextClub
  ) {
    return mapProfile(uid, prev);
  }

  try {
    await updateDoc(docRef, {
      displayName: cleanName,
      iconId: cleanIcon,
      titleId: cleanTitle,
      heroId: cleanHero,
      outfitId: cleanOutfit,
      highestLevel: bestLevel,
      highScore: bestScore,
      clubId: nextClub,
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName: cleanName,
      friendCode: typeof prev.friendCode === 'string' ? prev.friendCode : friendCode,
      iconId: cleanIcon,
      titleId: cleanTitle,
      heroId: cleanHero,
      outfitId: cleanOutfit,
      highestLevel: bestLevel,
      highScore: bestScore,
      clubId: nextClub,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPublicProfiles(maxCount: number = 50): Promise<PublicProfile[]> {
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('highestLevel', '>=', 1),
      orderBy('highestLevel', 'desc'),
      limit(clampInt(maxCount, 1, 50))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProfile(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function findProfileByFriendCode(code: string): Promise<PublicProfile | null> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 4) return null;
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('friendCode', '==', clean),
      limit(10)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const first = snap.docs[0];
      return mapProfile(first.id, first.data() as Record<string, unknown>);
    }
  } catch {
    // Fallback below for older rule sets or exact prefix mismatch
  }
  const profiles = await fetchPublicProfiles(50);
  return profiles.find((p) => p.friendCode.toUpperCase() === clean) ?? null;
}

// ==================== IMAGE COMPRESSION FOR NEWS ====================

export async function compressImageToDataUrl(file: File): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type.toLowerCase())) {
    throw new Error('Kies een JPG-, PNG- of WebP-afbeelding.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Afbeelding is te groot (max. 12 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Kon afbeelding niet lezen.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Ongeldig afbeeldingsbestand.'));
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kan afbeelding niet verkleinen.');

  let maxDim = 860;
  let quality = 0.78;
  const maxChars = 220000;

  for (let attempt = 0; attempt < 7; attempt++) {
    const ratio = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#181410';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const compressed = canvas.toDataURL('image/jpeg', quality);
    if (compressed.length <= maxChars) {
      return compressed;
    }
    quality = Math.max(0.38, quality - 0.1);
    maxDim = Math.round(maxDim * 0.8);
  }

  throw new Error('Afbeelding kon niet klein genoeg gemaakt worden. Kies een eenvoudigere foto.');
}

// ==================== ADMIN-ONLY NEWS ====================

function mapNews(id: string, data: Record<string, unknown>): NewsPost {
  const cat = typeof data.category === 'string' && VALID_CATEGORIES.has(data.category)
    ? (data.category as NewsCategory)
    : 'Update';
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Nieuwsbericht',
    body: typeof data.body === 'string' ? data.body : '',
    category: cat,
    imageDataUrl: typeof data.imageDataUrl === 'string' && data.imageDataUrl ? data.imageDataUrl : undefined,
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Daan',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
}

export async function fetchNews(maxPosts: number = 20): Promise<NewsPost[]> {
  try {
    const q = query(
      collection(db, 'news'),
      where('createdAt', '>=', Timestamp.fromMillis(0)),
      orderBy('createdAt', 'desc'),
      limit(clampInt(maxPosts, 1, 25))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapNews(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'news');
  }
}

export async function createNewsPost(input: {
  title: string;
  body: string;
  category: NewsCategory;
  imageDataUrl?: string;
  authorName: string;
}): Promise<string> {
  const user = auth.currentUser;
  if (!isCurrentUserNewsAdmin(user) || !user) {
    throw new Error('Alleen de beheerder mag nieuws plaatsen.');
  }
  const postId = safeDocId('news');
  const path = `news/${postId}`;
  const cleanTitle = input.title.trim().slice(0, 90);
  const cleanBody = input.body.trim().slice(0, 2000);
  if (cleanTitle.length < 2 || cleanBody.length < 2) {
    throw new Error('Vul zowel een titel als berichttekst in.');
  }
  const payload: Record<string, unknown> = {
    title: cleanTitle,
    body: cleanBody,
    category: VALID_CATEGORIES.has(input.category) ? input.category : 'Update',
    authorUid: user.uid,
    authorName: sanitizeDisplayName(input.authorName).slice(0, 32),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.imageDataUrl) {
    payload.imageDataUrl = input.imageDataUrl;
  }
  try {
    await setDoc(doc(db, 'news', postId), payload);
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNewsPost(
  postId: string,
  input: {
    title: string;
    body: string;
    category: NewsCategory;
    imageDataUrl?: string;
    authorName: string;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!isCurrentUserNewsAdmin(user)) {
    throw new Error('Alleen de beheerder mag nieuws aanpassen.');
  }
  const path = `news/${postId}`;
  const cleanTitle = input.title.trim().slice(0, 90);
  const cleanBody = input.body.trim().slice(0, 2000);
  if (cleanTitle.length < 2 || cleanBody.length < 2) {
    throw new Error('Vul zowel een titel als berichttekst in.');
  }
  try {
    await updateDoc(doc(db, 'news', postId), {
      title: cleanTitle,
      body: cleanBody,
      category: VALID_CATEGORIES.has(input.category) ? input.category : 'Update',
      imageDataUrl: input.imageDataUrl ?? '',
      authorName: sanitizeDisplayName(input.authorName).slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNewsPost(postId: string): Promise<void> {
  const user = auth.currentUser;
  if (!isCurrentUserNewsAdmin(user)) {
    throw new Error('Alleen de beheerder mag nieuws verwijderen.');
  }
  const path = `news/${postId}`;
  try {
    await deleteDoc(doc(db, 'news', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== CLUBS & CO-OP ====================

function mapClub(id: string, data: Record<string, unknown>): ClubDoc {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Dierenclub',
    tag: typeof data.tag === 'string' ? data.tag : 'DW',
    description: typeof data.description === 'string' ? data.description : '',
    mapId: safeMap(data.mapId),
    accentColor: typeof data.accentColor === 'string' ? data.accentColor : '#EA580C',
    clubIcon: typeof data.clubIcon === 'string' && VALID_ICONS.has(data.clubIcon)
      ? (data.clubIcon as AvatarIconId)
      : 'shield',
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
    memberCount: typeof data.memberCount === 'number' ? data.memberCount : 1,
    clubScore: typeof data.clubScore === 'number' ? data.clubScore : 0,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
}

export async function fetchClubs(maxCount: number = 30): Promise<ClubDoc[]> {
  try {
    const q = query(
      collection(db, 'clubs'),
      where('memberCount', '>=', 1),
      orderBy('memberCount', 'desc'),
      limit(clampInt(maxCount, 1, 30))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapClub(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clubs');
  }
}

export async function fetchClubById(clubId: string): Promise<ClubDoc | null> {
  if (!clubId) return null;
  try {
    const snap = await getDoc(doc(db, 'clubs', clubId));
    if (!snap.exists()) return null;
    return mapClub(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `clubs/${clubId}`);
  }
}

export async function createClub(input: {
  name: string;
  tag: string;
  description: string;
  mapId: MapId;
  accentColor: string;
  clubIcon?: AvatarIconId;
  member: {
    displayName: string;
    iconId: AvatarIconId;
    titleId: string;
    heroId: HeroId;
    outfitId: OutfitId;
  };
}): Promise<ClubDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om een club te maken.');

  const cleanName = input.name.trim().slice(0, 32);
  let cleanTag = input.tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (cleanTag.length < 2) {
    cleanTag = cleanName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    if (cleanTag.length < 2) cleanTag = 'CLUB';
  }
  const cleanDesc = input.description.trim().slice(0, 180);
  const cleanColor = /^#[0-9A-Fa-f]{6}$/.test(input.accentColor) ? input.accentColor : '#EA580C';
  const cleanClubIcon = safeIcon(input.clubIcon ?? 'shield');
  if (cleanName.length < 3) throw new Error('Clubnaam moet minstens 3 tekens hebben.');

  const clubId = safeDocId('club');
  const clubRef = doc(db, 'clubs', clubId);
  const memberRef = doc(db, 'clubs', clubId, 'members', user.uid);

  const batch = writeBatch(db);
  batch.set(clubRef, {
    name: cleanName,
    tag: cleanTag,
    description: cleanDesc,
    mapId: safeMap(input.mapId),
    accentColor: cleanColor,
    clubIcon: cleanClubIcon,
    ownerUid: user.uid,
    memberCount: 1,
    clubScore: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(memberRef, {
    uid: user.uid,
    displayName: sanitizeDisplayName(input.member.displayName),
    iconId: safeIcon(input.member.iconId),
    titleId: safeTitle(input.member.titleId),
    heroId: safeHero(input.member.heroId),
    outfitId: safeOutfit(input.member.outfitId),
    role: 'owner',
    ready: true,
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clubs/${clubId}`);
  }

  return {
    id: clubId,
    name: cleanName,
    tag: cleanTag,
    description: cleanDesc,
    mapId: safeMap(input.mapId),
    accentColor: cleanColor,
    clubIcon: cleanClubIcon,
    ownerUid: user.uid,
    memberCount: 1,
    clubScore: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export async function joinClub(
  club: ClubDoc,
  member: {
    displayName: string;
    iconId: AvatarIconId;
    titleId: string;
    heroId: HeroId;
    outfitId: OutfitId;
  }
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om lid te worden.');

  const clubRef = doc(db, 'clubs', club.id);
  const memberRef = doc(db, 'clubs', club.id, 'members', user.uid);
  const [clubSnap, existing] = await Promise.all([getDoc(clubRef), getDoc(memberRef)]);
  if (!clubSnap.exists()) throw new Error('Deze club bestaat niet meer.');
  const freshData = clubSnap.data() as Record<string, unknown>;
  const freshCount =
    typeof freshData.memberCount === 'number' ? freshData.memberCount : club.memberCount;
  if (existing.exists()) return freshCount;
  if (freshCount >= 50) throw new Error('Deze club zit al vol (max 50 leden).');

  const nextCount = clampInt(freshCount + 1, 1, 50);
  const batch = writeBatch(db);
  batch.set(memberRef, {
    uid: user.uid,
    displayName: sanitizeDisplayName(member.displayName),
    iconId: safeIcon(member.iconId),
    titleId: safeTitle(member.titleId),
    heroId: safeHero(member.heroId),
    outfitId: safeOutfit(member.outfitId),
    role: 'member',
    ready: false,
    joinedAt: serverTimestamp(),
  });
  batch.update(clubRef, {
    memberCount: nextCount,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return nextCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clubs/${club.id}`);
  }
}

export async function leaveClub(club: ClubDoc): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const clubRef = doc(db, 'clubs', club.id);
  const memberRef = doc(db, 'clubs', club.id, 'members', user.uid);

  const [clubSnap, memberSnap] = await Promise.all([getDoc(clubRef), getDoc(memberRef)]);
  if (!clubSnap.exists()) return;
  const freshData = clubSnap.data() as Record<string, unknown>;
  const freshCount =
    typeof freshData.memberCount === 'number' ? freshData.memberCount : club.memberCount;
  const freshOwner = typeof freshData.ownerUid === 'string' ? freshData.ownerUid : club.ownerUid;

  if (freshOwner === user.uid && freshCount <= 1) {
    try {
      if (memberSnap.exists()) await deleteDoc(memberRef);
      await deleteDoc(clubRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `clubs/${club.id}`);
    }
    return;
  }

  if (!memberSnap.exists()) return;

  const batch = writeBatch(db);
  batch.delete(memberRef);
  batch.update(clubRef, {
    memberCount: Math.max(1, freshCount - 1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clubs/${club.id}`);
  }
}

export async function toggleMemberReady(
  clubId: string,
  member: {
    displayName: string;
    iconId: AvatarIconId;
    titleId: string;
    heroId: HeroId;
    outfitId: OutfitId;
    ready: boolean;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `clubs/${clubId}/members/${user.uid}`;
  try {
    await updateDoc(doc(db, 'clubs', clubId, 'members', user.uid), {
      displayName: sanitizeDisplayName(member.displayName),
      iconId: safeIcon(member.iconId),
      titleId: safeTitle(member.titleId),
      heroId: safeHero(member.heroId),
      outfitId: safeOutfit(member.outfitId),
      ready: member.ready,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateClubMap(clubId: string, mapId: MapId): Promise<void> {
  const path = `clubs/${clubId}`;
  try {
    await updateDoc(doc(db, 'clubs', clubId), {
      mapId: safeMap(mapId),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateClubScore(clubId: string, addedScore: number): Promise<void> {
  if (!clubId || addedScore <= 0) return;
  const user = auth.currentUser;
  if (!user) return;
  const clubRef = doc(db, 'clubs', clubId);
  try {
    const snap = await getDoc(clubRef);
    if (!snap.exists()) return;
    const prev = typeof snap.data().clubScore === 'number' ? snap.data().clubScore : 0;
    const next = clampInt(prev + addedScore, prev, 500000000);
    if (next <= prev) return;
    await updateDoc(clubRef, {
      clubScore: next,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `clubs/${clubId}`);
  }
}

export function subscribeClubMembers(
  clubId: string,
  onData: (members: ClubMemberDoc[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'clubs', clubId, 'members'),
    where('uid', '!=', ''),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: typeof data.uid === 'string' ? data.uid : d.id,
          displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
          iconId: safeIcon(data.iconId),
          titleId: safeTitle(data.titleId),
          heroId: safeHero(data.heroId),
          outfitId: safeOutfit(data.outfitId),
          role: data.role === 'owner' ? 'owner' : 'member',
          ready: Boolean(data.ready),
          joinedAt: data.joinedAt instanceof Timestamp ? data.joinedAt.toDate() : null,
        } satisfies ClubMemberDoc;
      });
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.error('Club members error', err);
    }
  );
}

export function subscribeClubMessages(
  clubId: string,
  onData: (messages: ClubMessageDoc[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'clubs', clubId, 'messages'),
    where('createdAt', '>=', Timestamp.fromMillis(0)),
    orderBy('createdAt', 'asc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: typeof data.uid === 'string' ? data.uid : '',
          displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
          text: typeof data.text === 'string' ? data.text : '',
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
        } satisfies ClubMessageDoc;
      });
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
      else console.error('Club messages error', err);
    }
  );
}

export async function sendClubMessage(
  clubId: string,
  displayName: string,
  text: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in om te chatten.');
  const cleanText = text.trim().slice(0, 240);
  if (!cleanText) return;
  const msgId = safeDocId('msg');
  const path = `clubs/${clubId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'clubs', clubId, 'messages', msgId), {
      uid: user.uid,
      displayName: sanitizeDisplayName(displayName),
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeClubPresence(
  clubId: string,
  onData: (players: ClubCoopPlayer[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'clubs', clubId, 'presence'),
    where('uid', '!=', ''),
    limit(12)
  );
  return onSnapshot(
    q,
    (snap) => {
      const myUid = auth.currentUser?.uid;
      const now = Date.now();
      const players: ClubCoopPlayer[] = [];
      for (const d of snap.docs) {
        const data = d.data();
        const uid = typeof data.uid === 'string' ? data.uid : d.id;
        if (uid === myUid) continue;
        const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : now;
        if (now - ts > 15000) continue; // ignore stale entries
        players.push({
          uid,
          displayName: typeof data.displayName === 'string' ? data.displayName : 'Clubgenoot',
          heroId: safeHero(data.heroId),
          outfitId: safeOutfit(data.outfitId),
          x: typeof data.x === 'number' ? data.x : 0,
          y: typeof data.y === 'number' ? data.y : 0,
          angle: typeof data.angle === 'number' ? data.angle : 0,
          score: typeof data.score === 'number' ? data.score : 0,
          updatedAtMs: ts,
        });
      }
      onData(players);
    },
    (err) => {
      console.error('Club presence error', err);
    }
  );
}

export async function publishClubPresence(
  clubId: string,
  state: {
    displayName: string;
    heroId: HeroId;
    outfitId: OutfitId;
    x: number;
    y: number;
    angle: number;
    score: number;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !clubId) return;
  try {
    await setDoc(doc(db, 'clubs', clubId, 'presence', user.uid), {
      uid: user.uid,
      displayName: sanitizeDisplayName(state.displayName),
      heroId: safeHero(state.heroId),
      outfitId: safeOutfit(state.outfitId),
      x: Math.max(0, Math.min(4000, Math.round(state.x))),
      y: Math.max(0, Math.min(3000, Math.round(state.y))),
      angle: Math.max(-10, Math.min(10, Number(state.angle.toFixed(2)))),
      score: clampInt(state.score, 0, 50000000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Presence update skipped', err);
  }
}

export async function clearClubPresence(clubId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !clubId) return;
  try {
    await deleteDoc(doc(db, 'clubs', clubId, 'presence', user.uid));
  } catch {
    // ignore cleanup errors
  }
}

// ==================== FRIENDS ====================

function mapFriendRequest(id: string, data: Record<string, unknown>): FriendRequestDoc {
  return {
    id,
    fromUid: typeof data.fromUid === 'string' ? data.fromUid : '',
    toUid: typeof data.toUid === 'string' ? data.toUid : '',
    fromName: typeof data.fromName === 'string' ? data.fromName : 'Speler',
    fromIcon: safeIcon(data.fromIcon),
    fromTitle: safeTitle(data.fromTitle),
    toName: typeof data.toName === 'string' ? data.toName : 'Speler',
    toIcon: safeIcon(data.toIcon),
    toTitle: safeTitle(data.toTitle),
    status: data.status === 'accepted' ? 'accepted' : 'pending',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
}

export async function fetchFriendRequests(): Promise<FriendRequestDoc[]> {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const qFrom = query(
      collection(db, 'friendRequests'),
      where('fromUid', '==', user.uid),
      limit(25)
    );
    const qTo = query(
      collection(db, 'friendRequests'),
      where('toUid', '==', user.uid),
      limit(25)
    );
    const [snapFrom, snapTo] = await Promise.all([getDocs(qFrom), getDocs(qTo)]);
    const map = new Map<string, FriendRequestDoc>();
    for (const d of snapFrom.docs) {
      map.set(d.id, mapFriendRequest(d.id, d.data() as Record<string, unknown>));
    }
    for (const d of snapTo.docs) {
      map.set(d.id, mapFriendRequest(d.id, d.data() as Record<string, unknown>));
    }
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'friendRequests');
  }
}

export async function sendFriendRequest(
  me: { displayName: string; iconId: AvatarIconId; titleId: string },
  target: { uid: string; displayName: string; iconId: AvatarIconId; titleId: string }
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om vrienden toe te voegen.');
  if (target.uid === user.uid) throw new Error('Je kunt jezelf niet als vriend toevoegen.');

  const reqId = normalizeFriendPairId(user.uid, target.uid);
  const docRef = doc(db, 'friendRequests', reqId);
  const path = `friendRequests/${reqId}`;

  // Avoid getDoc on a non-existent doc (rules evaluate existing() on null and deny it).
  // Check existing friend links via the permitted list queries instead.
  const myRequests = await fetchFriendRequests();
  const already = myRequests.find((r) => r.id === reqId);
  if (already) {
    if (already.status === 'accepted') {
      throw new Error(`Je bent al vrienden met ${target.displayName}!`);
    }
    if (already.toUid === user.uid) {
      throw new Error(`${target.displayName} heeft je al een verzoek gestuurd — accepteer het hierboven!`);
    }
    throw new Error(`Je hebt al een verzoek gestuurd naar ${target.displayName}.`);
  }

  try {
    await setDoc(docRef, {
      fromUid: user.uid,
      toUid: target.uid,
      fromName: sanitizeDisplayName(me.displayName),
      fromIcon: safeIcon(me.iconId),
      fromTitle: safeTitle(me.titleId),
      toName: sanitizeDisplayName(target.displayName),
      toIcon: safeIcon(target.iconId),
      toTitle: safeTitle(target.titleId),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function sendFriendRequestByCode(
  me: { displayName: string; iconId: AvatarIconId; titleId: string },
  code: string
): Promise<PublicProfile> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 4) {
    throw new Error('Vul een geldige vriendcode in (bijv. AB12CD).');
  }
  const target = await findProfileByFriendCode(clean);
  if (!target) {
    throw new Error(`Geen speler gevonden met code #${clean}. Laat je vriend eerst inloggen.`);
  }
  await sendFriendRequest(me, target);
  return target;
}

export async function acceptFriendRequest(reqId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `friendRequests/${reqId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', reqId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFriendRequest(reqId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `friendRequests/${reqId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', reqId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== PLAYER REVIEWS (1-5 STARS) ====================

export interface ReviewDoc {
  uid: string;
  displayName: string;
  iconId: AvatarIconId;
  rating: number;
  comment: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

function mapReview(id: string, data: Record<string, unknown>): ReviewDoc {
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
    iconId: safeIcon(data.iconId),
    rating: clampInt(typeof data.rating === 'number' ? data.rating : 5, 1, 5),
    comment: typeof data.comment === 'string' ? data.comment : '',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
}

export async function fetchReviews(maxCount: number = 40): Promise<ReviewDoc[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('rating', '>=', 1),
      limit(clampInt(maxCount, 1, 50))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapReview(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function submitReview(input: {
  displayName: string;
  iconId: AvatarIconId;
  rating: number;
  comment: string;
}): Promise<ReviewDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om een review te plaatsen.');
  const path = `reviews/${user.uid}`;
  const docRef = doc(db, 'reviews', user.uid);
  const cleanName = sanitizeDisplayName(input.displayName);
  const cleanIcon = safeIcon(input.iconId);
  const cleanRating = clampInt(input.rating, 1, 5);
  const cleanComment = input.comment.trim().slice(0, 600);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!snap.exists()) {
      await setDoc(docRef, {
        uid: user.uid,
        displayName: cleanName,
        iconId: cleanIcon,
        rating: cleanRating,
        comment: cleanComment,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        displayName: cleanName,
        iconId: cleanIcon,
        rating: cleanRating,
        comment: cleanComment,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      uid: user.uid,
      displayName: cleanName,
      iconId: cleanIcon,
      rating: cleanRating,
      comment: cleanComment,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, snap.exists() ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMyReview(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `reviews/${user.uid}`;
  try {
    await deleteDoc(doc(db, 'reviews', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== FRIEND-ONLY 1v1 SHOWDOWN ROOMS ====================

export interface ShowdownRoomDoc {
  id: string;
  hostUid: string;
  guestUid: string;
  hostName: string;
  guestName: string;
  mapId: MapId;
  status: 'invited' | 'active' | 'finished';
  winnerUid: string;
  hostState: ShowdownPlayerState | null;
  guestState: ShowdownPlayerState | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

function mapShowdownState(raw: unknown): ShowdownPlayerState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.uid !== 'string') return null;
  return {
    uid: o.uid,
    displayName: typeof o.displayName === 'string' ? o.displayName : 'Speler',
    heroId: safeHero(o.heroId),
    outfitId: safeOutfit(o.outfitId),
    x: typeof o.x === 'number' ? o.x : 640,
    y: typeof o.y === 'number' ? o.y : 410,
    angle: typeof o.angle === 'number' ? o.angle : 0,
    hp: typeof o.hp === 'number' ? o.hp : 100,
    maxHp: typeof o.maxHp === 'number' ? o.maxHp : 100,
    kos: typeof o.kos === 'number' ? o.kos : 0,
    attacking: Boolean(o.attacking),
    updatedAtMs: typeof o.updatedAtMs === 'number' ? o.updatedAtMs : Date.now(),
  };
}

function mapShowdownRoom(id: string, data: Record<string, unknown>): ShowdownRoomDoc {
  const statusRaw = data.status;
  const status: 'invited' | 'active' | 'finished' =
    statusRaw === 'active' || statusRaw === 'finished' ? statusRaw : 'invited';
  return {
    id,
    hostUid: typeof data.hostUid === 'string' ? data.hostUid : '',
    guestUid: typeof data.guestUid === 'string' ? data.guestUid : '',
    hostName: typeof data.hostName === 'string' ? data.hostName : 'Host',
    guestName: typeof data.guestName === 'string' ? data.guestName : 'Vriend',
    mapId: safeMap(data.mapId),
    status,
    winnerUid: typeof data.winnerUid === 'string' ? data.winnerUid : '',
    hostState: mapShowdownState(data.hostState),
    guestState: mapShowdownState(data.guestState),
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
}

export async function createShowdownInvite(input: {
  hostName: string;
  guestUid: string;
  guestName: string;
  mapId: MapId;
}): Promise<ShowdownRoomDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om een vriend uit te dagen.');
  if (input.guestUid === user.uid) throw new Error('Je kunt jezelf niet uitdagen.');
  const roomId = safeDocId('sd');
  const path = `showdownRooms/${roomId}`;
  const cleanHost = sanitizeDisplayName(input.hostName);
  const cleanGuest = sanitizeDisplayName(input.guestName);
  const cleanMap = safeMap(input.mapId);
  try {
    await setDoc(doc(db, 'showdownRooms', roomId), {
      hostUid: user.uid,
      guestUid: input.guestUid,
      hostName: cleanHost,
      guestName: cleanGuest,
      mapId: cleanMap,
      status: 'invited',
      winnerUid: '',
      hostState: null,
      guestState: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: roomId,
      hostUid: user.uid,
      guestUid: input.guestUid,
      hostName: cleanHost,
      guestName: cleanGuest,
      mapId: cleanMap,
      status: 'invited',
      winnerUid: '',
      hostState: null,
      guestState: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMyShowdownRooms(
  onData: (rooms: ShowdownRoomDoc[]) => void
): Unsubscribe {
  const user = auth.currentUser;
  if (!user) {
    onData([]);
    return () => {};
  }
  let hostRooms: ShowdownRoomDoc[] = [];
  let guestRooms: ShowdownRoomDoc[] = [];
  const emit = () => {
    const merged = new Map<string, ShowdownRoomDoc>();
    for (const r of hostRooms) merged.set(r.id, r);
    for (const r of guestRooms) merged.set(r.id, r);
    const list = Array.from(merged.values()).sort(
      (a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0)
    );
    onData(list);
  };
  const qHost = query(
    collection(db, 'showdownRooms'),
    where('hostUid', '==', user.uid),
    limit(10)
  );
  const qGuest = query(
    collection(db, 'showdownRooms'),
    where('guestUid', '==', user.uid),
    limit(10)
  );
  const u1 = onSnapshot(
    qHost,
    (snap) => {
      hostRooms = snap.docs.map((d) => mapShowdownRoom(d.id, d.data() as Record<string, unknown>));
      emit();
    },
    (err) => console.warn('Showdown host rooms skipped', err)
  );
  const u2 = onSnapshot(
    qGuest,
    (snap) => {
      guestRooms = snap.docs.map((d) => mapShowdownRoom(d.id, d.data() as Record<string, unknown>));
      emit();
    },
    (err) => console.warn('Showdown guest rooms skipped', err)
  );
  return () => {
    u1();
    u2();
  };
}

export function subscribeShowdownRoom(
  roomId: string,
  onData: (room: ShowdownRoomDoc | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'showdownRooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapShowdownRoom(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => console.warn('Showdown room sync warning', err)
  );
}

export async function acceptShowdownInvite(roomId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `showdownRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'showdownRooms', roomId), {
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function publishShowdownState(
  roomId: string,
  isHost: boolean,
  state: ShowdownPlayerState
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safePayload: ShowdownPlayerState = {
    uid: user.uid,
    displayName: sanitizeDisplayName(state.displayName),
    heroId: safeHero(state.heroId),
    outfitId: safeOutfit(state.outfitId),
    x: Math.max(0, Math.min(2000, Math.round(state.x))),
    y: Math.max(0, Math.min(1500, Math.round(state.y))),
    angle: Math.max(-10, Math.min(10, Number(state.angle.toFixed(2)))),
    hp: Math.max(0, Math.min(200, Math.round(state.hp))),
    maxHp: Math.max(1, Math.min(200, Math.round(state.maxHp))),
    kos: clampInt(state.kos, 0, 10),
    attacking: Boolean(state.attacking),
    updatedAtMs: Date.now(),
  };
  try {
    await updateDoc(doc(db, 'showdownRooms', roomId), {
      [isHost ? 'hostState' : 'guestState']: safePayload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Showdown state sync skipped', err);
  }
}

export async function finishShowdownRoom(roomId: string, winnerUid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await updateDoc(doc(db, 'showdownRooms', roomId), {
      status: 'finished',
      winnerUid: winnerUid.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Showdown finish skipped', err);
  }
}

export async function leaveShowdownRoom(roomId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await deleteDoc(doc(db, 'showdownRooms', roomId));
  } catch {
    // ignore cleanup error
  }
}

