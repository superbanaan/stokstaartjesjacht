import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Circle,
  Crown,
  Home,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { getProfileTitleById, MAPS } from '../game/catalog';
import { AvatarIconId, MapId, PlayerProgress } from '../game/types';
import {
  ClubDoc,
  ClubMemberDoc,
  ClubMessageDoc,
  createClub,
  fetchClubs,
  formatSocialError,
  joinClub,
  leaveClub,
  sendClubMessage,
  subscribeClubMembers,
  subscribeClubMessages,
  toggleMemberReady,
  updateClubMap,
} from '../firebase/social';
import { ProfileIcon } from './ProfileIcon';

interface ClubsModalProps {
  open: boolean;
  user: User | null;
  progress: PlayerProgress;
  activeClub: ClubDoc | null;
  onClubChange: (club: ClubDoc | null) => void;
  onStartClubArena: (club: ClubDoc) => void;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onGoLobby?: () => void;
}

const ACCENT_OPTIONS = ['#EA580C', '#16A34A', '#2563EB', '#9333EA', '#E11D48', '#0891B2'];
const QUICK_CHAT = ['Hoi!', 'Klaar?', 'Start arena!', 'Goed gespeeld!'];

function formatChatTime(date: Date | null | undefined): string {
  if (!date) return 'nu';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const ClubsModal: React.FC<ClubsModalProps> = ({
  open,
  user,
  progress,
  activeClub,
  onClubChange,
  onStartClubArena,
  onSignIn,
  onClose,
  onGoLobby,
}) => {
  const [clubs, setClubs] = useState<ClubDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'browse' | 'create' | 'room'>(activeClub ? 'room' : 'browse');

  // Create form
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [mapId, setMapId] = useState<MapId>('savanna');
  const [accentColor, setAccentColor] = useState(ACCENT_OPTIONS[0]);
  const [creating, setCreating] = useState(false);

  // Live club room state
  const [members, setMembers] = useState<ClubMemberDoc[]>([]);
  const [messages, setMessages] = useState<ClubMessageDoc[]>([]);
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [chatRetryKey, setChatRetryKey] = useState(0);
  const [joinedClubId, setJoinedClubId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const memberByUid = useMemo(() => {
    const map = new Map<string, ClubMemberDoc>();
    for (const m of members) map.set(m.uid, m);
    return map;
  }, [members]);

  const myProfile = {
    displayName: progress.displayName || user?.displayName?.slice(0, 24) || 'Stokstaart',
    iconId: (progress.profileIcon || 'hoodie_meerkat') as AvatarIconId,
    titleId: progress.profileTitle || 'scout',
    heroId: progress.equippedHero,
    outfitId: progress.equippedOutfit,
  };

  const loadClubs = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchClubs(30);
      setClubs(list);
      if (activeClub) {
        const refreshed = list.find((c) => c.id === activeClub.id);
        if (refreshed) onClubChange(refreshed);
      }
    } catch (err) {
      setError(formatSocialError(err, 'Kon clubs niet ophalen.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadClubs();
      if (activeClub) setTab('room');
    }
  }, [open]);

  useEffect(() => {
    if (!open || !activeClub) {
      setMembers([]);
      setMessages([]);
      setChatError(null);
      setMembersError(null);
      return;
    }
    setChatError(null);
    setMembersError(null);
    const unsubMembers = subscribeClubMembers(
      activeClub.id,
      (list) => {
        setMembers(list);
        setMembersError(null);
      },
      (err) => {
        setMembersError(formatSocialError(err, 'Kon ledenlijst niet live laden.'));
      }
    );
    const unsubMsgs = user
      ? subscribeClubMessages(
          activeClub.id,
          (list) => {
            setMessages(list);
            setChatError(null);
          },
          (err) => {
            setChatError(formatSocialError(err, 'Clubchat kon niet laden.'));
          }
        )
      : () => {};
    return () => {
      unsubMembers();
      unsubMsgs();
    };
  }, [open, activeClub?.id, user?.uid, chatRetryKey]);

  useEffect(() => {
    if (open && tab === 'room' && messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [open, tab, messages.length]);

  if (!open) return null;

  const isMember = Boolean(
    user &&
      activeClub &&
      (members.some((m) => m.uid === user.uid) || joinedClubId === activeClub.id)
  );
  const myMemberDoc = user ? members.find((m) => m.uid === user.uid) : undefined;
  const isOwner = Boolean(user && activeClub && activeClub.ownerUid === user.uid);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreating(true);
    setError(null);
    try {
      const club = await createClub({
        name,
        tag,
        description,
        mapId,
        accentColor,
        member: myProfile,
      });
      setJoinedClubId(club.id);
      onClubChange(club);
      setName('');
      setTag('');
      setDescription('');
      setTab('room');
      setChatRetryKey((k) => k + 1);
      await loadClubs();
    } catch (err) {
      setError(formatSocialError(err, 'Kon club niet aanmaken.'));
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (club: ClubDoc) => {
    if (!user) {
      setError('Log eerst in met Google om lid te worden van een club.');
      return;
    }
    setError(null);
    try {
      const nextCount = await joinClub(club, myProfile);
      setJoinedClubId(club.id);
      onClubChange({ ...club, memberCount: nextCount });
      setTab('room');
      setChatRetryKey((k) => k + 1);
      await loadClubs();
    } catch (err) {
      setError(formatSocialError(err, 'Kon niet toetreden tot de club.'));
    }
  };

  const handleLeave = async () => {
    if (!activeClub) return;
    setError(null);
    try {
      await leaveClub(activeClub);
      setJoinedClubId(null);
      onClubChange(null);
      setTab('browse');
      await loadClubs();
    } catch (err) {
      setError(formatSocialError(err, 'Kon club niet verlaten.'));
    }
  };

  const handleToggleReady = async () => {
    if (!activeClub || !myMemberDoc) return;
    try {
      await toggleMemberReady(activeClub.id, {
        ...myProfile,
        ready: !myMemberDoc.ready,
      });
    } catch (err) {
      setError(formatSocialError(err, 'Kon status niet wijzigen.'));
    }
  };

  const handleMapChange = async (newMapId: MapId) => {
    if (!activeClub || !isOwner) return;
    try {
      await updateClubMap(activeClub.id, newMapId);
      onClubChange({ ...activeClub, mapId: newMapId });
    } catch (err) {
      setError(formatSocialError(err, 'Kon kaart niet wijzigen.'));
    }
  };

  const submitChatMessage = async (rawText: string) => {
    if (!activeClub || !user || !isMember) return;
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setSendingChat(true);
    setChatError(null);
    try {
      await sendClubMessage(activeClub.id, myProfile.displayName, trimmed);
      setChatText('');
    } catch (err) {
      setChatError(formatSocialError(err, 'Bericht versturen mislukt.'));
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitChatMessage(chatText);
  };

  const getMapName = (mId: MapId) => MAPS.find((m) => m.id === mId)?.name ?? 'Savanne';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="flex w-full max-w-3xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#2a1d13] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users size={22} className="text-emerald-400" />
            <div>
              <h2 className="text-xl font-black tracking-tight">Clubs &amp; Grote Maps</h2>
              <p className="text-xs text-amber-100/70">
                Maak of join een club, chat live en speel samen op extra grote arena’s
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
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

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-amber-200/15 bg-[#231810] px-5 py-2.5">
          {activeClub && (
            <button
              type="button"
              onClick={() => setTab('room')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'room' ? 'bg-emerald-500 text-[#0d2214]' : 'bg-white/10 text-amber-100'
              }`}
            >
              Mijn club [{activeClub.tag}]
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('browse')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer ${
              tab === 'browse' ? 'bg-amber-500 text-[#231407]' : 'bg-white/10 text-amber-100'
            }`}
          >
            Alle clubs
          </button>
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer ${
              tab === 'create' ? 'bg-orange-500 text-white' : 'bg-white/10 text-amber-100'
            }`}
          >
            <Plus size={13} /> Club maken
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!user && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5">
              <div className="text-xs font-bold text-amber-100">
                Log in met Google om een club te maken, te chatten en samen te spelen.
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-[#231407] cursor-pointer"
              >
                <LogIn size={14} /> Inloggen
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2 text-xs font-bold text-red-200">
              {error}
            </div>
          )}

          {tab === 'browse' && (
            <div className="space-y-3">
              {loading ? (
                <div className="py-10 text-center text-sm font-bold text-amber-200/70">
                  Clubs laden...
                </div>
              ) : clubs.length === 0 ? (
                <div className="rounded-2xl border border-amber-200/15 bg-[#261a11] py-10 text-center">
                  <ShieldCheck size={28} className="mx-auto text-emerald-400/50" />
                  <div className="mt-2 text-sm font-bold text-amber-100">
                    Nog geen clubs opgericht
                  </div>
                  <p className="text-xs text-amber-100/60">
                    Wees de eerste en richt je eigen Dierenwacht-club op!
                  </p>
                </div>
              ) : (
                clubs.map((club) => {
                  const isMine = activeClub?.id === club.id;
                  return (
                    <div
                      key={club.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-[#261a11] p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-black text-white"
                            style={{ backgroundColor: club.accentColor }}
                          >
                            {club.tag}
                          </span>
                          <span className="truncate text-base font-black text-white">
                            {club.name}
                          </span>
                        </div>
                        {club.description && (
                          <p className="mt-1 text-xs text-amber-100/75 line-clamp-2">
                            {club.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-bold text-amber-200/75">
                          <span>{club.memberCount}/50 leden</span>
                          <span>Kaart: {getMapName(club.mapId)}</span>
                          <span>Clubscore: {club.clubScore.toLocaleString('nl-NL')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (isMine ? setTab('room') : handleJoin(club))}
                        className={`rounded-xl px-4 py-2 text-xs font-black cursor-pointer ${
                          isMine
                            ? 'bg-emerald-500 text-[#0d2214]'
                            : 'bg-amber-500 text-[#231407] hover:bg-amber-400'
                        }`}
                      >
                        {isMine ? 'Openen' : 'Word lid'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'create' && (
            <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-amber-200/15 bg-[#261a11] p-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-amber-200/80 block mb-1">
                    Clubnaam
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={32}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Bijv. De Hoodie Helden"
                    className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-sm font-bold text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-amber-200/80 block mb-1">
                    Tag (2-6 tekens)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={6}
                    value={tag}
                    onChange={(e) => setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="HOED"
                    className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-sm font-black text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-amber-200/80 block mb-1">
                  Beschrijving
                </label>
                <textarea
                  rows={2}
                  maxLength={180}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Samen grote maps verkennen en records breken!"
                  className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-sm text-white outline-none focus:border-amber-400 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-amber-200/80 block mb-1">
                    Favoriete grote map
                  </label>
                  <select
                    value={mapId}
                    onChange={(e) => setMapId(e.target.value as MapId)}
                    className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-sm font-bold text-white outline-none"
                  >
                    {MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.subtitle})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-amber-200/80 block mb-1">
                    Clubkleur
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {ACCENT_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAccentColor(c)}
                        className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                          accentColor === c ? 'border-white scale-110' : 'border-transparent opacity-75'
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Kleur ${c}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={!user || creating}
                className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-black text-white hover:bg-orange-400 cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Club oprichten...' : 'Club oprichten'}
              </button>
            </form>
          )}

          {tab === 'room' && activeClub && (
            <div className="space-y-4">
              {/* Banner */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 p-4"
                style={{
                  background: `linear-gradient(125deg, ${activeClub.accentColor}40, #231810)`,
                }}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[11px] font-black text-white"
                      style={{ backgroundColor: activeClub.accentColor }}
                    >
                      {activeClub.tag}
                    </span>
                    <h3 className="text-xl font-black text-white">{activeClub.name}</h3>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-bold text-amber-100/80">
                    <span>Score: {activeClub.clubScore.toLocaleString('nl-NL')}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} /> Grote Club-map: {getMapName(activeClub.mapId)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isMember && (
                    <button
                      type="button"
                      onClick={() => onStartClubArena(activeClub)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-[#0d2214] hover:bg-emerald-400 cursor-pointer"
                    >
                      <Play size={14} /> Start Grote Club-map
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLeave}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-red-200 hover:bg-red-500/25 cursor-pointer"
                  >
                    <LogOut size={13} /> Verlaten
                  </button>
                </div>
              </div>

              {isOwner && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200/15 bg-[#261a11] px-4 py-3">
                  <span className="text-xs font-bold text-amber-200">Kies club-arena:</span>
                  <select
                    value={activeClub.mapId}
                    onChange={(e) => handleMapChange(e.target.value as MapId)}
                    className="rounded-lg border border-amber-200/20 bg-[#140d08] px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    {MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Members */}
                <div className="rounded-2xl border border-amber-200/15 bg-[#261a11] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-200">
                      Leden ({members.length})
                    </span>
                    {myMemberDoc && (
                      <button
                        type="button"
                        onClick={handleToggleReady}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                          myMemberDoc.ready
                            ? 'bg-emerald-500/25 text-emerald-300'
                            : 'bg-white/10 text-amber-100'
                        }`}
                      >
                        {myMemberDoc.ready ? 'Klaar ✓' : 'Zet op klaar'}
                      </button>
                    )}
                  </div>
                  {membersError && (
                    <div className="rounded-lg border border-red-400/35 bg-red-950/50 px-2.5 py-1.5 text-[11px] font-bold text-red-200">
                      {membersError}
                    </div>
                  )}
                  <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                    {members.map((m) => (
                      <div
                        key={m.uid}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#18100a] px-2.5 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ProfileIcon iconId={m.iconId} size={22} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 text-xs font-black text-white truncate">
                              {m.displayName}
                              {m.role === 'owner' && <Crown size={11} className="text-amber-400 shrink-0" />}
                            </div>
                            <div className="text-[10px] text-amber-200/70 truncate">
                              {getProfileTitleById(m.titleId).label}
                            </div>
                          </div>
                        </div>
                        {m.ready ? (
                          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                        ) : (
                          <Circle size={15} className="text-white/25 shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Chat */}
                <div className="flex flex-col rounded-2xl border border-amber-200/15 bg-[#261a11] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-200">
                      <MessageSquare size={13} className="text-emerald-400" /> Clubchat
                    </div>
                    <button
                      type="button"
                      onClick={() => setChatRetryKey((k) => k + 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-amber-100 hover:bg-white/20 cursor-pointer"
                      aria-label="Ververs chat"
                    >
                      <RefreshCw size={11} /> Ververs
                    </button>
                  </div>

                  {chatError && (
                    <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-red-400/40 bg-red-950/60 px-2.5 py-1.5 text-[11px] font-bold text-red-200">
                      <span>{chatError}</span>
                      <button
                        type="button"
                        onClick={() => setChatRetryKey((k) => k + 1)}
                        className="shrink-0 rounded-md bg-red-500/25 px-2 py-0.5 text-[10px] font-black text-red-100 hover:bg-red-500/40 cursor-pointer"
                      >
                        Opnieuw
                      </button>
                    </div>
                  )}

                  <div className="flex-1 max-h-60 min-h-[160px] overflow-y-auto space-y-2 rounded-xl border border-white/5 bg-[#150e09] p-2.5">
                    {!user ? (
                      <div className="py-10 text-center text-xs font-bold text-amber-100/60">
                        Log in met Google om de clubchat te lezen en mee te praten.
                      </div>
                    ) : !isMember ? (
                      <div className="py-10 text-center text-xs font-bold text-amber-100/60">
                        Word eerst lid van deze club om te chatten.
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-10 text-center text-xs text-amber-100/55">
                        Nog geen berichten — zeg hoi of kies een snelbericht hieronder!
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const mine = Boolean(user && msg.uid === user.uid);
                        const sender = memberByUid.get(msg.uid);
                        const senderIcon = sender?.iconId ?? (mine ? myProfile.iconId : 'meerkat');
                        const senderIsOwner = sender?.role === 'owner' || msg.uid === activeClub.ownerUid;
                        return (
                          <div
                            key={msg.id}
                            className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            {!mine && <ProfileIcon iconId={senderIcon} size={22} className="shrink-0 mb-0.5" />}
                            <div
                              className={`max-w-[82%] rounded-2xl px-3 py-2 shadow ${
                                mine
                                  ? 'rounded-br-sm bg-emerald-600/35 border border-emerald-400/35 text-white'
                                  : 'rounded-bl-sm bg-[#241810] border border-amber-200/15 text-amber-50'
                              }`}
                            >
                              <div className="mb-0.5 flex items-center gap-1.5 text-[10px]">
                                <span className={`font-black ${mine ? 'text-emerald-200' : 'text-amber-300'}`}>
                                  {mine ? 'Jij' : msg.displayName}
                                </span>
                                {senderIsOwner && <Crown size={10} className="text-amber-400 shrink-0" />}
                                <span className="text-amber-100/45 ml-auto">
                                  {formatChatTime(msg.createdAt)}
                                </span>
                              </div>
                              <div className="text-xs leading-snug break-words">{msg.text}</div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {isMember && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK_CHAT.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          disabled={sendingChat}
                          onClick={() => submitChatMessage(phrase)}
                          className="rounded-lg border border-amber-200/20 bg-[#1a110b] px-2 py-1 text-[10px] font-bold text-amber-100/90 hover:border-emerald-400/50 hover:bg-emerald-500/15 cursor-pointer disabled:opacity-40"
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSendChat} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={chatText}
                      maxLength={240}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder={
                        !user
                          ? 'Log eerst in...'
                          : !isMember
                            ? 'Word eerst lid...'
                            : 'Typ een bericht...'
                      }
                      disabled={!isMember || sendingChat}
                      className="flex-1 rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-xs text-white outline-none focus:border-emerald-400 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!isMember || sendingChat || !chatText.trim()}
                      className="rounded-xl bg-emerald-500 px-3 py-2 text-[#0d2214] hover:bg-emerald-400 cursor-pointer disabled:opacity-40"
                      aria-label="Verstuur"
                    >
                      <Send size={14} />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
