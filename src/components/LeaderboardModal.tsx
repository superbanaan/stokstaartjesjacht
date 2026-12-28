import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Home, LogIn, LogOut, RefreshCw, Timer, Trash2, Trophy, X } from 'lucide-react';
import { auth } from '../firebase/config';
import {
  deleteMyLeaderboardEntry,
  deleteMySurvivalEntry,
  fetchLeaderboard,
  fetchSurvivalLeaderboard,
  formatSurvivalTime,
  LeaderboardEntry,
  sanitizeDisplayName,
  signInForLeaderboard,
  signOutLeaderboard,
  submitLeaderboardEntry,
  submitSurvivalEntry,
  SurvivalEntry,
} from '../firebase/leaderboard';
import { HeroId, OutfitId } from '../game/types';
import { HeroAvatar } from './HeroAvatar';

export type LeaderboardTab = 'score' | 'survival';

interface LeaderboardModalProps {
  playerName: string;
  bestScore: number;
  highestLevel: number;
  kills: number;
  bestSurvivalSeconds?: number;
  survivalWave?: number;
  initialTab?: LeaderboardTab;
  heroId: HeroId;
  outfitId: OutfitId;
  onClose: () => void;
  onGoLobby?: () => void;
}

function formatErrorMessage(err: unknown): { text: string; isQuota: boolean } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.toLowerCase().includes('resource-exhausted') || raw.toLowerCase().includes('quota')) {
    return {
      text: 'De gratis daglimiet voor de ranglijst is tijdelijk bereikt. Probeer het later opnieuw.',
      isQuota: true,
    };
  }
  if (raw.toLowerCase().includes('popup-closed-by-user')) {
    return { text: 'Inloggen geannuleerd.', isQuota: false };
  }
  if (raw.toLowerCase().includes('permission-denied') || raw.toLowerCase().includes('missing or insufficient permissions')) {
    return {
      text: 'Geen toegang tot de ranglijst. Controleer of je bent ingelogd.',
      isQuota: false,
    };
  }
  return {
    text: 'Kon de ranglijst nu niet laden. Controleer je internetverbinding.',
    isQuota: false,
  };
}

