import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import {
  HeroId,
  MapId,
  MatchModifier,
  OutfitId,
  ShowdownPlayerState,
} from '../game/types';
import { auth, db } from './config';
import { handleFirestoreError, OperationType, sanitizeDisplayName } from './leaderboard';

export type LobbyMode = 'showdown' | 'duo_survivor';
export type LobbyStatus = 'waiting' | 'active' | 'finished';

export interface GameLobbyDoc {
  code: string;
  mode: LobbyMode;
  hostUid: string;
  hostName: string;
  guestUid: string;
  guestName: string;
  mapId: MapId;
  timeLimitMinutes: number; // 0 = Uit
  targetRounds: number; // 0 = Uit
  modifier: MatchModifier;
  status: LobbyStatus;
  winnerUid: string;
  hostState: ShowdownPlayerState | null;
  guestState: ShowdownPlayerState | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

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

const VALID_MODIFIERS = new Set<string>(['normal', 'turbo', 'power', 'extra_life']);

function safeMap(m: unknown): MapId {
  return typeof m === 'string' && VALID_MAPS.has(m) ? (m as MapId) : 'savanna';
}

function safeHero(h: unknown): HeroId {
  return typeof h === 'string' && VALID_HEROES.has(h) ? (h as HeroId) : 'meerkat';
}

function safeOutfit(o: unknown): OutfitId {
  return typeof o === 'string' && VALID_OUTFITS.has(o) ? (o as OutfitId) : 'default';
}

function safeModifier(mod: unknown): MatchModifier {
  return typeof mod === 'string' && VALID_MODIFIERS.has(mod) ? (mod as MatchModifier) : 'normal';
}

function toDate(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

function parsePlayerState(raw: unknown): ShowdownPlayerState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.uid !== 'string') return null;
  return {
    uid: o.uid,
    displayName: typeof o.displayName === 'string' ? o.displayName : 'Speler',
    heroId: safeHero(o.heroId),
    outfitId: safeOutfit(o.outfitId),
    x: typeof o.x === 'number' ? o.x : 260,
    y: typeof o.y === 'number' ? o.y : 380,
    angle: typeof o.angle === 'number' ? o.angle : 0,
    hp: typeof o.hp === 'number' ? o.hp : 100,
    maxHp: typeof o.maxHp === 'number' ? o.maxHp : 100,
    kos: typeof o.kos === 'number' ? Math.max(0, Math.floor(o.kos)) : 0,
    attacking: Boolean(o.attacking),
    updatedAtMs: typeof o.updatedAtMs === 'number' ? o.updatedAtMs : Date.now(),
  };
}

