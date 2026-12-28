import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Crown,
  Home,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Search,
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
const CLUB_ICON_OPTIONS: AvatarIconId[] = [
  'hoodie_meerkat',
  'shield',
  'crown',
  'flame',
  'paw',
  'sword',
  'phoenix',
  'dragon',
  'star',
  'trophy',
  'bolt',
  'diamond',
];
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
  const [roomPane, setRoomPane] = useState<'chat' | 'members'>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTag, setCopiedTag] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Create form
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [mapId, setMapId] = useState<MapId>('savanna');
  const [accentColor, setAccentColor] = useState(ACCENT_OPTIONS[0]);
  const [clubIcon, setClubIcon] = useState<AvatarIconId>('hoodie_meerkat');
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

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clubs;
    return clubs.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [clubs, searchQuery]);

  const readyCount = useMemo(() => members.filter((m) => m.ready).length, [members]);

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
      setConfirmLeave(false);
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

  const handleCopyTag = async () => {
    if (!activeClub) return;
    try {
      await navigator.clipboard.writeText(activeClub.tag);
      setCopiedTag(true);
      setTimeout(() => setCopiedTag(false), 1800);
    } catch {
      setCopiedTag(false);
    }
  };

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
        clubIcon,
        member: myProfile,
      });
      setJoinedClubId(club.id);
      onClubChange(club);
      setName('');
      setTag('');
      setDescription('');
      setTab('room');
      setRoomPane('chat');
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
      setRoomPane('chat');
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
      setConfirmLeave(false);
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

  const previewTag = (tag || name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4) || 'CLUB').toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0804]/85 p-2.5 sm:p-4">
      <div className="flex w-full max-w-4xl max-h-[92dvh] flex-col overflow-hidden rounded-3xl border-[3px] border-[#0e0804] border-b-[6px] bg-[#1e140c] text-[#fff6e5] shadow-2xl">
        {/* Bold Green Club Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#0e0804] bg-gradient-to-r from-[#0d9e6f] via-[#047857] to-[#064e3b] px-4 sm:px-5 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-[#043628] text-emerald-300 shadow">
              <Users size={21} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight leading-none text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.4)]">
                Clubs
              </h2>
              <p className="mt-0.5 text-[11px] font-bold text-emerald-100/90 truncate">
                Samen chatten en spelen op grote club-arena’s
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#1e3529] px-3 py-1.5 text-xs font-black text-emerald-100 hover:bg-[#274636] cursor-pointer whitespace-nowrap"
              aria-label="Naar lobby"
            >
              <Home size={14} /> Lobby
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-[#172b21] text-emerald-100 hover:bg-[#223f31] cursor-pointer"
              aria-label="Sluiten"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Big Clear Navigation Tabs */}
        <div className="grid grid-cols-2 sm:flex items-center gap-2 border-b-2 border-[#0e0804] bg-[#150e09] px-4 py-2.5 shrink-0">
          {activeClub && (
            <button
              type="button"
              onClick={() => setTab('room')}
              className={`col-span-2 sm:col-span-1 rounded-xl border-2 border-[#0e0804] px-4 py-2 text-xs sm:text-sm font-black uppercase tracking-tight transition cursor-pointer ${
                tab === 'room'
                  ? 'border-b-[4px] border-b-emerald-950 bg-emerald-500 text-[#052414]'
                  : 'bg-[#251a12] text-amber-100 hover:bg-[#332419]'
              }`}
            >
              Mijn club [{activeClub.tag}]
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('browse')}
            className={`rounded-xl border-2 border-[#0e0804] px-4 py-2 text-xs sm:text-sm font-black uppercase tracking-tight transition cursor-pointer ${
              tab === 'browse'
                ? 'border-b-[4px] border-b-amber-900 bg-amber-400 text-[#261404]'
                : 'bg-[#251a12] text-amber-100 hover:bg-[#332419]'
            }`}
          >
            Zoek club ({clubs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#0e0804] px-4 py-2 text-xs sm:text-sm font-black uppercase tracking-tight transition cursor-pointer ${
              tab === 'create'
                ? 'border-b-[4px] border-b-orange-950 bg-orange-500 text-white'
                : 'bg-[#251a12] text-amber-100 hover:bg-[#332419]'
            }`}
          >
            <Plus size={15} strokeWidth={3} /> Nieuwe club
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {!user && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400/60 bg-amber-500/15 p-4">
              <div>
                <div className="text-sm font-black text-amber-200">
                  Even inloggen voor clubs
                </div>
                <div className="text-xs font-semibold text-amber-100/80">
                  Log in met Google om lid te worden, te chatten en samen te spelen.
                </div>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#0e0804] border-b-[4px] border-b-amber-900 bg-amber-400 px-4 py-2.5 text-xs font-black uppercase text-[#231407] hover:brightness-105 cursor-pointer"
              >
                <LogIn size={15} /> Inloggen
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl border-2 border-red-400/50 bg-red-950/75 px-4 py-2.5 text-xs font-bold text-red-100">
              {error}
            </div>
          )}

          {/* ==================== BROWSE CLUBS ==================== */}
          {tab === 'browse' && (
            <div className="space-y-3">
              {/* Simple Search Bar + Refresh */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-200/60"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Zoek een club op naam of tag..."
                    className="w-full rounded-xl border-2 border-[#0e0804] bg-[#140d08] py-2.5 pl-10 pr-3 text-sm font-bold text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadClubs()}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#2c1d12] text-amber-200 hover:bg-[#3a2719] cursor-pointer"
                  aria-label="Ververs clubs"
                >
                  <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                </button>
              </div>

              {loading ? (
                <div className="py-12 text-center text-sm font-black text-amber-200/75">
                  Clubs laden...
                </div>
              ) : filteredClubs.length === 0 ? (
                <div className="rounded-2xl border-2 border-[#0e0804] bg-[#261a11] p-8 text-center space-y-3">
                  <ShieldCheck size={36} className="mx-auto text-emerald-400/75" />
                  <div className="text-base font-black text-white">
                    {searchQuery.trim()
                      ? 'Geen clubs gevonden voor die zoekopdracht'
                      : 'Er zijn nog geen clubs'}
                  </div>
                  <p className="text-xs font-semibold text-amber-100/70">
                    Start zelf een club in 10 seconden en nodig je vrienden uit!
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('create')}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0e0804] border-b-[4px] border-b-orange-950 bg-orange-500 px-5 py-2.5 text-xs font-black uppercase text-white hover:brightness-110 cursor-pointer"
                  >
                    <Plus size={15} strokeWidth={3} /> Maak je eerste club
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredClubs.map((club) => {
                    const isMine = activeClub?.id === club.id;
                    return (
                      <div
                        key={club.id}
                        className={`flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#0e0804] border-b-[5px] p-4 shadow-md ${
                          isMine ? 'bg-[#173024]' : 'bg-[#2a1d13]'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0e0804] shadow-inner"
                            style={{ backgroundColor: `${club.accentColor}44` }}
                          >
                            <ProfileIcon iconId={club.clubIcon ?? 'shield'} size={32} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="rounded-md border border-black/30 px-2 py-0.5 text-[10px] font-black text-white shrink-0"
                                style={{ backgroundColor: club.accentColor }}
                              >
                                {club.tag}
                              </span>
                              <span className="truncate text-base font-black text-white leading-tight">
                                {club.name}
                              </span>
                            </div>
                            {club.description && (
                              <p className="mt-1 text-xs text-amber-100/80 line-clamp-2">
                                {club.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-extrabold text-amber-200">
                            <span>{club.memberCount}/50 leden</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={11} /> {getMapName(club.mapId)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => (isMine ? setTab('room') : handleJoin(club))}
                            className={`rounded-xl border-2 border-[#0e0804] border-b-[3px] px-4 py-2 text-xs font-black uppercase cursor-pointer shrink-0 transition active:translate-y-0.5 ${
                              isMine
                                ? 'bg-emerald-500 border-b-emerald-950 text-[#052414]'
                                : 'bg-amber-400 border-b-amber-900 text-[#261404] hover:brightness-105'
                            }`}
                          >
                            {isMine ? 'Open club' : 'Word lid'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== CREATE CLUB ==================== */}
          {tab === 'create' && (
            <form onSubmit={handleCreate} className="space-y-4">
              {/* Live Visual Preview of Your Club! */}
              <div
                className="flex items-center gap-3.5 rounded-2xl border-2 border-[#0e0804] border-b-[5px] p-4 shadow-lg"
                style={{
                  background: `linear-gradient(125deg, ${accentColor}55, #231810)`,
                }}
              >
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0e0804] shadow-md"
                  style={{ backgroundColor: `${accentColor}66` }}
                >
                  <ProfileIcon iconId={clubIcon} size={36} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-200/80">
                    Voorbeeld van jouw club
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-md border border-black/30 px-2 py-0.5 text-[11px] font-black text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      {previewTag}
                    </span>
                    <span className="truncate text-lg sm:text-xl font-black text-white">
                      {name.trim() || 'Naam van je club'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-amber-100/80">
                    Arena: {getMapName(mapId)}
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border-2 border-[#0e0804] bg-[#261a11] p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-black uppercase tracking-wide text-amber-300 block mb-1">
                      1. Naam van je club
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={32}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Bijv. De Hoodie Helden"
                      className="w-full rounded-xl border-2 border-[#0e0804] bg-[#140d08] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-wide text-amber-200/80 block mb-1">
                      Tag (optioneel)
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={tag}
                      onChange={(e) =>
                        setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                      }
                      placeholder="Auto"
                      className="w-full rounded-xl border-2 border-[#0e0804] bg-[#140d08] px-3.5 py-2.5 text-sm font-black text-white outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-wide text-amber-300 block mb-1.5">
                    2. Kies een clubicoontje
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {CLUB_ICON_OPTIONS.map((ic) => {
                      const active = clubIcon === ic;
                      return (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setClubIcon(ic)}
                          className={`flex h-12 items-center justify-center rounded-xl border-2 transition cursor-pointer ${
                            active
                              ? 'border-amber-300 bg-amber-500/30 scale-105 shadow'
                              : 'border-[#0e0804] bg-[#140d08] hover:border-amber-300/40'
                          }`}
                          aria-label={`Clubicoon ${ic}`}
                        >
                          <ProfileIcon iconId={ic} size={28} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-black uppercase tracking-wide text-amber-300 block mb-1.5">
                      3. Clubkleur
                    </label>
                    <div className="flex items-center gap-2.5">
                      {ACCENT_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAccentColor(c)}
                          className={`h-9 w-9 rounded-full border-[3px] cursor-pointer transition shadow ${
                            accentColor === c ? 'border-white scale-110' : 'border-[#0e0804] opacity-80'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Kleur ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-wide text-amber-300 block mb-1.5">
                      4. Arena-map
                    </label>
                    <select
                      value={mapId}
                      onChange={(e) => setMapId(e.target.value as MapId)}
                      className="w-full rounded-xl border-2 border-[#0e0804] bg-[#140d08] px-3 py-2.5 text-sm font-bold text-white outline-none focus:border-emerald-400"
                    >
                      {MAPS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-amber-200/75 block mb-1">
                    Korte tekst (optioneel)
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Samen spelen en lol maken!"
                    className="w-full rounded-xl border-2 border-[#0e0804] bg-[#140d08] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!user || creating}
                  className="w-full rounded-2xl border-2 border-[#0e0804] border-b-[5px] border-b-[#4a1c06] bg-gradient-to-b from-[#F48422] to-[#B8450E] py-3.5 text-base font-black uppercase tracking-wide text-white shadow-lg hover:brightness-110 active:translate-y-0.5 cursor-pointer disabled:opacity-50"
                >
                  {creating ? 'Club maken...' : 'Club aanmaken'}
                </button>
              </div>
            </form>
          )}

          {/* ==================== ACTIVE CLUB ROOM ==================== */}
          {tab === 'room' && activeClub && (
            <div className="space-y-3.5">
              {/* Clear High-Contrast Club Banner */}
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 border-[#0e0804] border-b-[5px] p-4 shadow-lg"
                style={{
                  background: `linear-gradient(125deg, ${activeClub.accentColor}55, #1d140d)`,
                }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0e0804] shadow-md"
                    style={{ backgroundColor: `${activeClub.accentColor}66` }}
                  >
                    <ProfileIcon iconId={activeClub.clubIcon ?? 'shield'} size={36} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-xl sm:text-2xl font-black text-white leading-tight drop-shadow">
                        {activeClub.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handleCopyTag()}
                        className="inline-flex items-center gap-1 rounded-lg border border-black/40 px-2 py-0.5 text-[11px] font-black text-white hover:brightness-110 cursor-pointer"
                        style={{ backgroundColor: activeClub.accentColor }}
                        title="Kopieer clubtag om te delen"
                      >
                        {copiedTag ? <Check size={11} strokeWidth={3} /> : <Copy size={11} />}
                        {copiedTag ? 'Gekopieerd!' : `#${activeClub.tag}`}
                      </button>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-extrabold text-amber-100/90">
                      <span>{members.length} leden · {readyCount} klaar</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} /> {getMapName(activeClub.mapId)}
                      </span>
                      <span>{activeClub.clubScore.toLocaleString('nl-NL')} pt</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isMember && (
                    <button
                      type="button"
                      onClick={() => onStartClubArena(activeClub)}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#0e0804] border-b-[4px] border-b-emerald-950 bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-black uppercase text-[#042412] shadow hover:brightness-110 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                    >
                      <Play size={16} fill="currentColor" /> Speel Club Arena
                    </button>
                  )}

                  {!confirmLeave ? (
                    <button
                      type="button"
                      onClick={() => setConfirmLeave(true)}
                      className="inline-flex items-center gap-1 rounded-xl border-2 border-[#0e0804] bg-[#2a1a14] px-3 py-2.5 text-xs font-bold text-red-200 hover:bg-red-900/50 cursor-pointer"
                    >
                      <LogOut size={13} /> Verlaat
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 rounded-xl border-2 border-red-400/60 bg-red-950/90 px-2.5 py-1.5">
                      <span className="text-[11px] font-bold text-red-100">Zeker?</span>
                      <button
                        type="button"
                        onClick={handleLeave}
                        className="rounded-lg bg-red-500 px-2 py-1 text-[11px] font-black text-white cursor-pointer"
                      >
                        Ja
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmLeave(false)}
                        className="rounded-lg bg-white/15 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Nee
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {isOwner && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#0e0804] bg-[#261a11] px-4 py-2.5">
                  <span className="text-xs font-black uppercase tracking-wide text-amber-300 inline-flex items-center gap-1.5">
                    <Crown size={13} /> Kies club-arena (eigenaar)
                  </span>
                  <select
                    value={activeClub.mapId}
                    onChange={(e) => handleMapChange(e.target.value as MapId)}
                    className="rounded-lg border-2 border-[#0e0804] bg-[#140d08] px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-emerald-400"
                  >
                    {MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Mobile Chat / Leden Switcher so both have full breathing room */}
              <div className="grid grid-cols-2 gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => setRoomPane('chat')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#0e0804] py-2 text-xs font-black uppercase cursor-pointer ${
                    roomPane === 'chat'
                      ? 'bg-emerald-500 text-[#052414]'
                      : 'bg-[#261a11] text-amber-100'
                  }`}
                >
                  <MessageSquare size={14} /> Chat ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRoomPane('members')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#0e0804] py-2 text-xs font-black uppercase cursor-pointer ${
                    roomPane === 'members'
                      ? 'bg-amber-400 text-[#261404]'
                      : 'bg-[#261a11] text-amber-100'
                  }`}
                >
                  <Users size={14} /> Leden ({members.length})
                </button>
              </div>

              {/* Desktop Side-by-Side: Bigger Prominent Clubchat (left/wider) + Members (right) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                {/* Live Chat (7 cols on desktop) */}
                <div
                  className={`${
                    roomPane === 'chat' ? 'flex' : 'hidden md:flex'
                  } md:col-span-7 flex-col rounded-2xl border-2 border-[#0e0804] border-b-[4px] bg-[#261a11] p-3.5`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-300">
                      <MessageSquare size={14} /> Clubchat
                    </div>
                    <button
                      type="button"
                      onClick={() => setChatRetryKey((k) => k + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#19110b] px-2.5 py-1 text-[10px] font-bold text-amber-100 hover:bg-[#2f2116] cursor-pointer"
                      aria-label="Ververs chat"
                    >
                      <RefreshCw size={11} /> Ververs
                    </button>
                  </div>

                  {chatError && (
                    <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-red-400/50 bg-red-950/75 px-3 py-1.5 text-[11px] font-bold text-red-100">
                      <span>{chatError}</span>
                      <button
                        type="button"
                        onClick={() => setChatRetryKey((k) => k + 1)}
                        className="shrink-0 rounded-md bg-red-500/30 px-2 py-0.5 text-[10px] font-black text-white cursor-pointer"
                      >
                        Opnieuw
                      </button>
                    </div>
                  )}

                  <div className="flex-1 max-h-72 min-h-[200px] overflow-y-auto space-y-2.5 rounded-xl border-2 border-[#0e0804] bg-[#140d08] p-3">
                    {!user ? (
                      <div className="py-12 text-center text-xs font-bold text-amber-100/70">
                        Log in met Google om de clubchat te lezen en mee te praten.
                      </div>
                    ) : !isMember ? (
                      <div className="py-12 text-center text-xs font-bold text-amber-100/70">
                        Word eerst lid van deze club om te chatten.
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-12 text-center text-xs font-bold text-amber-100/65">
                        Nog geen berichten — zeg hoi met een knop hieronder!
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const mine = Boolean(user && msg.uid === user.uid);
                        const sender = memberByUid.get(msg.uid);
                        const senderIcon = sender?.iconId ?? (mine ? myProfile.iconId : 'meerkat');
                        const senderIsOwner =
                          sender?.role === 'owner' || msg.uid === activeClub.ownerUid;
                        return (
                          <div
                            key={msg.id}
                            className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            {!mine && (
                              <ProfileIcon iconId={senderIcon} size={26} className="shrink-0 mb-0.5" />
                            )}
                            <div
                              className={`max-w-[82%] rounded-2xl px-3.5 py-2 shadow ${
                                mine
                                  ? 'rounded-br-sm bg-emerald-600/45 border border-emerald-400/50 text-white'
                                  : 'rounded-bl-sm bg-[#291c12] border border-amber-200/20 text-amber-50'
                              }`}
                            >
                              <div className="mb-0.5 flex items-center gap-1.5 text-[10px]">
                                <span
                                  className={`font-black ${
                                    mine ? 'text-emerald-200' : 'text-amber-300'
                                  }`}
                                >
                                  {mine ? 'Jij' : msg.displayName}
                                </span>
                                {senderIsOwner && (
                                  <Crown size={10} className="text-amber-400 shrink-0" />
                                )}
                                <span className="text-amber-100/50 ml-auto">
                                  {formatChatTime(msg.createdAt)}
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm leading-snug break-words">
                                {msg.text}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {isMember && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {QUICK_CHAT.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          disabled={sendingChat}
                          onClick={() => submitChatMessage(phrase)}
                          className="rounded-lg border border-amber-200/20 bg-[#1a110b] px-2.5 py-1 text-[11px] font-bold text-amber-100 hover:border-emerald-400/60 hover:bg-emerald-500/20 cursor-pointer disabled:opacity-40"
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSendChat} className="mt-2.5 flex gap-2">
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
                      className="flex-1 rounded-xl border-2 border-[#0e0804] bg-[#140d08] px-3.5 py-2.5 text-sm font-medium text-white outline-none focus:border-emerald-400 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!isMember || sendingChat || !chatText.trim()}
                      className="inline-flex items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[3px] border-b-emerald-950 bg-emerald-500 px-4 py-2.5 text-[#042412] hover:bg-emerald-400 cursor-pointer disabled:opacity-40"
                      aria-label="Verstuur"
                    >
                      <Send size={16} strokeWidth={2.5} />
                    </button>
                  </form>
                </div>

                {/* Members List (5 cols on desktop) */}
                <div
                  className={`${
                    roomPane === 'members' ? 'flex' : 'hidden md:flex'
                  } md:col-span-5 flex-col rounded-2xl border-2 border-[#0e0804] border-b-[4px] bg-[#261a11] p-3.5 space-y-3`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Leden ({members.length})
                    </span>
                    {myMemberDoc && (
                      <button
                        type="button"
                        onClick={handleToggleReady}
                        className={`rounded-xl border-2 border-[#0e0804] px-3 py-1 text-[11px] font-black cursor-pointer transition ${
                          myMemberDoc.ready
                            ? 'bg-emerald-500 text-[#042412]'
                            : 'bg-[#382618] text-amber-100 hover:bg-[#49321f]'
                        }`}
                      >
                        {myMemberDoc.ready ? 'Klaar ✓' : 'Zet op klaar'}
                      </button>
                    )}
                  </div>
                  {membersError && (
                    <div className="rounded-lg border border-red-400/40 bg-red-950/60 px-2.5 py-1.5 text-[11px] font-bold text-red-100">
                      {membersError}
                    </div>
                  )}
                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {members.map((m) => (
                      <div
                        key={m.uid}
                        className={`flex items-center justify-between gap-2 rounded-xl border border-[#0e0804] px-3 py-2.5 ${
                          m.ready ? 'bg-emerald-950/45' : 'bg-[#17100a]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProfileIcon iconId={m.iconId} size={28} className="shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-sm font-black text-white truncate">
                              {m.displayName}
                              {m.role === 'owner' && (
                                <Crown size={13} className="text-amber-400 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-amber-200/75 truncate">
                              {getProfileTitleById(m.titleId).label}
                            </div>
                          </div>
                        </div>
                        {m.ready ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300 shrink-0">
                            <CheckCircle2 size={12} /> Klaar
                          </span>
                        ) : (
                          <Circle size={16} className="text-white/25 shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
