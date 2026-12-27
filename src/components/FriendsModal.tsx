import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bot,
  Check,
  Copy,
  Home,
  LogIn,
  RefreshCw,
  Search,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getProfileTitleById, HEROES, MAPS } from '../game/catalog';
import { AvatarIconId, MapId, PlayerProgress } from '../game/types';
import {
  acceptFriendRequest,
  deriveFriendCode,
  fetchFriendRequests,
  fetchPublicProfiles,
  formatSocialError,
  FriendRequestDoc,
  PublicProfile,
  removeFriendRequest,
  sendFriendRequest,
  sendFriendRequestByCode,
  ShowdownRoomDoc,
} from '../firebase/social';
import { ProfileIcon } from './ProfileIcon';

interface FriendsModalProps {
  open: boolean;
  user: User | null;
  progress: PlayerProgress;
  selectedMapId: MapId;
  showdownRooms: ShowdownRoomDoc[];
  onSignIn: () => Promise<void>;
  onChallengeFriend: (friendUid: string, friendName: string, mapId: MapId) => Promise<void>;
  onPlayVsBot: (mapId: MapId) => void;
  onAcceptShowdown: (room: ShowdownRoomDoc) => Promise<void>;
  onDeclineShowdown: (roomId: string) => Promise<void>;
  onClose: () => void;
  onGoLobby?: () => void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  open,
  user,
  progress,
  selectedMapId,
  showdownRooms,
  onSignIn,
  onChallengeFriend,
  onPlayVsBot,
  onAcceptShowdown,
  onDeclineShowdown,
  onClose,
  onGoLobby,
}) => {
  const [requests, setRequests] = useState<FriendRequestDoc[]>([]);
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [search, setSearch] = useState('');
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [addingCode, setAddingCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const myCode = user ? deriveFriendCode(user.uid) : null;
  const me = {
    displayName: progress.displayName || user?.displayName?.slice(0, 24) || 'Stokstaart',
    iconId: (progress.profileIcon || 'meerkat') as AvatarIconId,
    titleId: progress.profileTitle || 'scout',
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqs, profs] = await Promise.all([
        user ? fetchFriendRequests() : Promise.resolve([]),
        fetchPublicProfiles(50),
      ]);
      setRequests(reqs);
      setProfiles(profs);
    } catch (err) {
      setError(formatSocialError(err, 'Kon vriendenlijst nu niet laden.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open, user?.uid]);

  if (!open) return null;

  const accepted = requests.filter((r) => r.status === 'accepted');
  const incoming = requests.filter((r) => r.status === 'pending' && user && r.toUid === user.uid);
  const outgoing = requests.filter((r) => r.status === 'pending' && user && r.fromUid === user.uid);

  const relatedUids = new Set<string>();
  if (user) relatedUids.add(user.uid);
  for (const r of requests) {
    relatedUids.add(r.fromUid);
    relatedUids.add(r.toUid);
  }

  const trimmed = search.trim().toLowerCase();
  const filteredProfiles = profiles.filter((p) => {
    if (relatedUids.has(p.uid)) return false;
    if (!trimmed) return true;
    return (
      p.displayName.toLowerCase().includes(trimmed) ||
      p.friendCode.toLowerCase().includes(trimmed)
    );
  });

  const handleCopy = async () => {
    if (!myCode) return;
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleSend = async (target: PublicProfile) => {
    setError(null);
    setNotice(null);
    try {
      await sendFriendRequest(me, target);
      setNotice(`Vriendschapsverzoek gestuurd naar ${target.displayName}!`);
      await load();
    } catch (err) {
      setError(formatSocialError(err, 'Verzoek versturen mislukt.'));
    }
  };

  const handleAddByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setNotice(null);
    setAddingCode(true);
    try {
      const target = await sendFriendRequestByCode(me, friendCodeInput);
      setFriendCodeInput('');
      setNotice(`Verzoek gestuurd naar ${target.displayName} (#${target.friendCode})!`);
      await load();
    } catch (err) {
      setError(formatSocialError(err, 'Kon vriendcode niet toevoegen.'));
    } finally {
      setAddingCode(false);
    }
  };

  const handleAccept = async (reqId: string) => {
    setError(null);
    try {
      await acceptFriendRequest(reqId);
      setNotice('Vriend toegevoegd!');
      await load();
    } catch (err) {
      setError(formatSocialError(err, 'Kon verzoek niet accepteren.'));
    }
  };

  const handleRemove = async (reqId: string) => {
    setError(null);
    try {
      await removeFriendRequest(reqId);
      await load();
    } catch (err) {
      setError(formatSocialError(err, 'Kon vriend niet verwijderen.'));
    }
  };

  const getHeroName = (hId: string) => HEROES.find((h) => h.id === hId)?.name ?? 'Stokstaart';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="flex w-full max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#2a1d13] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users size={22} className="text-sky-400" />
            <div>
              <h2 className="text-xl font-black tracking-tight">Vrienden</h2>
              <p className="text-xs text-amber-100/70">
                Zoek spelers op naam of vriendcode en bouw je team op
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-[#1a2430] px-2.5 py-2 text-xs font-black text-sky-100 hover:bg-[#233344] cursor-pointer disabled:opacity-50"
              aria-label="Ververs vriendenlijst"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Ververs
            </button>
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-[#3a2617] px-3 py-2 text-xs font-black text-amber-100 hover:bg-[#4b311e] cursor-pointer"
              aria-label="Naar lobby"
            >
              <Home size={14} /> Lobby
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-amber-100 hover:bg-white/20 cursor-pointer"
              aria-label="Sluiten"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Friend-only 1v1 Showdown invites */}
          {user && showdownRooms.filter((r) => r.status !== 'finished').length > 0 && (
            <div className="space-y-2 rounded-2xl border border-orange-400/50 bg-orange-950/35 p-3.5">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-orange-300">
                <Swords size={14} /> Showdown 1v1 (alleen vrienden)
              </div>
              {showdownRooms
                .filter((r) => r.status !== 'finished')
                .map((room) => {
                  const isHost = room.hostUid === user.uid;
                  const mapName = MAPS.find((m) => m.id === room.mapId)?.name ?? room.mapId;
                  return (
                    <div
                      key={room.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-300/25 bg-[#24160e] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white">
                          {isHost
                            ? `Uitdaging gestuurd naar ${room.guestName}`
                            : `${room.hostName} daagt je uit voor 1v1!`}
                        </div>
                        <div className="text-[11px] text-amber-200/70">
                          Arena: {mapName} • Eerst tot 3 KO’s
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(!isHost || room.status === 'active') && (
                          <button
                            type="button"
                            onClick={() => onAcceptShowdown(room)}
                            className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-b from-[#E8711A] to-[#B04310] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                          >
                            <Swords size={13} /> {room.status === 'active' ? 'Start duel' : 'Accepteren'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeclineShowdown(room.id)}
                          className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-red-200 hover:bg-red-500/25 cursor-pointer"
                        >
                          Sluit
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
          {/* Quick Showdown vs BOT */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-400/45 bg-gradient-to-r from-orange-950/55 to-[#2b1a10] px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/25 border border-orange-400/50 text-orange-300">
                <Bot size={20} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-white">Showdown 1v1 tegen BOT</div>
                <div className="text-[11px] text-amber-200/75">
                  Verrassende held &amp; skin — past zich aan jouw niveau aan!
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onPlayVsBot(selectedMapId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#E8711A] to-[#9A3A0E] px-3.5 py-2 text-xs font-black text-white shadow hover:brightness-110 cursor-pointer shrink-0"
            >
              <Swords size={14} /> Speel tegen BOT
            </button>
          </div>

          {!user ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
              <div className="text-xs font-bold text-amber-100">
                Log in met Google om je eigen vriendcode te krijgen en vrienden toe te voegen.
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-[#231407] cursor-pointer"
              >
                <LogIn size={14} /> Inloggen
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-2xl border border-sky-400/25 bg-[#231810] px-4 py-3">
                <div>
                  <div className="text-[11px] font-bold text-sky-300/90">Jouw vriendcode</div>
                  <div className="text-lg font-black tracking-widest text-white">{myCode}</div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/20 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Gekopieerd' : 'Kopieer code'}
                </button>
              </div>

              <form onSubmit={handleAddByCode} className="flex gap-2">
                <input
                  type="text"
                  value={friendCodeInput}
                  onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                  placeholder="Vriendcode invullen (bijv. AB12CD)"
                  className="flex-1 min-w-0 rounded-xl border border-sky-300/30 bg-[#140d08] px-3 py-2 text-xs font-bold tracking-wider text-white placeholder:font-normal placeholder:tracking-normal placeholder:text-amber-100/40 outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={addingCode || friendCodeInput.trim().length < 4}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-black text-[#082032] hover:bg-sky-400 cursor-pointer disabled:opacity-45 shrink-0"
                >
                  <UserPlus size={13} /> {addingCode ? 'Zoeken...' : 'Voeg toe'}
                </button>
              </form>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2 text-xs font-bold text-red-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3.5 py-2 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}

          {/* Incoming requests */}
          {incoming.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                Inkomende verzoeken ({incoming.length})
              </h3>
              {incoming.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-[#2a1d13] p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProfileIcon iconId={r.fromIcon} size={22} />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate">{r.fromName}</div>
                      <div className="text-[11px] text-amber-200/70 truncate">
                        {getProfileTitleById(r.fromTitle).label}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAccept(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-[#0d2214] cursor-pointer"
                    >
                      <Check size={13} /> Accepteren
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(r.id)}
                      className="rounded-lg bg-white/10 p-1.5 text-red-200 hover:bg-red-500/25 cursor-pointer"
                      aria-label="Weigeren"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Accepted friends */}
          {user && (
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                Mijn vrienden ({accepted.length})
              </h3>
              {accepted.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#261a11] py-6 text-center text-xs text-amber-100/60">
                  Nog geen vrienden — zoek hieronder een speler om toe te voegen!
                </div>
              ) : (
                accepted.map((r) => {
                  const otherUid = r.fromUid === user.uid ? r.toUid : r.fromUid;
                  const otherName = r.fromUid === user.uid ? r.toName : r.fromName;
                  const otherIcon = r.fromUid === user.uid ? r.toIcon : r.fromIcon;
                  const otherTitle = r.fromUid === user.uid ? r.toTitle : r.fromTitle;
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#261a11] p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ProfileIcon iconId={otherIcon} size={22} />
                        <div className="min-w-0">
                          <div className="text-sm font-black text-white truncate">{otherName}</div>
                          <div className="text-[11px] text-amber-200/70 truncate">
                            {getProfileTitleById(otherTitle).label}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            setError(null);
                            try {
                              await onChallengeFriend(otherUid, otherName, selectedMapId);
                              setNotice(`1v1 Showdown uitdaging gestuurd naar ${otherName}!`);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'Uitdagen mislukt.');
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-b from-[#E8711A] to-[#B04310] px-2.5 py-1.5 text-[11px] font-black text-white shadow hover:brightness-110 cursor-pointer"
                        >
                          <Swords size={12} /> Daag uit (1v1)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(r.id)}
                          className="rounded-lg bg-white/10 p-1.5 text-red-200 hover:bg-red-500/25 cursor-pointer"
                          aria-label="Verwijderen"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Outgoing */}
          {outgoing.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-200/70">
                Verzonden verzoeken ({outgoing.length})
              </h3>
              {outgoing.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl bg-[#231810] px-3 py-2 text-xs"
                >
                  <span className="font-bold text-amber-100">
                    Wachten op {r.toName}...
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(r.id)}
                    className="text-red-300 hover:text-red-200 font-bold cursor-pointer"
                  >
                    Annuleer
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Search & Add Players */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-200">
              Spelers zoeken &amp; toevoegen
            </h3>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-200/60" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Zoek op spelersnaam of vriendcode..."
                className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>

            {loading ? (
              <div className="py-6 text-center text-xs text-amber-200/70">Zoeken...</div>
            ) : filteredProfiles.length === 0 ? (
              <div className="py-6 text-center text-xs text-amber-100/55">
                Geen andere spelers gevonden
              </div>
            ) : (
              <div className="space-y-2">
                {filteredProfiles.slice(0, 12).map((p) => (
                  <div
                    key={p.uid}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#261a11] p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProfileIcon iconId={p.iconId} size={22} />
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">
                          {p.displayName}{' '}
                          <span className="text-[10px] font-bold text-amber-300/75">
                            #{p.friendCode}
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-200/70 truncate">
                          {getProfileTitleById(p.titleId).label} • {getHeroName(p.heroId)} • Lvl{' '}
                          {p.highestLevel}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!user}
                      onClick={() => handleSend(p)}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-black text-[#0a1d2a] hover:bg-sky-400 cursor-pointer disabled:opacity-40"
                    >
                      <UserPlus size={13} /> Toevoegen
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
