import React, { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Flame,
  Hand,
  Lock,
  MapPin,
  Music,
  Newspaper,
  Play,
  Settings2,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Sword,
  Swords,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getHeroById,
  getMapForLevel,
  getProfileTitleById,
  HEROES,
  MAPS,
} from '../game/catalog';
import {
  AvatarIconId,
  GameMode,
  HeroId,
  MapId,
  OutfitId,
  PlayerProgress,
} from '../game/types';
import { ClubDoc } from '../firebase/social';
import { Hero3DCanvas, HeroEmote } from './Hero3DCanvas';
import { ProfileIcon } from './ProfileIcon';

interface TitleOverlayProps {
  progress: PlayerProgress;
  selectedStartLevel: number;
  selectedGameMode: GameMode;
  equippedHero: HeroId;
  equippedOutfit: OutfitId;
  activeClub: ClubDoc | null;
  pendingShowdownCount: number;
  canInstallApp: boolean;
  isAppInstalled: boolean;
  installTip: string | null;
  muted: boolean;
  isTouchDevice: boolean;
  onSelectStartLevel: (level: number) => void;
  onSelectGameMode: (mode: GameMode) => void;
  onCycleHero: () => void;
  onStart: () => void;
  onPlayVsBot: () => void;
  onOpenHeroes: () => void;
  onOpenNews: () => void;
  onOpenClubs: () => void;
  onOpenFriends: () => void;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenReview: () => void;
  onInstallApp: () => void;
  onOpenAudio: () => void;
  onToggleMute: () => void;
}

