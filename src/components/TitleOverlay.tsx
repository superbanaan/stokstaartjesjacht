import React, { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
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
  Vote,
  X,
} from 'lucide-react';
import {
  getHeroById,
  getMapForLevel,
  getProfileTitleById,
  getUnlockedHeroes,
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
import { getCurrentSeasonTheme } from '../game/season';
import { Hero3DCanvas, HeroEmote } from './Hero3DCanvas';
import { ProfileIcon } from './ProfileIcon';

const SEASON_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 11) % 96) + 2,
  size: 5 + (i % 4) * 2.5,
  duration: 7.5 + (i % 5) * 1.9,
  delay: -(i * 0.85),
}));

interface TitleOverlayProps {
  progress: PlayerProgress;
  selectedStartLevel: number;
  selectedGameMode: GameMode;
  equippedHero: HeroId;
  equippedOutfit: OutfitId;
  activeClub: ClubDoc | null;
  activeLobbyCode?: string | null;
  pendingShowdownCount: number;
  hasNewsNotification?: boolean;
  hasClubNotification?: boolean;
  hasFriendNotification?: boolean;
  latestUnreadNews?: { id: string; title: string; category: string } | null;
  onDismissNewsBanner?: () => void;
  isLoggedIn?: boolean;
  canInstallApp: boolean;
  isAppInstalled: boolean;
  installTip: string | null;
  muted: boolean;
  isTouchDevice: boolean;
  onSignIn?: () => Promise<void>;
  onSelectStartLevel: (level: number) => void;
  onPlaySpecificLevel?: (level: number) => void;
  onSelectGameMode: (mode: GameMode) => void;
  onCycleHero: () => void;
  onPrevHero?: () => void;
  onStart: () => void;
  onPlayVsBot: () => void;
  onOpenLobby: (mode?: 'showdown' | 'duo_survivor') => void;
  onOpenHeroes: () => void;
  onOpenNews: () => void;
  onOpenClubs: () => void;
  onOpenFriends: () => void;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  onOpenDailyPoll: () => void;
  dailyPollQuestion: string;
  dailyPollVoteCount?: number;
  hasDailyPollNotification?: boolean;
  onOpenLeaderboard: () => void;
  onOpenReview: () => void;
  onInstallApp: () => void;
  onOpenAudio: () => void;
  onToggleMute: () => void;
}

const BIOME_BG: Record<MapId, string> = {
  savanna: 'radial-gradient(ellipse at 50% 42%, #8a5c2b 0%, #422813 56%, #1a0f07 100%)',
  jungle: 'radial-gradient(ellipse at 50% 42%, #2c683b 0%, #15361f 56%, #09170d 100%)',
  desert: 'radial-gradient(ellipse at 50% 42%, #a87535 0%, #523516 56%, #211408 100%)',
  tundra: 'radial-gradient(ellipse at 50% 42%, #3f6a8a 0%, #1d3448 56%, #0b1620 100%)',
  mountains: 'radial-gradient(ellipse at 50% 42%, #505d6b 0%, #262d36 56%, #101419 100%)',
  swamp: 'radial-gradient(ellipse at 50% 42%, #3b5637 0%, #1c2a1a 56%, #0c130b 100%)',
  volcano: 'radial-gradient(ellipse at 50% 42%, #7c311d 0%, #3a150c 56%, #160704 100%)',
  ocean: 'radial-gradient(ellipse at 50% 42%, #1f6f82 0%, #0e3846 56%, #061922 100%)',
  bamboo: 'radial-gradient(ellipse at 50% 42%, #44703e 0%, #20391d 56%, #0d180c 100%)',
  nightwood: 'radial-gradient(ellipse at 50% 42%, #39386a 0%, #181734 56%, #0a0918 100%)',
  crystal: 'radial-gradient(ellipse at 50% 42%, #276885 0%, #123142 56%, #07161f 100%)',
  sky_ruins: 'radial-gradient(ellipse at 50% 42%, #547ab5 0%, #233859 56%, #0e1729 100%)',
  shadow_citadel: 'radial-gradient(ellipse at 50% 42%, #563268 0%, #251530 56%, #0d0713 100%)',
};

const MODE_STYLE: Record<
  GameMode,
  { band: string; border: string; iconBg: string; text: string; shortLabel: string }
