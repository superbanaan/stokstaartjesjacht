import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bot,
  Check,
  Clock,
  Copy,
  Flame,
  Heart,
  Home,
  LogIn,
  Play,
  Shield,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { MAPS } from '../game/catalog';
import { MapId, MatchModifier, PlayerProgress, ShowdownRules } from '../game/types';
import {
  createGameLobby,
  GameLobbyDoc,
  joinGameLobbyByCode,
  leaveGameLobby,
  LobbyMode,
  normalizeLobbyCode,
  startGameLobby,
  updateGameLobbySettings,
} from '../firebase/lobby';
import { formatSocialError } from '../firebase/social';

interface LobbyModalProps {
  open: boolean;
  user: User | null;
  progress: PlayerProgress;
  activeLobby: GameLobbyDoc | null;
  rules: ShowdownRules;
  initialMode?: LobbyMode;
  onRulesChange: (rules: ShowdownRules) => void;
  onLobbyChange: (lobby: GameLobbyDoc | null) => void;
  onStartBotShowdown: (rules: ShowdownRules) => void;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onGoLobby?: () => void;
}

const TIME_OPTIONS = [
  { value: 0, label: 'Uit' },
  { value: 1, label: '1m' },
  { value: 2, label: '2m' },
  { value: 3, label: '3m' },
  { value: 5, label: '5m' },
  { value: 10, label: '10m' },
];

const ROUND_OPTIONS = [
  { value: 0, label: 'Uit' },
  { value: 1, label: '1' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 7, label: '7' },
  { value: 10, label: '10' },
];

const MODIFIERS: Array<{ id: MatchModifier; label: string; sub: string; icon: React.ReactNode }> = [
  { id: 'normal', label: 'Normaal', sub: 'Klassiek', icon: <Shield size={14} /> },
  { id: 'turbo', label: 'Turbo', sub: 'Extra snel', icon: <Zap size={14} /> },
  { id: 'power', label: 'Kracht', sub: 'Hoge schade', icon: <Flame size={14} /> },
  { id: 'extra_life', label: 'Extra leven', sub: 'Meer HP', icon: <Heart size={14} /> },
];