const BIOME_BG: Record<MapId, string> = {
  savanna: 'radial-gradient(ellipse at 50% 42%, #7a5228 0%, #3b2412 58%, #1d1108 100%)',
  jungle: 'radial-gradient(ellipse at 50% 42%, #285d35 0%, #14331d 58%, #0a1b0f 100%)',
  desert: 'radial-gradient(ellipse at 50% 42%, #9a6d33 0%, #4d3216 58%, #211408 100%)',
  tundra: 'radial-gradient(ellipse at 50% 42%, #3a607d 0%, #1c3144 58%, #0c1722 100%)',
  mountains: 'radial-gradient(ellipse at 50% 42%, #4a5561 0%, #242b33 58%, #11151a 100%)',
  swamp: 'radial-gradient(ellipse at 50% 42%, #364e32 0%, #1b2819 58%, #0d140c 100%)',
  volcano: 'radial-gradient(ellipse at 50% 42%, #702d1b 0%, #36140c 58%, #170804 100%)',
  ocean: 'radial-gradient(ellipse at 50% 42%, #1d6475 0%, #0e3542 58%, #071b24 100%)',
  bamboo: 'radial-gradient(ellipse at 50% 42%, #3e6638 0%, #1f361c 58%, #0e1a0d 100%)',
  nightwood: 'radial-gradient(ellipse at 50% 42%, #32315c 0%, #171630 58%, #0b0a1a 100%)',
  crystal: 'radial-gradient(ellipse at 50% 42%, #245e78 0%, #112e3d 58%, #081821 100%)',
  sky_ruins: 'radial-gradient(ellipse at 50% 42%, #4d6fa3 0%, #223554 58%, #0f192b 100%)',
  shadow_citadel: 'radial-gradient(ellipse at 50% 42%, #4c2d5c 0%, #23142e 58%, #0e0814 100%)',
};

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  progress,
  selectedStartLevel,
  selectedGameMode,
  equippedHero,
  equippedOutfit,
  activeClub,
  pendingShowdownCount,
  canInstallApp,
  isAppInstalled,
  installTip,
  muted,
  onSelectStartLevel,
  onSelectGameMode,
  onCycleHero,
  onStart,
  onPlayVsBot,
  onOpenHeroes,
  onOpenNews,
  onOpenClubs,
  onOpenFriends,
  onOpenProfile,
  onOpenShop,
  onOpenLeaderboard,
  onOpenReview,
  onInstallApp,
  onOpenAudio,
  onToggleMute,
}) => {
  const [emote, setEmote] = useState<HeroEmote>('wave');
  const [biomeListOpen, setBiomeListOpen] = useState(false);
  const [previewHoodie, setPreviewHoodie] = useState(
    equippedHero === 'meerkat' && equippedOutfit === 'default'
  );

  const selectedMap = getMapForLevel(selectedStartLevel);
  const heroDef = getHeroById(equippedHero);
  const displayName = progress.displayName || 'Stokstaart';
  const titleDef = getProfileTitleById(progress.profileTitle);
  const iconId = (progress.profileIcon || 'meerkat') as AvatarIconId;
  const checkpointLevel = Math.max(1, progress.lastCheckpointLevel ?? 1);
  const unlockedHeroesCount = HEROES.filter((h) => h.unlockLevel <= progress.highestLevel).length;

  const shownOutfit: OutfitId =
    previewHoodie && equippedOutfit === 'default' ? 'grey_hoodie' : equippedOutfit;

  const triggerEmote = (next: HeroEmote) => {
    setEmote('idle');
    requestAnimationFrame(() => setEmote(next));
  };

  const modes: Array<{
    id: GameMode;
    label: string;
    sub: string;
    icon: React.ReactNode;
    accent: string;
    badge?: number;
  }> = [
    {
      id: 'story',
      label: 'Verhaal',
      sub: 'Red dieren',
      icon: <Compass size={16} />,
      accent: 'text-amber-300',
    },
    {
      id: 'survival',
      label: 'Overleving',
      sub: 'Zo lang mogelijk',
      icon: <Flame size={16} />,
      accent: 'text-rose-300',
    },
    {
      id: 'club_arena',
      label: 'Club Arena',
      sub: activeClub ? `[${activeClub.tag}] Arena` : 'Grote co-op map',
      icon: <Users size={16} />,
      accent: 'text-emerald-300',
    },
    {
      id: 'showdown',
      label: 'Showdown',
      sub: 'Vriend of BOT 1v1',
      icon: <Swords size={16} />,
      accent: 'text-orange-300',
      badge: pendingShowdownCount > 0 ? pendingShowdownCount : undefined,
    },
  ];

  const handleModeClick = (mode: GameMode) => {
    onSelectGameMode(mode);
    if (mode === 'club_arena') onOpenClubs();
  };

  const playLabel =
    selectedGameMode === 'survival'
      ? 'Start Overleving'
      : selectedGameMode === 'club_arena'
        ? 'Open Club'
        : selectedGameMode === 'showdown'
          ? 'Speel tegen BOT'
          : 'Spelen';

  const navItems: Array<{
    label: string;
    sub: string;
    icon: React.ReactNode;
    onClick: () => void;
    accent: string;
    tag?: string;
    badgeCount?: number;
  }> = [
    {
      label: 'Helden',
      sub: `${unlockedHeroesCount}/${HEROES.length} vrijgespeeld`,
      icon: <Sparkles size={17} />,
      onClick: onOpenHeroes,
      accent: 'text-amber-300',
    },
    {
      label: 'Winkel',
      sub: 'Zwaarden, schilden & outfits',
      icon: <ShoppingBag size={17} />,
      onClick: onOpenShop,
      accent: 'text-yellow-300',
    },
    {
      label: 'Nieuws',
      sub: 'Introvideo & updates',
      icon: <Newspaper size={17} />,
      onClick: onOpenNews,
      accent: 'text-orange-300',
      tag: 'Video',
    },
    {
      label: 'Clubs',
      sub: activeClub ? `Club [${activeClub.tag}]` : 'Chat & grote arena',
      icon: <Users size={17} />,
      onClick: onOpenClubs,
      accent: 'text-emerald-300',
    },
    {
      label: 'Vrienden',
      sub: 'Samen & 1v1 Showdown',
      icon: <UserPlus size={17} />,
      onClick: onOpenFriends,
      accent: 'text-sky-300',
      badgeCount: pendingShowdownCount > 0 ? pendingShowdownCount : undefined,
    },
    {
      label: 'Ranglijst',
      sub: 'Top 25 spelers',
      icon: <Trophy size={17} />,
      onClick: onOpenLeaderboard,
      accent: 'text-amber-200',
    },
    {
      label: 'Beoordelen',
      sub: '1–5 sterren & feedback',
      icon: <Star size={17} className="fill-amber-300/30" />,
      onClick: onOpenReview,
      accent: 'text-amber-300',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col md:flex-row overflow-hidden text-[#fff6e5]"
      style={{ background: BIOME_BG[selectedMap.id] ?? BIOME_BG.savanna }}
    >
      {/* ==================== DESKTOP LEFT SIDEBAR ==================== */}
      <aside className="hidden md:flex md:w-[258px] lg:w-[280px] shrink-0 flex-col gap-3 border-r border-amber-300/20 bg-[#1a110a]/92 p-4 z-30 overflow-y-auto">
        {/* Brand emblem with Hoodie Meerkat app icon */}
        <div className="flex items-center gap-3 pb-2 border-b border-amber-200/12">
          <img
            src="./app-icon.jpg"
            alt="Dierenwacht"
            className="h-12 w-12 rounded-2xl border-2 border-amber-400/60 object-cover shadow-lg shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-black tracking-tight text-amber-300 leading-none drop-shadow">
              Dierenwacht
            </h1>
            <div className="mt-1 text-[10px] font-bold tracking-wider uppercase text-amber-100/70">
              Stokstaart &amp; Vrienden
            </div>
          </div>
        </div>

        {/* Account Profile Card */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-300/30 bg-[#261910] p-2.5 text-left hover:border-amber-300/70 hover:bg-[#312015] transition cursor-pointer shadow-md"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#130c07] border border-amber-300/35">
              <ProfileIcon iconId={iconId} size={24} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-black text-white leading-tight">
                {displayName}
              </div>
              <div className="truncate text-[11px] font-bold text-amber-300 leading-tight">
                {titleDef.label}
              </div>
            </div>
          </div>
          <ChevronRight size={15} className="text-amber-200/60 shrink-0" />
        </button>

        {/* Game Mode Selector */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-amber-200/65 px-0.5">
            Spelmodus
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {modes.map((m) => {
              const active = selectedGameMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeClick(m.id)}
                  className={`relative flex flex-col items-start gap-0.5 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-orange-400 bg-orange-500/22 shadow-inner'
                      : 'border-white/10 bg-[#261910] hover:border-amber-300/40 hover:bg-[#312015]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className={m.accent}>{m.icon}</span>
                    {m.badge && (
                      <span className="rounded-md bg-orange-500 px-1.5 py-0.5 text-[10px] font-black text-white leading-none">
                        {m.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-black text-white leading-tight mt-0.5">
                    {m.label}
                  </div>
                  <div className="text-[10px] font-semibold text-amber-100/65 leading-tight truncate w-full">
                    {m.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Biome / Map Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200/65">
              Gebied ({MAPS.length} mappen)
            </span>
            <span className="text-[10px] font-bold text-amber-300">
              Max Lvl {progress.highestLevel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBiomeListOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-300/25 bg-[#261910] px-3 py-2.5 text-left hover:border-amber-300/60 transition cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <MapPin size={15} className="text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-xs font-black text-white">{selectedMap.name}</div>
                <div className="text-[10px] font-semibold text-amber-200/70">
                  Lvl {selectedMap.startLevel}–{selectedMap.endLevel}
                </div>
              </div>
            </div>
            <ChevronDown
              size={15}
              className={`text-amber-200/70 transition-transform shrink-0 ${
                biomeListOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {biomeListOpen && (
            <div className="max-h-44 overflow-y-auto space-y-1 rounded-xl border border-amber-300/20 bg-[#140d08] p-1.5">
              {MAPS.map((m) => {
                const unlocked = progress.highestLevel >= m.startLevel;
                const active = selectedMap.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      onSelectStartLevel(m.startLevel);
                      setBiomeListOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/25 border border-amber-400/60'
                        : unlocked
                          ? 'hover:bg-[#2a1c12] border border-transparent'
                          : 'opacity-45 cursor-not-allowed border border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{m.name}</div>
                      <div className="text-[10px] text-amber-200/70">
                        {unlocked ? `Lvl ${m.startLevel}–${m.endLevel}` : `Vrij bij lvl ${m.startLevel}`}
                      </div>
                    </div>
                    {!unlocked && <Lock size={12} className="text-amber-200/50 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Primary Brown-Orange Play Button */}
        <div className="space-y-1.5 pt-2">
          {selectedGameMode === 'story' && checkpointLevel > 1 && (
            <div className="text-center text-[11px] font-bold text-emerald-300">
              Checkpoint: Lvl {checkpointLevel} (gered dier)
            </div>
          )}
          {selectedGameMode === 'showdown' && (
            <button
              type="button"
              onClick={onOpenFriends}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/18 px-4 py-2 text-xs font-black text-sky-200 hover:bg-sky-500/28 transition cursor-pointer"
            >
              <UserPlus size={14} /> Daag vriend uit (1v1)
            </button>
          )}
          <button
            type="button"
            onClick={selectedGameMode === 'showdown' ? onPlayVsBot : onStart}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#E8711A] via-[#C44D12] to-[#7A320E] px-5 py-3.5 text-base font-black text-white shadow-xl shadow-[#3d1806]/70 hover:from-[#F2822E] hover:via-[#D45A1B] hover:to-[#8C3B12] active:scale-[0.98] transition cursor-pointer"
          >
            {selectedGameMode === 'showdown' ? <Bot size={19} /> : <Play size={19} fill="currentColor" />}
            <span>{playLabel}</span>
          </button>
        </div>
      </aside>

      {/* ==================== MOBILE TOP BAR ==================== */}
      <header className="relative z-30 flex md:hidden items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="./app-icon.jpg"
            alt="Dierenwacht"
            className="h-9 w-9 rounded-xl border border-amber-400/60 object-cover shrink-0"
          />
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 rounded-xl border border-amber-300/30 bg-[#1e150e]/92 px-2 py-1 text-left cursor-pointer min-w-0"
          >
            <ProfileIcon iconId={iconId} size={18} />
            <div className="min-w-0">
              <div className="truncate text-xs font-black text-white max-w-[92px] leading-tight">
                {displayName}
              </div>
              <div className="truncate text-[9px] font-bold text-amber-300 max-w-[92px] leading-tight">
                {titleDef.label}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="rounded-lg border border-amber-300/25 bg-[#1e150e]/92 px-2 py-1 text-[11px] font-black text-amber-300">
            {progress.bananas.toLocaleString('nl-NL')} 🍌
          </div>
          <div className="rounded-lg border border-sky-300/25 bg-[#1e150e]/92 px-2 py-1 text-[11px] font-black text-sky-300">
            {progress.skinPoints ?? 0} ✦
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#1e150e]/92 text-amber-100 cursor-pointer"
            aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </header>

      {/* ==================== CENTER UNOBSTRUCTED 3D STAGE ==================== */}
      <div className="relative flex-1 min-w-0 min-h-0 flex flex-col items-center justify-end overflow-hidden">
        {/* Subtle hero / biome label */}
        <div className="pointer-events-none absolute top-2 md:top-5 inset-x-0 flex flex-col items-center z-10 px-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black tracking-wide text-amber-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
            <span>{heroDef.name}</span>
            <span className="text-amber-300/60">•</span>
            <span className="text-orange-300">
              {shownOutfit === 'grey_hoodie' ? 'Grijze hoodie' : selectedMap.name}
            </span>
          </div>
          {activeClub && (
            <div className="mt-0.5 text-[11px] font-bold text-emerald-300 drop-shadow">
              Club [{activeClub.tag}] {activeClub.name}
            </div>
          )}
        </div>

        {/* Interactive Three.js 3D Character (face fully visible, layout-isolated!) */}
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden [contain:layout_size]">
          <Hero3DCanvas
            heroId={equippedHero}
            outfitId={shownOutfit}
            mapId={selectedMap.id}
            emote={emote}
            onEmoteDone={() => setEmote('idle')}
            className="w-full h-full max-w-2xl"
          />
        </div>

        {/* Compact Emote & Outfit Controls directly under feet */}
        <div className="relative z-20 mb-2 md:mb-5 flex flex-wrap items-center justify-center gap-1.5 px-3">
          <button
            type="button"
            onClick={() => triggerEmote('wave')}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#1e150e]/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:border-amber-300/60 cursor-pointer"
          >
            <Hand size={13} className="text-amber-300" /> Zwaaien
          </button>
          <button
            type="button"
            onClick={() => triggerEmote('dance')}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#1e150e]/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:border-amber-300/60 cursor-pointer"
          >
            <Music size={13} className="text-emerald-300" /> Dansen
          </button>
          <button
            type="button"
            onClick={() => triggerEmote('attack')}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#1e150e]/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:border-amber-300/60 cursor-pointer"
          >
            <Sword size={13} className="text-orange-300" /> Aanval
          </button>
          <button
            type="button"
            onClick={() => triggerEmote('cheer')}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#1e150e]/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 hover:border-amber-300/60 cursor-pointer"
          >
            <Sparkles size={13} className="text-yellow-300" /> Juichen
          </button>

          {equippedOutfit === 'default' && (
            <button
              type="button"
              onClick={() => setPreviewHoodie((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                previewHoodie
                  ? 'border-orange-400/70 bg-orange-500/25 text-orange-200'
                  : 'border-white/15 bg-[#1e150e]/92 text-amber-100/80'
              }`}
            >
              <Shirt size={13} /> Hoodie {previewHoodie ? 'aan' : 'uit'}
            </button>
          )}

          {unlockedHeroesCount > 1 && (
            <button
              type="button"
              onClick={onCycleHero}
              className="rounded-xl border border-amber-300/35 bg-[#1e150e]/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-[#2f2116] cursor-pointer"
            >
              Volgende held
            </button>
          )}
        </div>
      </div>

      {/* ==================== DESKTOP RIGHT SIDEBAR ==================== */}
      <aside className="hidden md:flex md:w-[242px] lg:w-[264px] shrink-0 flex-col gap-2.5 border-l border-amber-300/20 bg-[#1a110a]/92 p-4 z-30 overflow-y-auto">
        {/* Currencies */}
        <div className="grid grid-cols-2 gap-2 pb-1">
          <div className="rounded-xl border border-amber-300/25 bg-[#261910] px-2.5 py-2 text-center">
            <div className="text-sm font-black text-amber-300 font-mono-num">
              {progress.bananas.toLocaleString('nl-NL')}
            </div>
            <div className="text-[10px] font-bold text-amber-100/70">Bananen</div>
          </div>
          <div className="rounded-xl border border-sky-300/25 bg-[#261910] px-2.5 py-2 text-center">
            <div className="text-sm font-black text-sky-300 font-mono-num">
              {(progress.skinPoints ?? 0).toLocaleString('nl-NL')}
            </div>
            <div className="text-[10px] font-bold text-sky-100/70">Skinpt</div>
          </div>
        </div>

        {/* Full Side Navigation */}
        <div className="space-y-1.5 flex-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#261910] px-3 py-2.5 text-left hover:border-amber-300/45 hover:bg-[#312015] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#160f09] ${item.accent}`}>
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white truncate">{item.label}</span>
                    {item.tag && (
                      <span className="rounded bg-orange-500/30 border border-orange-400/50 px-1.5 py-0.5 text-[9px] font-black uppercase text-orange-200 leading-none">
                        {item.tag}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-semibold text-amber-100/65 truncate">
                    {item.sub}
                  </div>
                </div>
              </div>
              {item.badgeCount ? (
                <span className="rounded-md bg-orange-500 px-1.5 py-0.5 text-[10px] font-black text-white shrink-0">
                  {item.badgeCount}
                </span>
              ) : (
                <ChevronRight size={14} className="text-amber-100/35 shrink-0" />
              )}
            </button>
          ))}
        </div>

        {/* Download App + Audio controls */}
        <div className="space-y-2 pt-2 border-t border-amber-200/12">
          <button
            type="button"
            onClick={onInstallApp}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-black transition cursor-pointer ${
              isAppInstalled
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : canInstallApp
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  : 'border-white/15 bg-[#261910] text-amber-100 hover:border-amber-300/45'
            }`}
          >
            <Download size={15} />
            <span>{isAppInstalled ? 'App geïnstalleerd' : 'Download app'}</span>
          </button>
          {installTip && (
            <div className="rounded-lg border border-amber-300/25 bg-[#140d08] px-2.5 py-1.5 text-[10px] leading-snug text-amber-100/85">
              {installTip}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onOpenAudio}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#261910] py-2 text-[11px] font-bold text-amber-100 hover:bg-[#312015] cursor-pointer"
            >
              <Settings2 size={14} /> Geluid
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#261910] py-2 text-[11px] font-bold text-amber-100 hover:bg-[#312015] cursor-pointer"
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {muted ? 'Uit' : 'Aan'}
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== MOBILE BOTTOM DOCK ==================== */}
      <footer
        className="relative z-30 flex md:hidden flex-col gap-2 border-t border-amber-300/20 bg-[#1a110a]/96 px-3 pt-2.5 pb-3"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {/* Expandable biome picker on mobile */}
        {biomeListOpen && (
          <div className="w-full overflow-x-auto rounded-xl border border-amber-300/30 bg-[#140d08] p-1.5">
            <div className="flex gap-1.5">
              {MAPS.map((m) => {
                const unlocked = progress.highestLevel >= m.startLevel;
                const active = selectedMap.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      onSelectStartLevel(m.startLevel);
                      setBiomeListOpen(false);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-left cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/25'
                        : unlocked
                          ? 'border-white/10 bg-[#261910]'
                          : 'border-white/5 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-[11px] font-black text-white">{m.name}</div>
                    <div className="text-[9px] text-amber-200/70">
                      {unlocked ? `Lvl ${m.startLevel}–${m.endLevel}` : `Lvl ${m.startLevel}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode row + Map + Play */}
        <div className="flex items-center gap-1.5">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeClick(m.id)}
              className={`relative flex-1 flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[10px] font-black cursor-pointer ${
                selectedGameMode === m.id
                  ? 'border-orange-400 bg-orange-500/25 text-white'
                  : 'border-white/10 bg-[#261910] text-amber-100/80'
              }`}
            >
              <span className={m.accent}>{m.icon}</span>
              <span className="truncate">{m.label}</span>
              {m.badge && (
                <span className="absolute -top-1.5 -right-1 rounded-full bg-orange-500 px-1.5 text-[9px] font-black text-white">
                  {m.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBiomeListOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/25 bg-[#261910] px-3 py-2.5 text-xs font-black text-amber-200 cursor-pointer shrink-0"
          >
            <MapPin size={14} />
            <span className="max-w-[82px] truncate">{selectedMap.name}</span>
          </button>

          <button
            type="button"
            onClick={onStart}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#E8711A] via-[#C44D12] to-[#7A320E] px-4 py-2.5 text-sm font-black text-white shadow-lg cursor-pointer"
          >
            <Play size={16} fill="currentColor" />
            {playLabel}
          </button>
        </div>

        {/* Compact hub buttons grid */}
        <div className="grid grid-cols-4 gap-1.5">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl border border-white/10 bg-[#261910] py-1.5 text-[10px] font-extrabold text-amber-50 cursor-pointer"
            >
              <span className={item.accent}>{item.icon}</span>
              <span className="truncate max-w-full px-1">{item.label}</span>
              {item.badgeCount && (
                <span className="absolute top-0.5 right-1 rounded-full bg-orange-500 px-1 text-[9px] font-black text-white">
                  {item.badgeCount}
                </span>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={onInstallApp}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-amber-400/35 bg-amber-500/15 py-1.5 text-[10px] font-extrabold text-amber-200 cursor-pointer"
          >
            <Download size={16} />
            <span>App</span>
          </button>
        </div>
        {installTip && (
          <div className="rounded-lg border border-amber-300/25 bg-[#140d08] px-2.5 py-1 text-[10px] text-amber-100/85 text-center">
            {installTip}
          </div>
        )}
      </footer>
    </div>
  );
};