> = {
  story: {
    band: 'bg-gradient-to-r from-[#f59e0b] to-[#d97706]',
    border: 'border-amber-400',
    iconBg: 'bg-[#543008]',
    text: 'text-amber-300',
    shortLabel: 'Verhaal',
  },
  survival: {
    band: 'bg-gradient-to-r from-[#f43f5e] to-[#be123c]',
    border: 'border-rose-400',
    iconBg: 'bg-[#540d1d]',
    text: 'text-rose-300',
    shortLabel: 'Overl.',
  },
  duo_survivor: {
    band: 'bg-gradient-to-r from-[#14b8a6] to-[#0f766e]',
    border: 'border-teal-300',
    iconBg: 'bg-[#083c38]',
    text: 'text-teal-200',
    shortLabel: 'Duo',
  },
  club_arena: {
    band: 'bg-gradient-to-r from-[#10b981] to-[#047857]',
    border: 'border-emerald-400',
    iconBg: 'bg-[#083f2e]',
    text: 'text-emerald-300',
    shortLabel: 'Club',
  },
  showdown: {
    band: 'bg-gradient-to-r from-[#fb923c] to-[#ea580c]',
    border: 'border-orange-400',
    iconBg: 'bg-[#5c2007]',
    text: 'text-orange-300',
    shortLabel: '1v1',
  },
};

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  progress,
  selectedGameMode,
  equippedHero,
  equippedOutfit,
  activeClub,
  activeLobbyCode = null,
  pendingShowdownCount,
  hasNewsNotification = false,
  hasClubNotification = false,
  hasFriendNotification = false,
  latestUnreadNews = null,
  onDismissNewsBanner,
  isLoggedIn = false,
  canInstallApp,
  isAppInstalled,
  installTip,
  muted,
  onSignIn,
  onSelectStartLevel,
  onPlaySpecificLevel,
  onSelectGameMode,
  onCycleHero,
  onPrevHero,
  onStart,
  onPlayVsBot,
  onOpenLobby,
  onOpenHeroes,
  onOpenNews,
  onOpenClubs,
  onOpenFriends,
  onOpenProfile,
  onOpenShop,
  onOpenDailyPoll,
  dailyPollQuestion,
  dailyPollVoteCount = 0,
  hasDailyPollNotification = false,
  onOpenLeaderboard,
  onOpenReview,
  onInstallApp,
  onOpenAudio,
  onToggleMute,
}) => {
  const [emote, setEmote] = useState<HeroEmote>('wave');
  const [eventDrawerOpen, setEventDrawerOpen] = useState(false);
  const [biomeListOpen, setBiomeListOpen] = useState(false);
  const [expandedMapId, setExpandedMapId] = useState<string | null>(null);
  const [hoodieBannerDismissed, setHoodieBannerDismissed] = useState(false);

  const season = getCurrentSeasonTheme();
  const currentLockedLevel = Math.min(
    130,
    Math.max(1, progress.highestLevel, progress.lastCheckpointLevel ?? 1),
  );
  const selectedMap = getMapForLevel(currentLockedLevel);
  const heroDef = getHeroById(equippedHero);
  const displayName = progress.displayName || 'Stokstaart';
  const titleDef = getProfileTitleById(progress.profileTitle);
  const iconId = (progress.profileIcon || 'hoodie_meerkat') as AvatarIconId;
  const checkpointLevel = Math.max(1, progress.lastCheckpointLevel ?? 1);
  const unlockedHeroesCount = getUnlockedHeroes(
    progress.highestLevel,
    progress.ownedSpecialHeroes
  ).length;

  // Hoodie skin is exclusively unlocked by signing in with Google
  const shownOutfit: OutfitId =
    !isLoggedIn && equippedOutfit === 'grey_hoodie' ? 'default' : equippedOutfit;

  const triggerEmote = (next: HeroEmote) => {
    setEmote('idle');
    requestAnimationFrame(() => setEmote(next));
  };

  const modes: Array<{
    id: GameMode;
    label: string;
    sub: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'story',
      label: 'Verhaal',
      sub: `${selectedMap.name} · Lvl ${currentLockedLevel}`,
      icon: <Compass size={19} />,
    },
    {
      id: 'survival',
      label: 'Overleving',
      sub: 'Zo lang mogelijk',
      icon: <Flame size={19} />,
    },
    {
      id: 'duo_survivor',
      label: 'Duo Survivor',
      sub: '2 spelers · geen bot',
      icon: <Users size={19} />,
    },
    {
      id: 'club_arena',
      label: 'Club Arena',
      sub: activeClub ? `[${activeClub.tag}] Co-op map` : 'Samen spelen',
      icon: <Users size={19} />,
    },
    {
      id: 'showdown',
      label: 'Showdown',
      sub: '1v1 Vriend (code) of BOT',
      icon: <Swords size={19} />,
      badge: pendingShowdownCount > 0 ? pendingShowdownCount : undefined,
    },
  ];

  const activeModeObj = modes.find((m) => m.id === selectedGameMode) ?? modes[0];
  const activeModeStyle = MODE_STYLE[selectedGameMode];

  const handleModeClick = (mode: GameMode) => {
    onSelectGameMode(mode);
    setEventDrawerOpen(false);
    setBiomeListOpen(false);
    if (mode === 'club_arena') onOpenClubs();
    if (mode === 'duo_survivor') onOpenLobby('duo_survivor');
  };

  const playLabel =
    selectedGameMode === 'survival'
      ? 'OVERLEVEN'
      : selectedGameMode === 'duo_survivor'
        ? 'OPEN LOBBY'
        : selectedGameMode === 'club_arena'
          ? 'OPEN CLUB'
          : selectedGameMode === 'showdown'
            ? 'VS BOT'
            : 'SPELEN';

  const handleMainPlay = () => {
    if (selectedGameMode === 'duo_survivor') {
      onOpenLobby('duo_survivor');
      return;
    }
    if (selectedGameMode === 'showdown') {
      onPlayVsBot();
      return;
    }
    onStart();
  };

  // Social / Community right-rail tiles (Winkel & Lobby top-left, Helden & Clubs right above the game card!)
  const rightRailTiles: Array<{
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    tileBg: string;
    borderBottom: string;
    iconWrap: string;
    tag?: string;
    badgeCount?: number;
    showDot?: boolean;
  }> = [
    {
      label: 'Vrienden',
      icon: <UserPlus size={18} strokeWidth={2.5} />,
      onClick: onOpenFriends,
      tileBg: 'bg-gradient-to-b from-[#38bdf8] to-[#0284c7]',
      borderBottom: 'border-b-[#074c73]',
      iconWrap: 'bg-[#063c5b] text-[#e0f2fe]',
      badgeCount: pendingShowdownCount > 0 ? pendingShowdownCount : undefined,
      showDot: hasFriendNotification && pendingShowdownCount === 0,
    },
    {
      label: 'Ranglijst',
      icon: <Trophy size={18} strokeWidth={2.5} />,
      onClick: onOpenLeaderboard,
      tileBg: 'bg-gradient-to-b from-[#fde047] to-[#ca8a04]',
      borderBottom: 'border-b-[#714602]',
      iconWrap: 'bg-[#5d3a02] text-[#fef9c3]',
    },
    {
      label: 'Nieuws',
      icon: <Newspaper size={18} strokeWidth={2.5} />,
      onClick: onOpenNews,
      tileBg: 'bg-gradient-to-b from-[#fb7185] to-[#e11d48]',
      borderBottom: 'border-b-[#7d0e28]',
      iconWrap: 'bg-[#660b21] text-[#ffe4e6]',
      showDot: hasNewsNotification,
    },
    {
      label: 'Beoordelen',
      icon: <Star size={18} strokeWidth={2.5} className="fill-current" />,
      onClick: onOpenReview,
      tileBg: 'bg-gradient-to-b from-[#c084fc] to-[#7c3aed]',
      borderBottom: 'border-b-[#471c94]',
      iconWrap: 'bg-[#38137a] text-[#f3e8ff]',
    },
  ];

  // Dismissible top banner (never blocks 3D hero!) for unread News OR Google-login Hoodie unlock
  const showNewsBanner = Boolean(latestUnreadNews);
  const showHoodieBanner = !showNewsBanner && !isLoggedIn && !hoodieBannerDismissed && Boolean(onSignIn);

  const renderMapList = (compact?: boolean) => (
    <div
      className={`${
        compact ? 'max-h-52 space-y-1.5 overflow-y-auto' : 'max-h-60 space-y-1.5 overflow-y-auto'
      } rounded-xl border-2 border-[#0e0804] bg-[#1a110a] p-2 shadow-xl`}
    >
      <div className="flex items-center justify-between gap-2 px-1 pb-0.5 text-[10px] font-bold text-amber-200/75">
        <span>Spelen gaat door bij lvl {currentLockedLevel}</span>
        {onPlaySpecificLevel && (
          <button
            type="button"
            onClick={() => {
              onPlaySpecificLevel(currentLockedLevel);
              setBiomeListOpen(false);
              setExpandedMapId(null);
            }}
            className="rounded bg-amber-500/25 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-black text-amber-200 hover:bg-amber-500/40 cursor-pointer shrink-0"
          >
            Naar lvl {currentLockedLevel}
          </button>
        )}
      </div>
      {MAPS.map((m) => {
        const isCurrent = selectedMap.id === m.id;
        const isCompleted = currentLockedLevel > m.endLevel;
        const isUnlocked = m.startLevel <= currentLockedLevel;
        const isExpanded = expandedMapId === m.id;
        const maxLevelInMap = Math.min(m.endLevel, currentLockedLevel);
        const levelNumbers: number[] = [];
        if (isUnlocked && isExpanded) {
          for (let lv = m.startLevel; lv <= maxLevelInMap; lv++) {
            levelNumbers.push(lv);
          }
        }
        return (
          <div key={m.id} className="space-y-1">
            <button
              type="button"
              disabled={!isUnlocked}
              onClick={() => {
                if (!isUnlocked) return;
                setExpandedMapId((prev) => (prev === m.id ? null : m.id));
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left transition ${
                isCurrent
                  ? 'border-amber-400 bg-amber-500/25 hover:bg-amber-500/35 cursor-pointer'
                  : isCompleted
                    ? 'border-emerald-500/40 bg-emerald-950/35 hover:bg-emerald-900/45 cursor-pointer'
                    : 'border-white/5 bg-[#241810] opacity-45 cursor-not-allowed'
              }`}
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-black text-white">{m.name}</div>
                <div className="text-[10px] font-bold text-amber-200/80 whitespace-nowrap">
                  {isCurrent
                    ? `Huidig · Lvl ${currentLockedLevel}`
                    : isCompleted
                      ? `Voltooid ✓ · Lvl ${m.startLevel}–${m.endLevel}`
                      : `Vrij bij lvl ${m.startLevel}`}
                </div>
              </div>
              {isUnlocked ? (
                <ChevronDown
                  size={14}
                  className={`text-amber-200/80 shrink-0 transition-transform ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              ) : (
                <Lock size={13} className="text-amber-200/50 shrink-0" />
              )}
            </button>
            {isUnlocked && isExpanded && (
              <div className="grid grid-cols-5 gap-1 rounded-lg border border-amber-300/20 bg-[#120b06] p-1.5">
                {levelNumbers.map((lv) => {
                  const isNow = lv === currentLockedLevel;
                  return (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => {
                        if (onPlaySpecificLevel) {
                          onPlaySpecificLevel(lv);
                        } else {
                          onSelectStartLevel(lv);
                        }
                        setBiomeListOpen(false);
                        setExpandedMapId(null);
                      }}
                      className={`rounded-md border px-1 py-1.5 text-center text-[11px] font-black leading-none transition cursor-pointer ${
                        isNow
                          ? 'border-amber-300 bg-amber-500 text-[#1b0e05] hover:brightness-110'
                          : 'border-emerald-400/35 bg-emerald-900/40 text-emerald-100 hover:bg-emerald-700/60'
                      }`}
                    >
                      {lv}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-20 overflow-hidden text-[#fff6e5] select-none"
      style={{ background: BIOME_BG[selectedMap.id] ?? BIOME_BG.savanna }}
    >
      {/* Subtle sunlit spotlight directly behind the 3D hero pedestal */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,214,130,0.18) 0%, rgba(255,168,66,0.06) 28%, transparent 56%)',
        }}
        aria-hidden="true"
      />

      {/* Dynamic seasonal atmospheric tint across full lobby */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: season.overlayGradient }}
        aria-hidden="true"
      />

      {/* Twinkling festive holiday string lights across full top edge */}
      {season.hasLights && season.lightColors.length > 0 && (
        <div
          className="pointer-events-none absolute top-0 inset-x-0 z-20 flex items-start justify-around px-3 pt-0.5"
          aria-hidden="true"
        >
          <div className="absolute top-[4px] inset-x-0 h-[1.5px] bg-white/25" />
          {Array.from({ length: 12 }, (_, idx) => {
            const color = season.lightColors[idx % season.lightColors.length];
            return (
              <span
                key={idx}
                className="animate-light-twinkle block h-2.5 w-2.5 rounded-full shadow-md"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 8px 2px ${color}`,
                  animationDelay: `${(idx * 0.23).toFixed(2)}s`,
                  transform: `translateY(${idx % 2 === 0 ? 1 : 5}px)`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Ambient falling seasonal particles across full viewport */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        {SEASON_PARTICLES.map((p) => {
          const color = season.particleColors[p.id % season.particleColors.length];
          const isRound = season.particleKind === 'snow' || season.particleKind === 'spark';
          return (
            <span
              key={p.id}
              className="animate-season-fall absolute top-0"
              style={{
                left: `${p.left}%`,
                width: `${p.size}px`,
                height: `${isRound ? p.size : p.size * 1.4}px`,
                borderRadius: isRound
                  ? '9999px'
                  : season.particleKind === 'petal'
                    ? '9999px 0'
                    : '2px',
                backgroundColor: color,
                opacity: season.particleKind === 'snow' ? 0.85 : 0.72,
                boxShadow:
                  season.particleKind === 'snow' ? '0 0 6px rgba(255,255,255,0.65)' : undefined,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
              }}
            />
          );
        })}
      </div>

      {/* Interactive Three.js 3D Character — full-viewport unobstructed stage */}
      <div className="absolute inset-0 z-[5] flex items-center justify-center overflow-hidden [contain:layout_size]">
        <Hero3DCanvas
          heroId={equippedHero}
          outfitId={shownOutfit}
          mapId={selectedMap.id}
          emote={emote}
          onEmoteDone={() => setEmote('idle')}
          className="w-full h-full max-w-3xl"
        />
      </div>

      {/* ==================== DESKTOP HUD (Brawl Stars-inspired floating layout) ==================== */}
      <div className="pointer-events-none fixed inset-0 z-30 hidden md:flex flex-col justify-between p-4 lg:p-5">
        {/* TOP BAR: Profile plate + Winkel (left) | Season emblem (center) | Currencies & Audio (right) */}
        <header className="flex items-start justify-between gap-4">
          {/* Top-Left: Profile Plate + Brand Icon + Prominent Winkel Tile RIGHT AT THE TOP */}
          <div className="pointer-events-auto flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src="./app-icon.jpg?v=3"
                alt="Dierenwacht"
                className="h-12 w-12 rounded-2xl border-2 border-[#120b06] border-b-[4px] object-cover shadow-xl shrink-0"
              />
              <button
                type="button"
                onClick={onOpenProfile}
                className="group flex items-center gap-2.5 -skew-x-6 rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#25180f] px-3.5 py-1.5 text-left shadow-[0_6px_0_rgba(0,0,0,0.45)] hover:bg-[#322115] active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.45)] transition cursor-pointer"
              >
                <div className="skew-x-6 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-amber-400/70 bg-[#140c06] shadow-inner">
                  <ProfileIcon iconId={iconId} size={24} />
                </div>
                <div className="skew-x-6 min-w-0 pr-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-black tracking-wide text-white max-w-[140px] drop-shadow">
                      {displayName}
                    </span>
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-[#2a1604] leading-none whitespace-nowrap shrink-0">
                      LVL {currentLockedLevel}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-extrabold leading-none">
                    <span className="truncate text-amber-300">{titleDef.label}</span>
                    {activeClub && (
                      <span className="rounded bg-emerald-500/25 border border-emerald-400/50 px-1 py-0.5 text-[9px] font-black text-emerald-200 whitespace-nowrap shrink-0">
                        [{activeClub.tag}]
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </div>

            {/* WINKEL — Helemaal bovenaan op de linkerzij */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenShop}
                className="flex w-[158px] items-center gap-2 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[5px] border-b-[#8a4d03] bg-gradient-to-b from-[#ffd952] to-[#f59e0b] px-2.5 py-2 text-left shadow-[0_6px_0_rgba(0,0,0,0.42)] hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.42)] transition cursor-pointer"
              >
                <div className="skew-x-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/30 bg-[#7a4202] text-[#fff6cc] shadow-inner">
                  <ShoppingBag size={17} strokeWidth={2.5} />
                </div>
                <div className="skew-x-6 min-w-0">
                  <div className="text-[13px] font-black uppercase tracking-tight leading-none text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.55)]">
                    Winkel
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-extrabold leading-none text-amber-950/85">
                    Skins &amp; wapens
                  </div>
                </div>
              </button>

              {/* ALWAYS-VISIBLE LOBBY (code-based Showdown & Duo Survivor!) */}
              <button
                type="button"
                onClick={() => onOpenLobby(selectedGameMode === 'duo_survivor' ? 'duo_survivor' : 'showdown')}
                className="relative flex w-[158px] items-center gap-2 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[5px] border-b-[#0d4d48] bg-gradient-to-b from-[#2dd4bf] to-[#0d9488] px-2.5 py-2 text-left shadow-[0_6px_0_rgba(0,0,0,0.42)] hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.42)] transition cursor-pointer"
              >
                <div className="skew-x-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/30 bg-[#073a36] text-[#ccfbf1] shadow-inner">
                  <Swords size={17} strokeWidth={2.5} />
                </div>
                <div className="skew-x-6 min-w-0">
                  <div className="text-[13px] font-black uppercase tracking-tight leading-none text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.55)]">
                    Lobby
                  </div>
                  <div className="mt-0.5 truncate text-[9.5px] font-extrabold leading-none text-teal-950/90">
                    {activeLobbyCode ? `Code: ${activeLobbyCode}` : 'Code & opties'}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Top-Center: Crisp Seasonal Badge & Title + Dismissible Notification Banner */}
          <div className="pointer-events-none flex flex-col items-center max-w-md">
            <div className="font-display text-2xl lg:text-3xl font-black tracking-tight text-amber-300 drop-shadow-[0_3px_0_#1f1005] leading-none">
              DIERENWACHT
            </div>

            {/* Dismissible News Alert Banner */}
            {showNewsBanner && latestUnreadNews && (
              <div className="pointer-events-auto mt-2.5 flex items-center gap-2 rounded-2xl border-2 border-rose-400/80 bg-[#2a1016]/95 px-3 py-2 text-left shadow-xl animate-rise max-w-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400 animate-pulse" />
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] font-black uppercase tracking-wider text-rose-300">
                    Nieuw · {latestUnreadNews.category}
                  </div>
                  <div className="truncate text-xs font-black text-white">
                    {latestUnreadNews.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenNews}
                  className="shrink-0 rounded-lg bg-rose-500 px-2.5 py-1 text-[10px] font-black uppercase text-white hover:bg-rose-400 cursor-pointer"
                >
                  Bekijken
                </button>
                <button
                  type="button"
                  onClick={() => onDismissNewsBanner?.()}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-rose-100 hover:bg-white/20 cursor-pointer"
                  aria-label="Sluit nieuwsmelding"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Dismissible Google Login Hoodie Unlock Banner */}
            {showHoodieBanner && onSignIn && (
              <div className="pointer-events-auto mt-2.5 flex items-center gap-2.5 rounded-2xl border-2 border-orange-400/80 bg-[#2d180a]/95 px-3 py-2 text-left shadow-xl animate-rise max-w-sm">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-500/25 text-orange-300 border border-orange-400/50">
                  <Shirt size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-orange-300">
                    Gratis skin unlocken!
                  </div>
                  <div className="text-[11px] font-bold text-amber-50 leading-tight">
                    Log in en krijg direct de Grijze hoodie.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="shrink-0 rounded-lg bg-gradient-to-b from-orange-400 to-orange-600 px-2.5 py-1.5 text-[10px] font-black uppercase text-white hover:brightness-110 cursor-pointer"
                >
                  Inloggen
                </button>
                <button
                  type="button"
                  onClick={() => setHoodieBannerDismissed(true)}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-100 hover:bg-white/20 cursor-pointer"
                  aria-label="Sluit melding"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>

          {/* Top-Right: Chunky Currency Bars + Audio Controls */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="flex items-center gap-2 -skew-x-6 rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#25180f] px-3 py-1.5 shadow-[0_5px_0_rgba(0,0,0,0.4)]">
              <span className="skew-x-6 text-base leading-none" aria-hidden="true">
                🍌
              </span>
              <span className="skew-x-6 font-mono-num text-sm font-black text-amber-300 whitespace-nowrap">
                {progress.bananas.toLocaleString('nl-NL')}
              </span>
            </div>
            <div className="flex items-center gap-1.5 -skew-x-6 rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#25180f] px-3 py-1.5 shadow-[0_5px_0_rgba(0,0,0,0.4)]">
              <span className="skew-x-6 text-base leading-none text-sky-300" aria-hidden="true">
                ✦
              </span>
              <span className="skew-x-6 font-mono-num text-sm font-black text-sky-300 whitespace-nowrap">
                {(progress.skinPoints ?? 0).toLocaleString('nl-NL')}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAudio}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#2c1d12] text-amber-100 shadow-[0_4px_0_rgba(0,0,0,0.4)] hover:bg-[#3a2618] active:translate-y-0.5 transition cursor-pointer shrink-0"
              aria-label="Geluid instellingen"
            >
              <Settings2 size={17} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#2c1d12] text-amber-100 shadow-[0_4px_0_rgba(0,0,0,0.4)] hover:bg-[#3a2618] active:translate-y-0.5 transition cursor-pointer shrink-0"
              aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
            >
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
          </div>
        </header>

        {/* MIDDLE ROW: Compact Daily Poll (left, between Winkel/Lobby & Helden/Club) + Social Tiles (right) */}
        <div className="flex items-center justify-between my-auto gap-4">
          <div className="pointer-events-auto w-[166px] lg:w-[180px] shrink-0">
            <button
              type="button"
              onClick={onOpenDailyPoll}
              className="relative flex w-full flex-col gap-1 -skew-x-3 rounded-2xl border-2 border-[#120b06] border-b-[5px] border-b-[#4c1d95] bg-gradient-to-b from-[#8b5cf6] via-[#6d28d9] to-[#5b21b6] px-3 py-2.5 text-left text-white shadow-[0_6px_0_rgba(0,0,0,0.42)] hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.42)] transition cursor-pointer"
            >
              {hasDailyPollNotification && (
                <span className="skew-x-3 absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0e0804] bg-rose-500 shadow animate-pulse" />
              )}
              <div className="skew-x-3 flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-tight leading-none text-amber-200 drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">
                  <Vote size={14} strokeWidth={2.6} /> Stemactie
                </span>
                {dailyPollVoteCount > 0 && (
                  <span className="rounded bg-black/30 px-1.5 py-0.5 text-[9px] font-black text-purple-100 leading-none">
                    {dailyPollVoteCount}
                  </span>
                )}
              </div>
              <div className="skew-x-3 line-clamp-2 text-[11px] font-bold leading-snug text-white/95">
                {dailyPollQuestion}
              </div>
              <div className="skew-x-3 text-[9.5px] font-black uppercase tracking-wider text-purple-100/85">
                {hasDailyPollNotification ? 'Stem vandaag →' : 'Bekijk uitslag →'}
              </div>
            </button>
          </div>

          <nav className="pointer-events-auto flex flex-col gap-2.5 w-[160px] lg:w-[172px]">
            {rightRailTiles.map((tile) => (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className={`relative flex items-center gap-2.5 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[4px] ${tile.tileBg} ${tile.borderBottom} px-2.5 py-2 text-left text-white shadow-[0_5px_0_rgba(0,0,0,0.4)] hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.4)] transition cursor-pointer`}
              >
                <div
                  className={`skew-x-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/30 shadow-inner ${tile.iconWrap}`}
                >
                  {tile.icon}
                </div>
                <div className="skew-x-6 min-w-0 flex-1">
                  <div className="truncate text-[13px] font-black uppercase tracking-tight leading-none text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.55)]">
                    {tile.label}
                  </div>
                </div>
                {tile.tag && (
                  <span className="skew-x-6 absolute -top-2 right-1 rounded bg-[#140d08] border border-white/60 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-amber-300 leading-none">
                    {tile.tag}
                  </span>
                )}
                {tile.badgeCount && (
                  <span className="skew-x-6 absolute -top-2 -left-2 flex h-5 min-w-[20px] items-center justify-center rounded-md border-2 border-[#120b06] bg-red-500 px-1 text-[10px] font-black text-white shadow">
                    {tile.badgeCount}
                  </span>
                )}
                {tile.showDot && (
                  <span
                    aria-label="Nieuwe melding"
                    className="skew-x-6 absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#120b06] bg-red-500 shadow animate-pulse"
                  />
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={onInstallApp}
              className={`flex items-center justify-center gap-1.5 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[4px] px-2.5 py-1.5 text-xs font-black uppercase tracking-tight shadow-[0_4px_0_rgba(0,0,0,0.35)] active:translate-y-0.5 transition cursor-pointer ${
                isAppInstalled
                  ? 'bg-emerald-600 border-b-emerald-950 text-white'
                  : canInstallApp
                    ? 'bg-[#2a1c12] border-b-[#120b06] text-amber-300 hover:bg-[#382618]'
                    : 'bg-[#23170e] border-b-[#120b06] text-amber-100/90 hover:bg-[#322115]'
              }`}
            >
              <Download size={14} className="skew-x-6" />
              <span className="skew-x-6 whitespace-nowrap">
                {isAppInstalled ? 'Geïnstalleerd' : 'Download app'}
              </span>
            </button>
            {installTip && (
              <div className="rounded-lg border border-amber-300/30 bg-[#140d08]/95 px-2.5 py-1.5 text-[10px] leading-snug text-amber-100/90 shadow-lg">
                {installTip}
              </div>
            )}
          </nav>
        </div>

        {/* BOTTOM BAR: Helden + Club + Event Slot Card (left) | Hero Emotes (center) | Giant SPELEN (right) */}
        <footer className="flex items-end justify-between gap-4">
          {/* Bottom-Left: Prominent HELDEN & CLUB tiles RIGHT ABOVE the game mode card! */}
          <div className="pointer-events-auto relative w-[300px] lg:w-[340px] shrink-0">
            {/* Pop-up 4-mode Game Selector */}
            {eventDrawerOpen && (
              <div className="mb-2.5 rounded-2xl border-2 border-[#0e0804] border-b-[5px] bg-[#21150c] p-2.5 shadow-2xl">
                <div className="flex items-center justify-between px-1 pb-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Kies spelmodus
                  </span>
                  <button
                    type="button"
                    onClick={() => setEventDrawerOpen(false)}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-amber-100 hover:bg-white/20 cursor-pointer"
                    aria-label="Sluit modi"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {modes.map((m) => {
                    const st = MODE_STYLE[m.id];
                    const active = selectedGameMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleModeClick(m.id)}
                        className={`relative overflow-hidden rounded-xl border-2 text-left transition cursor-pointer ${
                          active
                            ? `${st.border} bg-[#322114] shadow-md`
                            : 'border-[#120b06] bg-[#191009] hover:border-amber-300/50'
                        }`}
                      >
                        <div className={`${st.band} flex items-center justify-between px-2.5 py-1.5 text-white`}>
                          <span>{m.icon}</span>
                          {m.badge && (
                            <span className="rounded bg-[#120b06] px-1.5 py-0.5 text-[9px] font-black text-amber-300 leading-none">
                              {m.badge}
                            </span>
                          )}
                        </div>
                        <div className="px-2.5 py-2">
                          <div className="text-xs font-black uppercase tracking-tight text-white leading-tight">
                            {m.label}
                          </div>
                          <div className="mt-0.5 text-[10px] font-bold text-amber-100/75 truncate">
                            {m.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pop-up Map & Explicit Level Replay Picker */}
            {biomeListOpen && !eventDrawerOpen && (
              <div className="mb-2.5">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 drop-shadow">
                    Levels kiezen · Huidig lvl {currentLockedLevel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBiomeListOpen(false);
                      setExpandedMapId(null);
                    }}
                    className="rounded bg-[#1a110a] border border-amber-300/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 cursor-pointer"
                  >
                    Sluit
                  </button>
                </div>
                {renderMapList(false)}
              </div>
            )}

            {/* Prominent HELDEN & CLUB Tiles RIGHT ABOVE the Event / Spel Card */}
            <div className="mb-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenHeroes}
                className="flex items-center gap-2 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[5px] border-b-[#8b2c04] bg-gradient-to-b from-[#fb923c] to-[#ea580c] px-2.5 py-2 text-left text-white shadow-[0_6px_0_rgba(0,0,0,0.4)] hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.4)] transition cursor-pointer"
              >
                <div className="skew-x-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/30 bg-[#6b2004] text-[#ffedd5] shadow-inner">
                  <Sparkles size={17} strokeWidth={2.5} />
                </div>
                <div className="skew-x-6 min-w-0">
                  <div className="truncate text-[13px] font-black uppercase tracking-tight leading-none drop-shadow-[0_1.5px_0_rgba(0,0,0,0.55)]">
                    Helden
                  </div>
                  <div className="mt-0.5 text-[10px] font-extrabold leading-none text-orange-100">
                    {unlockedHeroesCount}/{HEROES.length} vrij
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenClubs}
                className="relative flex items-center gap-2 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[5px] border-b-[#04523b] bg-gradient-to-b from-[#34d399] to-[#059669] px-2.5 py-2 text-left text-white shadow-[0_6px_0_rgba(0,0,0,0.4)] hover:brightness-110 active:translate-y-0.5 active:shadow-[0_2px_0_rgba(0,0,0,0.4)] transition cursor-pointer"
              >
                <div className="skew-x-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/30 bg-[#03422e] text-[#d1fae5] shadow-inner">
                  <Users size={17} strokeWidth={2.5} />
                </div>
                <div className="skew-x-6 min-w-0">
                  <div className="truncate text-[13px] font-black uppercase tracking-tight leading-none drop-shadow-[0_1.5px_0_rgba(0,0,0,0.55)]">
                    Club
                  </div>
                  <div className="mt-0.5 truncate text-[10px] font-extrabold leading-none text-emerald-100">
                    {activeClub ? `[${activeClub.tag}]` : 'Chat & arena'}
                  </div>
                </div>
                {hasClubNotification && (
                  <span
                    aria-label="Nieuw clubbericht"
                    className="skew-x-6 absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#120b06] bg-red-500 shadow animate-pulse"
                  />
                )}
              </button>
            </div>

            {/* Quick Mode Icon Strip */}
            <div className="mb-1.5 flex items-center gap-1.5">
              {modes.map((m) => {
                const st = MODE_STYLE[m.id];
                const active = selectedGameMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeClick(m.id)}
                    title={m.label}
                    className={`relative flex-1 flex items-center justify-center gap-1 -skew-x-6 rounded-lg border-2 border-[#0e0804] py-1.5 text-[10px] font-black uppercase tracking-tight transition cursor-pointer ${
                      active
                        ? `${st.band} border-b-[3px] text-white shadow`
                        : 'bg-[#25180f] text-amber-100/75 hover:bg-[#332115]'
                    }`}
                  >
                    <span className="skew-x-6 scale-75">{m.icon}</span>
                    <span className="skew-x-6 whitespace-nowrap">{st.shortLabel}</span>
                    {m.badge && (
                      <span className="skew-x-6 absolute -top-1.5 -right-1 rounded-full bg-red-500 border border-[#0e0804] px-1 text-[8px] font-black text-white">
                        {m.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Brawl Stars Event Slot Card */}
            <div className="overflow-hidden -skew-x-3 rounded-2xl border-2 border-[#0e0804] border-b-[5px] bg-[#24170e] shadow-[0_7px_0_rgba(0,0,0,0.45)]">
              <div
                className={`${activeModeStyle.band} flex items-center justify-between px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white`}
              >
                <span className="skew-x-3 drop-shadow-[0_1px_0_rgba(0,0,0,0.4)]">
                  {activeModeObj.label}
                </span>
                <button
                  type="button"
                  title="Kies een specifiek eerder level"
                  onClick={() => {
                    setEventDrawerOpen(false);
                    setBiomeListOpen((v) => !v);
                  }}
                  className="skew-x-3 inline-flex items-center gap-1 rounded bg-black/30 px-1.5 py-0.5 text-[10px] font-black text-white hover:bg-black/45 cursor-pointer"
                >
                  <MapPin size={10} /> Lvl {currentLockedLevel}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBiomeListOpen(false);
                  setEventDrawerOpen((v) => !v);
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#312014] transition cursor-pointer"
              >
                <div className="skew-x-3 flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] ${activeModeStyle.iconBg} ${activeModeStyle.text} shadow-inner`}
                  >
                    {activeModeObj.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black uppercase tracking-tight text-white leading-tight">
                      {selectedGameMode === 'story' ? selectedMap.name : activeModeObj.label}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-bold text-amber-200/80">
                      {activeModeObj.sub}
                    </div>
                  </div>
                </div>
                <div className="skew-x-3 flex items-center gap-1 rounded-lg bg-[#140c06] border border-amber-300/30 px-2 py-1 text-[10px] font-black uppercase text-amber-200 shrink-0">
                  <span>Kies</span>
                  {eventDrawerOpen ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
                </div>
              </button>
            </div>
          </div>

          {/* Bottom-Center: Hero Nameplate & Emote Controls under pedestal */}
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 min-w-0">
            <div className="flex items-center justify-center gap-2.5">
              {unlockedHeroesCount > 1 && (
                <button
                  type="button"
                  onClick={onPrevHero ?? onCycleHero}
                  aria-label="Vorige held"
                  title="Vorige held"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#362314] text-amber-300 shadow-[0_3px_0_rgba(0,0,0,0.4)] hover:bg-[#4a311d] active:translate-y-0.5 transition cursor-pointer"
                >
                  <ChevronLeft size={18} strokeWidth={3} />
                </button>
              )}
              <div className="min-w-[110px] text-center text-sm font-black uppercase tracking-wider text-amber-100 drop-shadow-[0_2px_0_#1a0f07]">
                {heroDef.name}
              </div>
              {unlockedHeroesCount > 1 && (
                <button
                  type="button"
                  onClick={onCycleHero}
                  aria-label="Volgende held"
                  title="Volgende held"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#362314] text-amber-300 shadow-[0_3px_0_rgba(0,0,0,0.4)] hover:bg-[#4a311d] active:translate-y-0.5 transition cursor-pointer"
                >
                  <ChevronRight size={18} strokeWidth={3} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerEmote('wave')}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#24170e] px-2.5 py-1.5 text-[11px] font-extrabold text-amber-100 hover:bg-[#332216] active:translate-y-0.5 cursor-pointer"
              >
                <Hand size={13} className="text-amber-300" /> Zwaaien
              </button>
              <button
                type="button"
                onClick={() => triggerEmote('dance')}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#24170e] px-2.5 py-1.5 text-[11px] font-extrabold text-amber-100 hover:bg-[#332216] active:translate-y-0.5 cursor-pointer"
              >
                <Music size={13} className="text-emerald-300" /> Dansen
              </button>
              <button
                type="button"
                onClick={() => triggerEmote('attack')}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#24170e] px-2.5 py-1.5 text-[11px] font-extrabold text-amber-100 hover:bg-[#332216] active:translate-y-0.5 cursor-pointer"
              >
                <Sword size={13} className="text-orange-300" /> Aanval
              </button>
              <button
                type="button"
                onClick={() => triggerEmote('cheer')}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#24170e] px-2.5 py-1.5 text-[11px] font-extrabold text-amber-100 hover:bg-[#332216] active:translate-y-0.5 cursor-pointer"
              >
                <Sparkles size={13} className="text-yellow-300" /> Juichen
              </button>
              {!isLoggedIn && onSignIn && (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-gradient-to-b from-orange-500 to-orange-700 px-2.5 py-1.5 text-[11px] font-black text-white hover:brightness-110 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  <Shirt size={13} /> Log in voor hoodie
                </button>
              )}
            </div>
          </div>

          {/* Bottom-Right: Signature GIANT Brown-Orange SPELEN Button */}
          <div className="pointer-events-auto flex flex-col items-end gap-2 w-[230px] lg:w-[260px] shrink-0">
            {selectedGameMode === 'story' && checkpointLevel > 1 && (
              <div className="rounded-lg border border-emerald-400/50 bg-[#0d241b]/95 px-2.5 py-0.5 text-[10px] font-black text-emerald-300 shadow">
                Checkpoint: Lvl {checkpointLevel}
              </div>
            )}
            {(selectedGameMode === 'showdown' || selectedGameMode === 'duo_survivor') && (
              <button
                type="button"
                onClick={() =>
                  onOpenLobby(selectedGameMode === 'duo_survivor' ? 'duo_survivor' : 'showdown')
                }
                className="flex w-full items-center justify-center gap-2 -skew-x-6 rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-gradient-to-b from-teal-400 to-teal-600 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-[0_5px_0_rgba(0,0,0,0.4)] hover:brightness-110 active:translate-y-0.5 transition cursor-pointer"
              >
                <Swords size={15} className="skew-x-6" />
                <span className="skew-x-6 whitespace-nowrap">
                  {activeLobbyCode
                    ? `Lobby ${activeLobbyCode} openen`
                    : selectedGameMode === 'duo_survivor'
                      ? 'Duo lobby-code maken'
                      : 'Lobby-code & opties'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleMainPlay}
              className="group relative flex w-full items-center justify-center gap-2.5 -skew-x-6 rounded-2xl border-[3px] border-[#1f0c03] border-b-[7px] border-b-[#421906] bg-gradient-to-b from-[#F48422] via-[#C94F12] to-[#7A320E] px-6 py-4 text-2xl font-black uppercase tracking-wider text-white shadow-[0_8px_0_rgba(0,0,0,0.48)] hover:from-[#FF9633] hover:via-[#DA5C1B] hover:to-[#8C3B12] active:translate-y-1 active:shadow-[0_3px_0_rgba(0,0,0,0.48)] transition cursor-pointer"
            >
              <span className="pointer-events-none absolute inset-x-3 top-1 h-2 rounded-full bg-white/25" />
              <span className="skew-x-6 drop-shadow-[0_2px_0_rgba(0,0,0,0.55)]">
                {selectedGameMode === 'showdown' ? (
                  <Bot size={26} />
                ) : selectedGameMode === 'duo_survivor' ? (
                  <Users size={26} />
                ) : (
                  <Play size={26} fill="currentColor" />
                )}
              </span>
              <span className="skew-x-6 whitespace-nowrap drop-shadow-[0_3px_0_#3b1504]">
                {playLabel}
              </span>
            </button>
          </div>
        </footer>
      </div>

      {/* ==================== MOBILE HUD (Winkel top, Helden & Club above play!) ==================== */}
      <div className="pointer-events-none fixed inset-0 z-30 flex md:hidden flex-col justify-between">
        {/* Mobile Top Bar + Winkel right at the top */}
        <header className="pointer-events-auto flex flex-col gap-2 px-3 pt-2.5 pb-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <img
                src="./app-icon.jpg?v=3"
                alt="Dierenwacht"
                className="h-9 w-9 rounded-xl border-2 border-[#0e0804] object-cover shrink-0 shadow"
              />
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex items-center gap-1.5 -skew-x-6 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#24170e] px-2.5 py-1 text-left shadow cursor-pointer min-w-0"
              >
                <span className="skew-x-6 shrink-0">
                  <ProfileIcon iconId={iconId} size={18} />
                </span>
                <div className="skew-x-6 min-w-0">
                  <div className="truncate text-[11px] font-black text-white max-w-[82px] leading-tight">
                    {displayName}
                  </div>
                  <div className="text-[9px] font-black text-amber-300 leading-tight">
                    Lvl {currentLockedLevel}
                  </div>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div className="-skew-x-6 rounded-lg border-2 border-[#0e0804] bg-[#24170e] px-2 py-1 text-[10px] font-black text-amber-300 shadow">
                <span className="skew-x-6 inline-block">{progress.bananas.toLocaleString('nl-NL')} 🍌</span>
              </div>
              <div className="-skew-x-6 rounded-lg border-2 border-[#0e0804] bg-[#24170e] px-2 py-1 text-[10px] font-black text-sky-300 shadow">
                <span className="skew-x-6 inline-block">{progress.skinPoints ?? 0} ✦</span>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#0e0804] bg-[#24170e] text-amber-100 cursor-pointer"
                aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            </div>
          </div>

          {/* Mobile Top Row: Winkel + ALWAYS-VISIBLE Lobby + Season chip */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenShop}
                className="inline-flex items-center gap-1 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[4px] border-b-[#8a4d03] bg-gradient-to-b from-[#ffd952] to-[#f59e0b] px-2.5 py-1.5 text-white shadow cursor-pointer"
              >
                <ShoppingBag size={13} strokeWidth={2.5} className="skew-x-6 text-[#6e3a02]" />
                <span className="skew-x-6 text-[11px] font-black uppercase drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">
                  Winkel
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenLobby(selectedGameMode === 'duo_survivor' ? 'duo_survivor' : 'showdown')
                }
                className="inline-flex items-center gap-1 -skew-x-6 rounded-xl border-2 border-[#120b06] border-b-[4px] border-b-[#0d4d48] bg-gradient-to-b from-[#2dd4bf] to-[#0d9488] px-2.5 py-1.5 text-white shadow cursor-pointer"
              >
                <Swords size={13} strokeWidth={2.5} className="skew-x-6 text-[#073a36]" />
                <span className="skew-x-6 text-[11px] font-black uppercase drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">
                  {activeLobbyCode ? activeLobbyCode : 'Lobby'}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Compact Daily Poll Row */}
          <button
            type="button"
            onClick={onOpenDailyPoll}
            className="relative flex w-full items-center gap-2 rounded-xl border-2 border-[#120b06] border-b-[3px] border-b-[#4c1d95] bg-gradient-to-r from-[#7c3aed] to-[#5b21b6] px-2.5 py-1.5 text-left text-white shadow cursor-pointer"
          >
            <Vote size={14} strokeWidth={2.5} className="shrink-0 text-amber-200" />
            <span className="min-w-0 flex-1 truncate text-[11px] font-black">
              {dailyPollQuestion}
            </span>
            <span className="shrink-0 rounded bg-black/25 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-200">
              Stem
            </span>
            {hasDailyPollNotification && (
              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-[#0e0804] bg-rose-500 animate-pulse" />
            )}
          </button>

          {/* Mobile Dismissible Banner (News or Hoodie Login) */}
          {showNewsBanner && latestUnreadNews && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-rose-400/80 bg-[#2a1016]/95 px-2.5 py-1.5 shadow-lg">
              <span className="h-2 w-2 shrink-0 rounded-full bg-rose-400 animate-pulse" />
              <div className="min-w-0 flex-1 truncate text-[11px] font-black text-white">
                {latestUnreadNews.title}
              </div>
              <button
                type="button"
                onClick={onOpenNews}
                className="shrink-0 rounded-md bg-rose-500 px-2 py-0.5 text-[9.5px] font-black uppercase text-white cursor-pointer"
              >
                Bekijk
              </button>
              <button
                type="button"
                onClick={() => onDismissNewsBanner?.()}
                className="shrink-0 text-rose-200 cursor-pointer"
                aria-label="Sluit melding"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {showHoodieBanner && onSignIn && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-orange-400/80 bg-[#2d180a]/95 px-2.5 py-1.5 shadow-lg">
              <Shirt size={14} className="shrink-0 text-orange-300" />
              <div className="min-w-0 flex-1 truncate text-[10.5px] font-bold text-amber-50">
                Log in voor de Grijze hoodie!
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="shrink-0 rounded-md bg-orange-500 px-2 py-0.5 text-[9.5px] font-black uppercase text-white cursor-pointer"
              >
                Inloggen
              </button>
              <button
                type="button"
                onClick={() => setHoodieBannerDismissed(true)}
                className="shrink-0 text-amber-200 cursor-pointer"
                aria-label="Sluit melding"
              >
                <X size={13} />
              </button>
            </div>
          )}
        </header>

        {/* Mobile Center: hero switcher arrows & emotes tucked neatly above footer */}
        <div className="flex-1 flex flex-col items-center justify-end py-1 px-3 gap-1.5">
          {unlockedHeroesCount > 1 && (
            <div className="pointer-events-auto flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onPrevHero ?? onCycleHero}
                aria-label="Vorige held"
                className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#0e0804] bg-[#362314] text-amber-300 cursor-pointer"
              >
                <ChevronLeft size={16} strokeWidth={3} />
              </button>
              <span className="min-w-[96px] text-center text-xs font-black uppercase tracking-wide text-amber-100 drop-shadow-[0_1.5px_0_#1a0f07]">
                {heroDef.name}
              </span>
              <button
                type="button"
                onClick={onCycleHero}
                aria-label="Volgende held"
                className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#0e0804] bg-[#362314] text-amber-300 cursor-pointer"
              >
                <ChevronRight size={16} strokeWidth={3} />
              </button>
            </div>
          )}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 mb-1">
            <button
              type="button"
              onClick={() => triggerEmote('wave')}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0e0804] bg-[#24170e] px-2 py-1 text-[10px] font-extrabold text-amber-100 cursor-pointer"
            >
              <Hand size={12} className="text-amber-300" /> Zwaaien
            </button>
            <button
              type="button"
              onClick={() => triggerEmote('dance')}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0e0804] bg-[#24170e] px-2 py-1 text-[10px] font-extrabold text-amber-100 cursor-pointer"
            >
              <Music size={12} className="text-emerald-300" /> Dansen
            </button>
            <button
              type="button"
              onClick={() => triggerEmote('attack')}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0e0804] bg-[#24170e] px-2 py-1 text-[10px] font-extrabold text-amber-100 cursor-pointer"
            >
              <Sword size={12} className="text-orange-300" /> Aanval
            </button>
            {!isLoggedIn && onSignIn && (
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0e0804] bg-orange-600 px-2 py-1 text-[10px] font-black text-white cursor-pointer"
              >
                <Shirt size={12} /> Hoodie login
              </button>
            )}
          </div>
        </div>

        {/* Mobile Bottom Dock: HELDEN & CLUB right above the Event Slot + SPELEN */}
        <footer
          className="pointer-events-auto flex flex-col gap-2 border-t-2 border-[#0e0804] bg-[#1a110a]/96 px-3 pt-2.5 pb-3"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          {/* Helden & Club prominent tiles right above game mode & play */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenHeroes}
              className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#120b06] border-b-[4px] border-b-[#8b2c04] bg-gradient-to-b from-[#fb923c] to-[#ea580c] py-2 text-xs font-black uppercase text-white shadow cursor-pointer"
            >
              <Sparkles size={15} strokeWidth={2.5} />
              <span>Helden ({unlockedHeroesCount}/{HEROES.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenClubs}
              className="relative flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#120b06] border-b-[4px] border-b-[#04523b] bg-gradient-to-b from-[#34d399] to-[#059669] py-2 text-xs font-black uppercase text-white shadow cursor-pointer"
            >
              <Users size={15} strokeWidth={2.5} />
              <span className="truncate">{activeClub ? `Club [${activeClub.tag}]` : 'Club'}</span>
              {hasClubNotification && (
                <span
                  aria-label="Nieuw clubbericht"
                  className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-[#120b06] bg-red-500 animate-pulse"
                />
              )}
            </button>
          </div>

          {eventDrawerOpen && (
            <div className="grid grid-cols-2 gap-1.5 pb-0.5">
              {modes.map((m) => {
                const st = MODE_STYLE[m.id];
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleModeClick(m.id)}
                    className={`relative flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left cursor-pointer ${
                      selectedGameMode === m.id
                        ? `${st.band} border-[#0e0804] text-white`
                        : 'border-[#0e0804] bg-[#261910] text-amber-100'
                    }`}
                  >
                    <span>{m.icon}</span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black uppercase leading-tight truncate">
                        {m.label}
                      </div>
                      <div className="text-[9px] font-bold opacity-85 truncate">{m.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {biomeListOpen && !eventDrawerOpen && renderMapList(true)}

          {(selectedGameMode === 'showdown' || selectedGameMode === 'duo_survivor') && (
            <button
              type="button"
              onClick={() =>
                onOpenLobby(selectedGameMode === 'duo_survivor' ? 'duo_survivor' : 'showdown')
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-gradient-to-b from-teal-400 to-teal-600 py-1.5 text-[11px] font-black uppercase text-white cursor-pointer"
            >
              <Swords size={14} />{' '}
              {activeLobbyCode
                ? `Lobby ${activeLobbyCode} openen`
                : selectedGameMode === 'duo_survivor'
                  ? 'Duo lobby-code maken'
                  : 'Lobby-code & opties'}
            </button>
          )}

          {/* Event Slot + Explicit Level Picker + Giant SPELEN Button */}
          <div className="flex items-stretch gap-2">
            <button
              type="button"
              onClick={() => {
                setBiomeListOpen(false);
                setEventDrawerOpen((v) => !v);
              }}
              className="flex flex-1 min-w-0 items-center gap-2 overflow-hidden rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#2a1c12] px-2.5 py-2 text-left cursor-pointer"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#0e0804] ${activeModeStyle.iconBg} ${activeModeStyle.text}`}
              >
                {activeModeObj.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-black uppercase text-white leading-tight">
                  {activeModeObj.label}
                </div>
                <div className="truncate text-[10px] font-bold text-amber-200/80">
                  {selectedMap.name} · Lvl {currentLockedLevel}
                </div>
              </div>
              <ChevronUp
                size={14}
                className={`text-amber-300 shrink-0 transition-transform ${
                  eventDrawerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              aria-label="Kies eerder level"
              onClick={() => {
                setEventDrawerOpen(false);
                setBiomeListOpen((v) => !v);
              }}
              className="shrink-0 flex flex-col items-center justify-center rounded-xl border-2 border-[#0e0804] border-b-[4px] bg-[#2a1c12] px-2.5 py-1.5 text-amber-200 hover:bg-[#3a2719] cursor-pointer"
            >
              <MapPin size={13} />
              <span className="mt-0.5 text-[10px] font-black leading-none">
                Lvl {currentLockedLevel}
              </span>
            </button>

            <button
              type="button"
              onClick={handleMainPlay}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#1f0c03] border-b-[5px] border-b-[#421906] bg-gradient-to-b from-[#F48422] via-[#C94F12] to-[#7A320E] px-5 py-2.5 text-base font-black uppercase tracking-wide text-white shadow-lg cursor-pointer whitespace-nowrap"
            >
              {selectedGameMode === 'showdown' ? (
                <Bot size={18} />
              ) : selectedGameMode === 'duo_survivor' ? (
                <Users size={18} />
              ) : (
                <Play size={18} fill="currentColor" />
              )}
              {playLabel}
            </button>
          </div>

          {/* Clean 5-tile bottom bar: Vrienden, Ranglijst, Nieuws, Beoordelen, App */}
          <div className="grid grid-cols-5 gap-1.5">
            {rightRailTiles.map((tile) => (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#0e0804] border-b-[3px] ${tile.tileBg} ${tile.borderBottom} py-1.5 text-white cursor-pointer`}
              >
                <span className="drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">{tile.icon}</span>
                <span className="truncate max-w-full px-0.5 text-[8.5px] font-black uppercase drop-shadow-[0_1px_0_rgba(0,0,0,0.55)]">
                  {tile.label}
                </span>
                {tile.badgeCount && (
                  <span className="absolute -top-1 -right-1 rounded-full border border-[#0e0804] bg-red-500 px-1 text-[9px] font-black text-white">
                    {tile.badgeCount}
                  </span>
                )}
                {tile.showDot && (
                  <span
                    aria-label="Nieuwe melding"
                    className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#0e0804] bg-red-500 animate-pulse"
                  />
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={onInstallApp}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#332216] py-1.5 text-amber-300 cursor-pointer"
            >
              <Download size={16} />
              <span className="text-[8.5px] font-black uppercase">App</span>
            </button>
          </div>

          {installTip && (
            <div className="rounded-lg border border-amber-300/25 bg-[#140d08] px-2.5 py-1 text-[10px] text-amber-100/85 text-center">
              {installTip}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};