export function LeaderboardModal({
  playerName,
  bestScore,
  highestLevel,
  kills,
  bestSurvivalSeconds = 0,
  survivalWave = 1,
  initialTab = 'score',
  heroId,
  outfitId,
  onClose,
  onGoLobby,
}: LeaderboardModalProps) {
  const fixedName = sanitizeDisplayName(playerName);
  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [survivalEntries, setSurvivalEntries] = useState<SurvivalEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<{ text: string; isQuota: boolean } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsub();
  }, []);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [scoreList, survList] = await Promise.all([
        fetchLeaderboard(25),
        fetchSurvivalLeaderboard(25),
      ]);
      setEntries(scoreList);
      setSurvivalEntries(survList);
    } catch (err) {
      setErrorMsg(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const myScoreEntry = user ? entries.find((e) => e.uid === user.uid) ?? null : null;
  const mySurvivalEntry = user ? survivalEntries.find((e) => e.uid === user.uid) ?? null : null;

  // Automatically show player in both leaderboards (local preview row when not signed in)
  const displayEntries: Array<LeaderboardEntry & { isLocalPreview?: boolean }> = user
    ? entries
    : [
        ...entries,
        {
          uid: '__local_me__',
          displayName: fixedName,
          score: bestScore,
          highestLevel,
          kills,
          heroId,
          outfitId: outfitId === 'grey_hoodie' ? 'default' : outfitId,
          isLocalPreview: true,
        },
      ].sort((a, b) => b.score - a.score);

  const displaySurvivalEntries: Array<SurvivalEntry & { isLocalPreview?: boolean }> = user
    ? survivalEntries
    : [
        ...survivalEntries,
        {
          uid: '__local_me__',
          displayName: fixedName,
          survivalSeconds: bestSurvivalSeconds,
          wave: Math.max(1, survivalWave),
          kills,
          heroId,
          outfitId: outfitId === 'grey_hoodie' ? 'default' : outfitId,
          isLocalPreview: true,
        },
      ].sort((a, b) => b.survivalSeconds - a.survivalSeconds);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const signedIn = await signInForLeaderboard();
      setUser(signedIn);
      setNotice('Ingelogd! Plaats nu jouw record in de ranglijst.');
    } catch (err) {
      setErrorMsg(formatErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutLeaderboard();
      setNotice('Uitgelogd.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = fixedName;

    setSubmitting(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      if (tab === 'survival') {
        const res = await submitSurvivalEntry({
          displayName: cleanName,
          survivalSeconds: bestSurvivalSeconds,
          wave: Math.max(1, survivalWave),
          kills,
          heroId,
          outfitId,
        });
        setNotice(
          res.saved
            ? 'Overlevingstijd opgeslagen!'
            : 'Je beste overlevingstijd stond al up-to-date.'
        );
      } else {
        const res = await submitLeaderboardEntry({
          displayName: cleanName,
          score: bestScore,
          highestLevel,
          kills,
          heroId,
          outfitId,
        });
        setNotice(
          res.saved
            ? 'Score opgeslagen in de ranglijst!'
            : 'Je beste score stond al up-to-date in de ranglijst.'
        );
      }
      await loadEntries();
    } catch (err) {
      setErrorMsg(formatErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    setSubmitting(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      if (tab === 'survival') {
        await deleteMySurvivalEntry();
        setNotice('Jouw overlevingstijd is verwijderd.');
      } else {
        await deleteMyLeaderboardEntry();
        setNotice('Jouw score is verwijderd uit de ranglijst.');
      }
      await loadEntries();
    } catch (err) {
      setErrorMsg(formatErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const myActiveEntry = tab === 'survival' ? mySurvivalEntry : myScoreEntry;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#180E07]/76 backdrop-blur-[4px] p-3 sm:p-5">
      <div className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-2xl bg-[#321E11]/98 border border-[#FFE14D]/35 shadow-2xl overflow-hidden animate-rise">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#FFF8EB]/12 bg-[#26160C]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-5 h-5 text-[#FFE14D] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#FFF8EB] leading-tight">
                Ranglijst
              </h2>
              <p className="text-[11px] text-[#FFF8EB]/65 truncate">
                {tab === 'survival' ? (
                  <>
                    Langst overleefd · Jouw record:{' '}
                    <strong className="font-mono-num text-[#84E3B0]">
                      {formatSurvivalTime(bestSurvivalSeconds)}
                    </strong>
                  </>
                ) : (
                  <>
                    Top 25 · Jouw beste score:{' '}
                    <strong className="font-mono-num text-[#FFE14D]">
                      {bestScore.toLocaleString('nl-NL')}
                    </strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-[#E8711A]/25 hover:bg-[#E8711A]/40 border border-[#E8711A]/45 text-[11px] font-bold text-[#FFE9C7] transition-colors cursor-pointer"
              aria-label="Naar lobby"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>
            <button
              type="button"
              onClick={loadEntries}
              disabled={loading}
              aria-label="Ververs ranglijst"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#FFF8EB]/10 hover:bg-[#FFF8EB]/18 text-[#FFF8EB] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Sluiten"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#FFF8EB]/10 hover:bg-[#FFF8EB]/18 text-[#FFF8EB] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-1 bg-[#2b190d] flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTab('score');
              setNotice(null);
            }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
              tab === 'score'
                ? 'bg-[#FFE14D] text-[#2B190C]'
                : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/75 hover:text-[#FFF8EB]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Verhaal (Punten)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('survival');
              setNotice(null);
            }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
              tab === 'survival'
                ? 'bg-[#84E3B0] text-[#0D2B1B]'
                : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/75 hover:text-[#FFF8EB]'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Overleving (Tijd)</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto touch-pan-y p-4 sm:p-5 space-y-4">
          {/* Account & Submit panel */}
          <div className="rounded-xl bg-[#24140B] border border-[#FFF8EB]/12 p-3.5">
            {!user ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-left">
                  <div className="text-xs font-semibold text-[#FFF8EB]">
                    Je staat automatisch in de ranglijst!
                  </div>
                  <div className="text-[11px] text-[#FFF8EB]/68 mt-0.5">
                    Log in met Google om online op te slaan en de{' '}
                    <strong className="text-[#FDBA74]">Grijze hoodie</strong> skin te krijgen.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  className="px-4 py-2.5 rounded-lg bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{authBusy ? 'Bezig...' : 'Log in & krijg hoodie'}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#84E3B0]">
                    {tab === 'survival'
                      ? `Ingelogd · Beste tijd ${formatSurvivalTime(bestSurvivalSeconds)} · Golf ${Math.max(1, survivalWave)}`
                      : `Ingelogd · Level ${highestLevel} · ${kills} KO`}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={authBusy}
                    className="inline-flex items-center gap-1 text-[11px] text-[#FFF8EB]/65 hover:text-[#FFF8EB] cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    Uitloggen
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#3A2314] border border-[#FFF8EB]/15 text-[#FFF8EB] text-sm font-bold flex items-center justify-between gap-2">
                    <span className="truncate">{fixedName}</span>
                    <span className="text-[10px] font-medium text-[#FFF8EB]/55 shrink-0">
                      Vaste naam
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg bg-[#FFE14D] hover:bg-[#FFD426] text-[#2B190C] text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50 whitespace-nowrap"
                  >
                    {submitting
                      ? 'Opslaan...'
                      : tab === 'survival'
                      ? mySurvivalEntry
                        ? 'Tijd bijwerken'
                        : 'Tijd plaatsen'
                      : myScoreEntry
                      ? 'Score bijwerken'
                      : 'Score plaatsen'}
                  </button>
                </div>

                {myActiveEntry && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={submitting}
                      className="inline-flex items-center gap-1 text-[11px] text-[#E88572] hover:text-[#FFB0A1] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      {tab === 'survival' ? 'Verwijder mijn tijd' : 'Verwijder mijn score'}
                    </button>
                  </div>
                )}
              </form>
            )}

            {notice && (
              <div className="mt-2.5 text-[11px] font-medium text-[#84E3B0]">{notice}</div>
            )}
            {errorMsg && (
              <div className="mt-2.5 text-[11px] font-medium text-[#FF9E8A]">
                {errorMsg.text}
              </div>
            )}
          </div>

          {/* Ranking List */}
          <div className="space-y-1.5">
            {tab === 'survival' ? (
              loading && displaySurvivalEntries.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#FFF8EB]/60">
                  Overleving-ranglijst laden...
                </div>
              ) : displaySurvivalEntries.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#FFF8EB]/65">
                  Nog geen tijden geplaatst. Speel Overleving en wees de eerste!
                </div>
              ) : (
                displaySurvivalEntries.map((entry, idx) => {
                  const rank = idx + 1;
                  const isMe = user ? user.uid === entry.uid : entry.isLocalPreview === true;
                  const rankStyle =
                    rank === 1
                      ? 'bg-[#FFE14D] text-[#2B190C]'
                      : rank === 2
                      ? 'bg-[#DCE6EE] text-[#1E2A32]'
                      : rank === 3
                      ? 'bg-[#E59C68] text-[#2B1608]'
                      : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/78';

                  return (
                    <div
                      key={entry.uid}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${
                        isMe
                          ? 'bg-[#1D3829] border-[#84E3B0]/65'
                          : 'bg-[#26160C]/85 border-[#FFF8EB]/10'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-mono-num text-[11px] font-bold flex items-center justify-center shrink-0 ${rankStyle}`}
                      >
                        {rank}
                      </span>

                      <HeroAvatar heroId={entry.heroId} outfit={entry.outfitId} size={32} />

                      <div className="min-w-0 flex-1 text-left">
                        <div className="text-xs font-bold text-[#FFF8EB] truncate">
                          {entry.displayName}
                          {isMe && (
                            <span className="ml-1.5 text-[10px] font-semibold text-[#84E3B0]">
                              (jij)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#FFF8EB]/60 font-mono-num">
                          Golf {entry.wave} · {entry.kills} KO
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-bold text-[#84E3B0]">
                          {formatSurvivalTime(entry.survivalSeconds)}
                        </div>
                        <div className="text-[9px] text-[#FFF8EB]/50">overleefd</div>
                      </div>
                    </div>
                  );
                })
              )
            ) : loading && displayEntries.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#FFF8EB]/60">
                Ranglijst laden...
              </div>
            ) : displayEntries.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#FFF8EB]/65">
                Nog geen scores geplaatst. Wees de eerste!
              </div>
            ) : (
              displayEntries.map((entry, idx) => {
                const rank = idx + 1;
                const isMe = user ? user.uid === entry.uid : entry.isLocalPreview === true;
                const rankStyle =
                  rank === 1
                    ? 'bg-[#FFE14D] text-[#2B190C]'
                    : rank === 2
                    ? 'bg-[#DCE6EE] text-[#1E2A32]'
                    : rank === 3
                    ? 'bg-[#E59C68] text-[#2B1608]'
                    : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/78';

                return (
                  <div
                    key={entry.uid}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${
                      isMe
                        ? 'bg-[#462917] border-[#FFE14D]/65'
                        : 'bg-[#26160C]/85 border-[#FFF8EB]/10'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md font-mono-num text-[11px] font-bold flex items-center justify-center shrink-0 ${rankStyle}`}
                    >
                      {rank}
                    </span>

                    <HeroAvatar heroId={entry.heroId} outfit={entry.outfitId} size={32} />

                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-xs font-bold text-[#FFF8EB] truncate">
                        {entry.displayName}
                        {isMe && (
                          <span className="ml-1.5 text-[10px] font-semibold text-[#FFE14D]">
                            (jij)
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#FFF8EB]/60 font-mono-num">
                        Lvl {entry.highestLevel} · {entry.kills} KO
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-sm font-bold text-[#FFE14D]">
                        {entry.score.toLocaleString('nl-NL')}
                      </div>
                      <div className="text-[9px] text-[#FFF8EB]/50">punten</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