export const LobbyModal: React.FC<LobbyModalProps> = ({
  open,
  user,
  progress,
  activeLobby,
  rules,
  initialMode = 'showdown',
  onRulesChange,
  onLobbyChange,
  onStartBotShowdown,
  onSignIn,
  onClose,
  onGoLobby,
}) => {
  const [selectedMode, setSelectedMode] = useState<LobbyMode>(initialMode);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sync mode when modal opens fresh without an active lobby
  React.useEffect(() => {
    if (open && !activeLobby) {
      setSelectedMode(initialMode);
      setError(null);
      setNotice(null);
    }
  }, [open, initialMode, activeLobby]);

  if (!open) return null;

  const isHost = Boolean(user && activeLobby && activeLobby.hostUid === user.uid);
  const effectiveMode: LobbyMode = activeLobby ? activeLobby.mode : selectedMode;
  const effectiveRules: ShowdownRules = activeLobby
    ? {
        mapId: activeLobby.mapId,
        timeLimitMinutes: activeLobby.timeLimitMinutes,
        targetRounds: activeLobby.targetRounds,
        modifier: activeLobby.modifier,
      }
    : rules;

  const myName = progress.displayName || user?.displayName?.slice(0, 24) || 'Stokstaart';
  const mapObj = MAPS.find((m) => m.id === effectiveRules.mapId) ?? MAPS[0];
  const modObj = MODIFIERS.find((m) => m.id === effectiveRules.modifier) ?? MODIFIERS[0];

  const applySettingPatch = async (patch: Partial<ShowdownRules> & { mode?: LobbyMode }) => {
    setError(null);
    const nextMode = patch.mode ?? effectiveMode;
    const nextRules: ShowdownRules = {
      mapId: patch.mapId ?? effectiveRules.mapId,
      timeLimitMinutes: patch.timeLimitMinutes ?? effectiveRules.timeLimitMinutes,
      targetRounds: patch.targetRounds ?? effectiveRules.targetRounds,
      modifier: patch.modifier ?? effectiveRules.modifier,
    };
    if (!activeLobby) {
      if (patch.mode) setSelectedMode(patch.mode);
      onRulesChange(nextRules);
      return;
    }
    if (!isHost) return;
    try {
      await updateGameLobbySettings(activeLobby.code, {
        mode: nextMode,
        ...nextRules,
      });
    } catch (err) {
      setError(formatSocialError(err, 'Kon spelopties niet opslaan.'));
    }
  };

  const handleCreateLobby = async () => {
    if (!user) {
      setError('Log eerst in met Google om een lobby-code te maken.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const lobby = await createGameLobby({
        hostName: myName,
        mode: selectedMode,
        mapId: rules.mapId,
        timeLimitMinutes: rules.timeLimitMinutes,
        targetRounds: rules.targetRounds,
        modifier: rules.modifier,
      });
      onLobbyChange(lobby);
      setNotice(`Lobby aangemaakt! Deel code ${lobby.code} met je vriend.`);
    } catch (err) {
      setError(formatSocialError(err, 'Lobby aanmaken mislukt.'));
    } finally {
      setBusy(false);
    }
  };

  const handleJoinLobby = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Log eerst in met Google om met een code mee te doen.');
      return;
    }
    const clean = normalizeLobbyCode(joinCodeInput);
    if (clean.length < 4) {
      setError('Typ een geldige lobby-code van 6 tekens in.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const lobby = await joinGameLobbyByCode(clean, myName);
      onLobbyChange(lobby);
      setJoinCodeInput('');
      setNotice(`Je zit nu in lobby ${lobby.code}!`);
    } catch (err) {
      setError(formatSocialError(err, 'Kon niet deelnemen aan deze lobby.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!activeLobby) return;
    try {
      await navigator.clipboard.writeText(activeLobby.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleStartOnline = async () => {
    if (!activeLobby || !isHost) return;
    if (!activeLobby.guestUid) {
      setError('Wacht tot speler 2 jouw lobby-code heeft ingevuld.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await startGameLobby(activeLobby.code);
    } catch (err) {
      setError(formatSocialError(err, 'Kon het spel niet starten.'));
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!activeLobby) return;
    setBusy(true);
    try {
      await leaveGameLobby(activeLobby);
      onLobbyChange(null);
      setNotice(null);
    } finally {
      setBusy(false);
    }
  };

  const ruleSummary = [
    effectiveMode === 'showdown'
      ? `Tijd: ${effectiveRules.timeLimitMinutes === 0 ? 'Uit' : `${effectiveRules.timeLimitMinutes} min`}`
      : 'Samen overleven',
    effectiveMode === 'showdown'
      ? `Rondes: ${effectiveRules.targetRounds === 0 ? 'Uit' : effectiveRules.targetRounds}`
      : null,
    mapObj.name,
    modObj.label,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-5">
      <div className="flex w-full max-w-2xl max-h-[92dvh] flex-col overflow-hidden rounded-3xl border-2 border-amber-300/40 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#2a1d13] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-gradient-to-b from-orange-400 to-orange-700 text-white shadow">
              {effectiveMode === 'duo_survivor' ? <Users size={20} /> : <Swords size={20} />}
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-black tracking-tight truncate">
                Spel-Lobby &amp; Opties
              </h2>
              <p className="text-xs text-amber-100/70 truncate">
                Maak of join een lobby met code · kies zelf tijd, rondes en modus
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onGoLobby && (
              <button
                type="button"
                onClick={onGoLobby}
                className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-amber-300/30 bg-[#3a2617] px-3 py-2 text-xs font-black text-amber-100 hover:bg-[#4b311e] cursor-pointer"
              >
                <Home size={14} /> Menu
              </button>
            )}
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

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-400/50 bg-red-950/60 px-3.5 py-2.5 text-xs font-bold text-red-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-xl border border-emerald-400/50 bg-emerald-950/50 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}

          {/* Mode Selector (Host can switch in waiting room; read-only for Guest) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={Boolean(activeLobby && !isHost)}
              onClick={() => void applySettingPatch({ mode: 'showdown' })}
              className={`rounded-2xl border-2 p-3 text-left transition cursor-pointer disabled:cursor-default ${
                effectiveMode === 'showdown'
                  ? 'border-orange-400 bg-gradient-to-br from-orange-500/30 to-amber-900/35 shadow-md'
                  : 'border-[#0e0804] bg-[#25180f] hover:border-amber-300/40'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <Swords size={17} className="text-orange-400" />
                <span>Showdown 1v1</span>
              </div>
              <div className="mt-1 text-[11px] font-bold text-amber-100/75">
                Tegen vriend (code) of BOT
              </div>
            </button>

            <button
              type="button"
              disabled={Boolean(activeLobby && !isHost)}
              onClick={() => void applySettingPatch({ mode: 'duo_survivor' })}
              className={`rounded-2xl border-2 p-3 text-left transition cursor-pointer disabled:cursor-default ${
                effectiveMode === 'duo_survivor'
                  ? 'border-emerald-400 bg-gradient-to-br from-emerald-500/30 to-teal-900/35 shadow-md'
                  : 'border-[#0e0804] bg-[#25180f] hover:border-emerald-300/40'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <Users size={17} className="text-emerald-400" />
                <span>Duo Survivor</span>
              </div>
              <div className="mt-1 text-[11px] font-bold text-emerald-200/90">
                2 spelers samen · geen bot
              </div>
            </button>
          </div>

          {/* Active Waiting Room Banner with Big Join Code */}
          {activeLobby && (
            <div className="rounded-2xl border-2 border-amber-400/60 bg-gradient-to-b from-[#332114] to-[#23150b] p-4 space-y-3 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                    Jouw lobby-code (deel met speler 2)
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-mono-num text-3xl font-black tracking-[0.18em] text-white">
                      {activeLobby.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300/40 bg-amber-500/20 px-3 py-1.5 text-xs font-black text-amber-100 hover:bg-amber-500/30 cursor-pointer"
                    >
                      {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
                      <span>{copied ? 'Gekopieerd!' : 'Kopieer'}</span>
                    </button>
                  </div>
                </div>
                <span className="rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3 py-1 text-xs font-black text-emerald-200">
                  {activeLobby.guestUid ? '2/2 spelers klaar' : '1/2 wacht op vriend…'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-amber-300/30 bg-[#180f08] p-2.5">
                  <div className="text-[10px] font-black uppercase text-amber-300">Speler 1 (Host)</div>
                  <div className="mt-0.5 truncate text-sm font-black text-white">
                    {activeLobby.hostName}
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-2.5 ${
                    activeLobby.guestUid
                      ? 'border-emerald-400/40 bg-[#11241c]'
                      : 'border-dashed border-amber-200/25 bg-[#180f08]/60'
                  }`}
                >
                  <div className="text-[10px] font-black uppercase text-emerald-300">Speler 2</div>
                  <div className="mt-0.5 truncate text-sm font-black text-white">
                    {activeLobby.guestUid ? activeLobby.guestName : 'Wacht op code…'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isHost ? (
                  <button
                    type="button"
                    disabled={busy || !activeLobby.guestUid}
                    onClick={() => void handleStartOnline()}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#1f0c03] border-b-[4px] bg-gradient-to-b from-[#F48422] via-[#C94F12] to-[#7A320E] py-3 text-sm font-black uppercase text-white shadow hover:brightness-110 disabled:opacity-45 cursor-pointer"
                  >
                    <Play size={16} fill="currentColor" />
                    <span>
                      {activeLobby.guestUid ? 'Start spel samen!' : 'Wacht op speler 2…'}
                    </span>
                  </button>
                ) : (
                  <div className="flex-1 rounded-xl border border-sky-400/35 bg-sky-950/40 py-2.5 px-3 text-center text-xs font-black text-sky-200">
                    Wacht tot {activeLobby.hostName} op Start drukt…
                  </div>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleLeave()}
                  className="rounded-xl border border-red-400/40 bg-red-950/50 px-4 py-3 text-xs font-black text-red-200 hover:bg-red-900/60 cursor-pointer"
                >
                  Verlaat
                </button>
              </div>
            </div>
          )}

          {/* Rules / Match Settings */}
          <div className="rounded-2xl border border-amber-200/15 bg-[#25180f] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                Spelopties
              </div>
              <div className="text-[11px] font-bold text-amber-100/75 truncate">
                {ruleSummary}
              </div>
            </div>

            {effectiveMode === 'showdown' && (
              <>
                {/* Minutes Toggle */}
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-100/90">
                    <Clock size={13} className="text-sky-300" />
                    <span>Tijdslimiet (minuten)</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {TIME_OPTIONS.map((opt) => {
                      const active = effectiveRules.timeLimitMinutes === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={Boolean(activeLobby && !isHost)}
                          onClick={() => void applySettingPatch({ timeLimitMinutes: opt.value })}
                          className={`rounded-xl border-2 py-2 text-xs font-black transition cursor-pointer disabled:cursor-default ${
                            active
                              ? 'border-sky-300 bg-sky-500/30 text-white shadow'
                              : 'border-[#0e0804] bg-[#180f08] text-amber-100/75 hover:border-amber-300/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Rounds / KO target Toggle */}
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-100/90">
                    <Swords size={13} className="text-orange-300" />
                    <span>Aantal rondes (KO&apos;s om te winnen)</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {ROUND_OPTIONS.map((opt) => {
                      const active = effectiveRules.targetRounds === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={Boolean(activeLobby && !isHost)}
                          onClick={() => void applySettingPatch({ targetRounds: opt.value })}
                          className={`rounded-xl border-2 py-2 text-xs font-black transition cursor-pointer disabled:cursor-default ${
                            active
                              ? 'border-orange-300 bg-orange-500/30 text-white shadow'
                              : 'border-[#0e0804] bg-[#180f08] text-amber-100/75 hover:border-amber-300/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {effectiveRules.timeLimitMinutes === 0 && effectiveRules.targetRounds === 0 && (
                    <div className="mt-1.5 text-[11px] font-bold text-amber-300">
                      Tijd én rondes staan uit: eindeloos oefenduel (stop via pauze of lobby).
                    </div>
                  )}
                </div>
              </>
            )}

            {effectiveMode === 'duo_survivor' && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/35 px-3 py-2 text-xs font-bold text-emerald-200">
                Duo Survivor: jullie overleven samen tegen steeds sterkere golven vijanden!
                Dit kan <strong>alleen met 2 echte spelers</strong> (niet met een bot).
              </div>
            )}

            {/* Extra Modifiers */}
            <div>
              <div className="mb-1.5 text-xs font-bold text-amber-100/90">
                Bonus speloptie
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {MODIFIERS.map((mod) => {
                  const active = effectiveRules.modifier === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      disabled={Boolean(activeLobby && !isHost)}
                      onClick={() => void applySettingPatch({ modifier: mod.id })}
                      className={`flex flex-col items-start rounded-xl border-2 px-2.5 py-2 text-left transition cursor-pointer disabled:cursor-default ${
                        active
                          ? 'border-amber-300 bg-amber-500/25 text-white shadow'
                          : 'border-[#0e0804] bg-[#180f08] text-amber-100/75 hover:border-amber-300/40'
                      }`}
                    >
                      <div className="flex items-center gap-1 text-xs font-black">
                        {mod.icon}
                        <span>{mod.label}</span>
                      </div>
                      <div className="text-[10px] font-bold opacity-75">{mod.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Map Selector */}
            <div>
              <div className="mb-1.5 text-xs font-bold text-amber-100/90">Arena / Map</div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {MAPS.map((m) => {
                  const active = effectiveRules.mapId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={Boolean(activeLobby && !isHost)}
                      onClick={() => void applySettingPatch({ mapId: m.id as MapId })}
                      className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition cursor-pointer disabled:cursor-default ${
                        active
                          ? 'border-amber-300 bg-amber-500/30 text-white'
                          : 'border-[#0e0804] bg-[#180f08] text-amber-100/75 hover:border-amber-300/40'
                      }`}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Code Creation / Join Section (when NOT currently inside an active lobby) */}
          {!activeLobby && (
            <div className="space-y-3">
              {user ? (
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCreateLobby()}
                    className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-[#120b06] border-b-[5px] border-b-emerald-950 bg-gradient-to-b from-emerald-400 to-emerald-600 p-4 text-center text-white shadow-lg hover:brightness-110 active:translate-y-0.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <Users size={22} />
                    <span className="text-sm font-black uppercase">Maak lobby &amp; krijg code</span>
                    <span className="text-[11px] font-bold text-emerald-50/90">
                      {selectedMode === 'duo_survivor'
                        ? 'Duo Survivor (2 spelers)'
                        : '1v1 Showdown met jouw regels'}
                    </span>
                  </button>

                  <form
                    onSubmit={(e) => void handleJoinLobby(e)}
                    className="flex flex-col justify-between gap-2 rounded-2xl border-2 border-sky-400/40 bg-[#152230] p-3.5"
                  >
                    <label
                      htmlFor="lobby-code-input"
                      className="text-xs font-black uppercase text-sky-300"
                    >
                      Deelnemen met code
                    </label>
                    <input
                      id="lobby-code-input"
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(normalizeLobbyCode(e.target.value))}
                      placeholder="BIJV. AB3K9R"
                      maxLength={8}
                      className="w-full rounded-xl border border-sky-300/35 bg-[#0d1620] px-3 py-2 font-mono-num text-base font-black uppercase tracking-[0.16em] text-white placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-sky-200/40 outline-none focus:border-sky-300"
                    />
                    <button
                      type="submit"
                      disabled={busy || joinCodeInput.length < 4}
                      className="w-full rounded-xl bg-sky-500 py-2 text-xs font-black uppercase text-white hover:bg-sky-400 disabled:opacity-45 cursor-pointer"
                    >
                      Deelnemen
                    </button>
                  </form>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-400/45 bg-orange-950/35 p-4">
                  <div className="text-xs text-amber-100/90 max-w-sm">
                    <strong className="text-white block text-sm">
                      Log in voor een lobby-code
                    </strong>
                    Met Google-login krijg je direct een eigen code om samen Showdown of Duo Survivor te spelen (en je krijgt de exclusieve Grijze hoodie!).
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-orange-400 to-orange-600 px-4 py-2.5 text-xs font-black text-white shadow hover:brightness-110 cursor-pointer"
                  >
                    <LogIn size={15} /> Inloggen met Google
                  </button>
                </div>
              )}

              {/* Direct Play vs Bot — ONLY for Showdown (strictly forbidden for Duo Survivor!) */}
              {selectedMode === 'showdown' && (
                <button
                  type="button"
                  onClick={() => onStartBotShowdown(rules)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#1f0c03] border-b-[5px] border-b-[#421906] bg-gradient-to-b from-[#F48422] via-[#C94F12] to-[#7A320E] py-3.5 text-base font-black uppercase tracking-wide text-white shadow-xl hover:brightness-110 active:translate-y-0.5 transition cursor-pointer"
                >
                  <Bot size={20} />
                  <span>
                    Speel Showdown tegen BOT (
                    {rules.timeLimitMinutes === 0 ? 'geen tijd' : `${rules.timeLimitMinutes}m`} ·{' '}
                    {rules.targetRounds === 0 ? 'geen rondes' : `${rules.targetRounds}r`})
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
