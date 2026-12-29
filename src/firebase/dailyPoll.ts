import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AvatarIconId } from '../game/types';
import { auth, db } from './config';
import { handleFirestoreError, OperationType, sanitizeDisplayName } from './leaderboard';

export interface DailyPollVoteDoc {
  uid: string;
  dateKey: string;
  pollId: string;
  displayName: string;
  iconId: AvatarIconId;
  choiceIndex: number;
  reaction: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function sanitizeReaction(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 140);
}

function mapVoteDoc(data: Record<string, unknown>, fallbackUid: string): DailyPollVoteDoc {
  return {
    uid: typeof data.uid === 'string' ? data.uid : fallbackUid,
    dateKey: typeof data.dateKey === 'string' ? data.dateKey : '',
    pollId: typeof data.pollId === 'string' ? data.pollId : '',
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Stokstaart',
    iconId: (typeof data.iconId === 'string' ? data.iconId : 'hoodie_meerkat') as AvatarIconId,
    choiceIndex:
      typeof data.choiceIndex === 'number' && Number.isFinite(data.choiceIndex)
        ? Math.max(0, Math.min(5, Math.floor(data.choiceIndex)))
        : 0,
    reaction: typeof data.reaction === 'string' ? data.reaction : '',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchDailyPollVotes(dateKey: string): Promise<DailyPollVoteDoc[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return [];
  const path = `dailyPolls/${dateKey}/votes`;
  try {
    const q = query(
      collection(db, 'dailyPolls', dateKey, 'votes'),
      where('choiceIndex', '>=', 0),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapVoteDoc(d.data() as Record<string, unknown>, d.id))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function submitDailyPollVote(params: {
  dateKey: string;
  pollId: string;
  choiceIndex: number;
  reaction?: string;
  displayName: string;
  iconId: AvatarIconId;
  maxOptionIndex: number;
}): Promise<DailyPollVoteDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Log eerst in met Google om te stemmen.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)) {
    throw new Error('Ongeldige datum voor de dagstelling.');
  }

  const safePollId = params.pollId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const safeName = sanitizeDisplayName(params.displayName || user.displayName || 'Stokstaart');
  const safeChoice = Math.max(0, Math.min(Math.min(5, params.maxOptionIndex), Math.floor(params.choiceIndex)));
  const safeReaction = sanitizeReaction(params.reaction ?? '');
  const ref = doc(db, 'dailyPolls', params.dateKey, 'votes', user.uid);
  const path = `dailyPolls/${params.dateKey}/votes/${user.uid}`;

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: safeName,
        iconId: params.iconId,
        choiceIndex: safeChoice,
        reaction: safeReaction,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        dateKey: params.dateKey,
        pollId: safePollId,
        displayName: safeName,
        iconId: params.iconId,
        choiceIndex: safeChoice,
        reaction: safeReaction,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      uid: user.uid,
      dateKey: params.dateKey,
      pollId: safePollId,
      displayName: safeName,
      iconId: params.iconId,
      choiceIndex: safeChoice,
      reaction: safeReaction,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}