function mapLobbyDoc(id: string, data: Record<string, unknown>): GameLobbyDoc {
  return {
    code: typeof data.code === 'string' ? data.code : id,
    mode: data.mode === 'duo_survivor' ? 'duo_survivor' : 'showdown',
    hostUid: typeof data.hostUid === 'string' ? data.hostUid : '',
    hostName: typeof data.hostName === 'string' ? data.hostName : 'Host',
    guestUid: typeof data.guestUid === 'string' ? data.guestUid : '',
    guestName: typeof data.guestName === 'string' ? data.guestName : '',
    mapId: safeMap(data.mapId),
    timeLimitMinutes:
      typeof data.timeLimitMinutes === 'number'
        ? Math.max(0, Math.min(30, Math.floor(data.timeLimitMinutes)))
        : 2,
    targetRounds:
      typeof data.targetRounds === 'number'
        ? Math.max(0, Math.min(15, Math.floor(data.targetRounds)))
        : 3,
    modifier: safeModifier(data.modifier),
    status:
      data.status === 'active' || data.status === 'finished' ? data.status : 'waiting',
    winnerUid: typeof data.winnerUid === 'string' ? data.winnerUid : '',
    hostState: parsePlayerState(data.hostState),
    guestState: parsePlayerState(data.guestState),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export function normalizeLobbyCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateLobbyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function createGameLobby(input: {
  hostName: string;
  mode: LobbyMode;
  mapId: MapId;
  timeLimitMinutes: number;
  targetRounds: number;
  modifier: MatchModifier;
}): Promise<GameLobbyDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om een lobby-code te maken.');
  let code = generateLobbyCode();
  const cleanName = sanitizeDisplayName(input.hostName);
  const cleanMap = safeMap(input.mapId);
  const cleanMins = Math.max(0, Math.min(30, Math.floor(input.timeLimitMinutes)));
  const cleanRounds = Math.max(0, Math.min(15, Math.floor(input.targetRounds)));
  const cleanMod = safeModifier(input.modifier);

  // Pick a fresh unused code (up to 3 tries)
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = doc(db, 'gameLobbies', code);
    const snap = await getDoc(ref).catch(() => null);
    if (!snap || !snap.exists()) break;
    code = generateLobbyCode();
  }

  const path = `gameLobbies/${code}`;
  try {
    await setDoc(doc(db, 'gameLobbies', code), {
      code,
      mode: input.mode,
      hostUid: user.uid,
      hostName: cleanName,
      guestUid: '',
      guestName: '',
      mapId: cleanMap,
      timeLimitMinutes: cleanMins,
      targetRounds: cleanRounds,
      modifier: cleanMod,
      status: 'waiting',
      winnerUid: '',
      hostState: null,
      guestState: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      code,
      mode: input.mode,
      hostUid: user.uid,
      hostName: cleanName,
      guestUid: '',
      guestName: '',
      mapId: cleanMap,
      timeLimitMinutes: cleanMins,
      targetRounds: cleanRounds,
      modifier: cleanMod,
      status: 'waiting',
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

export async function joinGameLobbyByCode(
  rawCode: string,
  guestName: string
): Promise<GameLobbyDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om mee te doen via een code.');
  const code = normalizeLobbyCode(rawCode);
  if (code.length < 4) throw new Error('Vul een geldige lobby-code in (bijv. AB3K9R).');
  const path = `gameLobbies/${code}`;
  try {
    const ref = doc(db, 'gameLobbies', code);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error(`Geen lobby gevonden met code ${code}.`);
    }
    const existing = mapLobbyDoc(snap.id, snap.data() as Record<string, unknown>);
    if (existing.hostUid === user.uid || existing.guestUid === user.uid) {
      return existing;
    }
    if (existing.status !== 'waiting') {
      throw new Error('Deze lobby is al begonnen of afgelopen.');
    }
    if (existing.guestUid !== '') {
      throw new Error('Deze lobby zit al vol (2/2 spelers).');
    }
    const cleanGuest = sanitizeDisplayName(guestName);
    await updateDoc(ref, {
      guestUid: user.uid,
      guestName: cleanGuest,
      updatedAt: serverTimestamp(),
    });
    return {
      ...existing,
      guestUid: user.uid,
      guestName: cleanGuest,
      updatedAt: new Date(),
    };
  } catch (error) {
    if (error instanceof Error && (
      error.message.includes('Geen lobby') ||
      error.message.includes('al begonnen') ||
      error.message.includes('al vol') ||
      error.message.includes('geldige')
    )) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGameLobbySettings(
  code: string,
  patch: {
    mode: LobbyMode;
    mapId: MapId;
    timeLimitMinutes: number;
    targetRounds: number;
    modifier: MatchModifier;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `gameLobbies/${code}`;
  try {
    await updateDoc(doc(db, 'gameLobbies', code), {
      mode: patch.mode,
      mapId: safeMap(patch.mapId),
      timeLimitMinutes: Math.max(0, Math.min(30, Math.floor(patch.timeLimitMinutes))),
      targetRounds: Math.max(0, Math.min(15, Math.floor(patch.targetRounds))),
      modifier: safeModifier(patch.modifier),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function startGameLobby(code: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `gameLobbies/${code}`;
  try {
    await updateDoc(doc(db, 'gameLobbies', code), {
      status: 'active',
      winnerUid: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function publishGameLobbyState(
  code: string,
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
    x: Math.max(0, Math.min(4000, Math.round(state.x))),
    y: Math.max(0, Math.min(3000, Math.round(state.y))),
    angle: Math.max(-10, Math.min(10, Number(state.angle.toFixed(2)))),
    hp: Math.max(0, Math.min(200, Math.round(state.hp))),
    maxHp: Math.max(1, Math.min(200, Math.round(state.maxHp))),
    kos: Math.max(0, Math.min(20, Math.floor(state.kos))),
    attacking: Boolean(state.attacking),
    updatedAtMs: Date.now(),
  };
  try {
    await updateDoc(doc(db, 'gameLobbies', code), {
      [isHost ? 'hostState' : 'guestState']: safePayload,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // skip transient frame sync errors
  }
}

export async function finishGameLobby(code: string, winnerUid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await updateDoc(doc(db, 'gameLobbies', code), {
      status: 'finished',
      winnerUid: winnerUid.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore duplicate finish writes
  }
}

export async function leaveGameLobby(lobby: GameLobbyDoc): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const ref = doc(db, 'gameLobbies', lobby.code);
  try {
    if (lobby.hostUid === user.uid) {
      await deleteDoc(ref);
    } else if (lobby.guestUid === user.uid) {
      await updateDoc(ref, {
        guestUid: '',
        guestName: '',
        guestState: null,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // ignore cleanup errors
  }
}

export function subscribeGameLobby(
  code: string,
  onData: (lobby: GameLobbyDoc | null) => void
): Unsubscribe {
  const cleanCode = normalizeLobbyCode(code);
  if (!cleanCode) {
    onData(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'gameLobbies', cleanCode),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapLobbyDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => console.warn('Game lobby sync warning', err)
  );
}

export function subscribeMyGameLobbies(
  onData: (lobbies: GameLobbyDoc[]) => void
): Unsubscribe {
  const user = auth.currentUser;
  if (!user) {
    onData([]);
    return () => {};
  }
  let hosted: GameLobbyDoc[] = [];
  let joined: GameLobbyDoc[] = [];
  const emit = () => {
    const merged = new Map<string, GameLobbyDoc>();
    for (const l of hosted) merged.set(l.code, l);
    for (const l of joined) merged.set(l.code, l);
    onData(
      Array.from(merged.values()).sort(
        (a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0)
      )
    );
  };
  const u1 = onSnapshot(
    query(collection(db, 'gameLobbies'), where('hostUid', '==', user.uid), limit(5)),
    (snap) => {
      hosted = snap.docs.map((d) => mapLobbyDoc(d.id, d.data() as Record<string, unknown>));
      emit();
    },
    (err) => console.warn('My hosted lobbies skipped', err)
  );
  const u2 = onSnapshot(
    query(collection(db, 'gameLobbies'), where('guestUid', '==', user.uid), limit(5)),
    (snap) => {
      joined = snap.docs.map((d) => mapLobbyDoc(d.id, d.data() as Record<string, unknown>));
      emit();
    },
    (err) => console.warn('My joined lobbies skipped', err)
  );
  return () => {
    u1();
    u2();
  };
}
