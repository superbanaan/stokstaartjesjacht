import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Check, Copy, Download, Maximize2, Minimize2, Play } from 'lucide-react';
import heroBannerImg from './assets/images/superbanaan_game_art_1798835937726.jpg';
import { AnimalInfoSection } from './components/AnimalInfoSection';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { ClubsModal } from './components/ClubsModal';
import { DailyPollModal } from './components/DailyPollModal';
import { FriendsModal } from './components/FriendsModal';
import { GameHud } from './components/GameHud';
import { GameOverOverlay } from './components/GameOverOverlay';
import { GameReviewsSection } from './components/GameReviewsSection';
import { HeroUpgradesPanel } from './components/HeroUpgradesPanel';
import { LeaderboardModal, LeaderboardTab } from './components/LeaderboardModal';
import { LevelClearOverlay } from './components/LevelClearOverlay';
import { LobbyModal } from './components/LobbyModal';
import { NewsModal } from './components/NewsModal';
import { PauseOverlay } from './components/PauseOverlay';
import { ProfileModal } from './components/ProfileModal';
import { ShopModal } from './components/ShopModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WelcomeNameModal } from './components/WelcomeNameModal';
import { auth } from './firebase/config';
import {
  signInForLeaderboard,
  signOutLeaderboard,
  submitLeaderboardEntry,
  submitSurvivalEntry,
} from './firebase/leaderboard';
import {
  DailyPollVoteDoc,
  fetchDailyPollVotes,
  submitDailyPollVote,
} from './firebase/dailyPoll';
import {
  recordAppDownloadOnce,
  recordSiteVisitOnce,
  SiteStatsDoc,
} from './firebase/siteStats';
import {
  finishGameLobby,
  GameLobbyDoc,
  LobbyMode,
  publishGameLobbyState,
  subscribeGameLobby,
} from './firebase/lobby';
import {
  acceptShowdownInvite,
  clearClubPresence,
  ClubDoc,
  createShowdownInvite,
  fetchClubById,
  fetchFriendRequests,
  fetchNews,
  finishShowdownRoom,
  leaveShowdownRoom,
  NewsPost,
  publishClubPresence,
  publishShowdownState,
  ShowdownRoomDoc,
  subscribeClubMessages,
  subscribeClubPresence,
  subscribeMyShowdownRooms,
  subscribeShowdownRoom,
  syncPublicProfile,
  updateClubScore,
} from './firebase/social';
import { DEFAULT_AUDIO_SETTINGS, SoundEngine } from './game/audio';
import { getDailyPollForDate } from './game/dailyPolls';
import {
  createDefaultProgress,
  getAnimalForLevel,
  getCompatibleOutfitForHero,
  getHeroById,
  getHeroUpgradeLevel,
  getMapById,
  getMapForLevel,
  getShieldById,
  getUnlockedHeroes,
  getWeaponById,
  HERO_UPGRADES,
  isNewYear2027UnlockActive,
  OUTFITS,
  ROUNDS_PER_ANIMAL,
  SHIELDS,
  UPGRADE_PRICES,
  WEAPONS,
} from './game/catalog';
import { MeerkatEngine } from './game/engine';
import {
  AudioSettings,
  AvatarIconId,
  DEFAULT_SHOWDOWN_RULES,
  GameMode,
  GameState,
  HeroId,
  HudSnapshot,
  MapId,
  OutfitId,
  PlayerProgress,
  ShieldId,
  ShowdownRules,
  WeaponId,
} from './game/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEYS = {
  progress: 'stokstaart_progress_v2',
  muted: 'stokstaart_muted_v1',
  audio: 'stokstaart_audio_v1',
  leaderboardName: 'stokstaart_leaderboard_name_v1',
};

const PLAYER_NAME_COOKIE = 'dierenwacht_player_name';
const NAME_CHOSEN_COOKIE = 'dierenwacht_name_chosen';
const NAME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 jaar

function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[^a-zA-Z0-9_\- .]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

function readCookie(name: string): string | null {
  try {
    if (typeof document === 'undefined' || !document.cookie) return null;
    const prefix = `${name}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return decodeURIComponent(trimmed.slice(prefix.length));
      }
    }
    return null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAgeSeconds: number = NAME_COOKIE_MAX_AGE): void {
  try {
    if (typeof document === 'undefined') return;
    const encoded = encodeURIComponent(value);
    const expires = new Date(Date.now() + maxAgeSeconds * 1000).toUTCString();
    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const primaryAttrs = isHttps
      ? `path=/; max-age=${maxAgeSeconds}; expires=${expires}; SameSite=None; Secure`
      : `path=/; max-age=${maxAgeSeconds}; expires=${expires}; SameSite=Lax`;
    document.cookie = `${name}=${encoded}; ${primaryAttrs}`;
    if (isHttps && readCookie(name) !== value) {
      document.cookie = `${name}=${encoded}; path=/; max-age=${maxAgeSeconds}; expires=${expires}; SameSite=Lax`;
    }
  } catch {
    // ignore cookie errors
  }
}

function persistPlayerName(name: string): void {
  const clean = sanitizePlayerName(name);
  if (clean.length < 2) return;
  writeCookie(PLAYER_NAME_COOKIE, clean);
  writeCookie(NAME_CHOSEN_COOKIE, '1');
  try {
    localStorage.setItem(STORAGE_KEYS.leaderboardName, clean);
  } catch {
    // ignore storage errors
  }
}

function readSavedPlayerName(): { name: string; chosen: boolean } {
  const cookieName = sanitizePlayerName(readCookie(PLAYER_NAME_COOKIE));
  const cookieChosen = readCookie(NAME_CHOSEN_COOKIE) === '1';
  if (cookieName.length >= 2 && (cookieChosen || cookieName !== 'Stokstaart')) {
    return { name: cookieName, chosen: true };
  }
  try {
    const legacyName = sanitizePlayerName(localStorage.getItem(STORAGE_KEYS.leaderboardName));
    if (legacyName.length >= 2 && legacyName !== 'Stokstaart') {
      return { name: legacyName, chosen: true };
    }
  } catch {
    // ignore storage errors
  }
  return { name: '', chosen: false };
}

function readInitialProgress(): PlayerProgress {
  const base = createDefaultProgress();
  const savedName = readSavedPlayerName();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    if (!raw) {
      if (savedName.chosen && savedName.name) {
        persistPlayerName(savedName.name);
        return {
          ...base,
          displayName: savedName.name,
          nameChosen: true,
        };
      }
      return base;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgress> & { coins?: number };
    const bananas =
      typeof parsed.bananas === 'number'
        ? parsed.bananas
        : typeof parsed.coins === 'number'
        ? parsed.coins
        : base.bananas;
    const parsedName = sanitizePlayerName(parsed.displayName);
    const parsedChosen =
      parsed.nameChosen === true || (parsedName.length >= 2 && parsedName !== 'Stokstaart');
    const finalName =
      parsedChosen && parsedName.length >= 2
        ? parsedName
        : savedName.chosen && savedName.name.length >= 2
        ? savedName.name
        : 'Stokstaart';
    const finalChosen = parsedChosen || savedName.chosen;
    if (finalChosen && finalName.length >= 2) {
      persistPlayerName(finalName);
    }
    return {
      ...base,
      ...parsed,
      bananas: Math.max(0, Math.floor(bananas)),
      skinPoints: typeof parsed.skinPoints === 'number' ? Math.max(0, Math.floor(parsed.skinPoints)) : 0,
      highestLevel: Math.max(1, Math.floor(parsed.highestLevel ?? 1)),
      lastCheckpointLevel:
        typeof parsed.lastCheckpointLevel === 'number'
          ? Math.max(1, Math.floor(parsed.lastCheckpointLevel))
          : 1,
      bestSurvivalSeconds:
        typeof parsed.bestSurvivalSeconds === 'number'
          ? Math.max(0, Math.floor(parsed.bestSurvivalSeconds))
          : 0,
      equippedHero: parsed.equippedHero ?? base.equippedHero,
      ownedWeapons: Array.isArray(parsed.ownedWeapons) ? parsed.ownedWeapons : base.ownedWeapons,
      ownedShields: Array.isArray(parsed.ownedShields) ? parsed.ownedShields : base.ownedShields,
      ownedOutfits: Array.isArray(parsed.ownedOutfits) ? parsed.ownedOutfits : base.ownedOutfits,
      ownedSpecialHeroes: Array.isArray(parsed.ownedSpecialHeroes)
        ? parsed.ownedSpecialHeroes.filter((h): h is HeroId => typeof h === 'string')
        : [],
      magnetLevel: typeof parsed.magnetLevel === 'number' ? Math.max(0, Math.min(2, parsed.magnetLevel)) : 0,
      wardLevel: typeof parsed.wardLevel === 'number' ? Math.max(0, Math.min(2, parsed.wardLevel)) : 0,
      critLevel: typeof parsed.critLevel === 'number' ? Math.max(0, Math.min(3, parsed.critLevel)) : 0,
      reflexLevel: typeof parsed.reflexLevel === 'number' ? Math.max(0, Math.min(3, parsed.reflexLevel)) : 0,
      regenLevel: typeof parsed.regenLevel === 'number' ? Math.max(0, Math.min(2, parsed.regenLevel)) : 0,
      heroUpgrades: parsed.heroUpgrades && typeof parsed.heroUpgrades === 'object' ? parsed.heroUpgrades : {},
      profileIcon: parsed.profileIcon ?? 'hoodie_meerkat',
      profileTitle: typeof parsed.profileTitle === 'string' ? parsed.profileTitle : 'scout',
      displayName: finalName,
      nameChosen: finalChosen,
    };
  } catch {
    if (savedName.chosen && savedName.name) {
      persistPlayerName(savedName.name);
      return {
        ...base,
        displayName: savedName.name,
        nameChosen: true,
      };
    }
    return base;
  }
}

function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

function readInitialAudio(): AudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.audio);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      return { ...DEFAULT_AUDIO_SETTINGS, ...parsed };
    }
    const legacyMuted = localStorage.getItem(STORAGE_KEYS.muted) === '1';
    return { ...DEFAULT_AUDIO_SETTINGS, muted: legacyMuted };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

function saveAudio(settings: AudioSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.audio, JSON.stringify(settings));
    localStorage.setItem(STORAGE_KEYS.muted, settings.muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function createInitialHud(progress: PlayerProgress): HudSnapshot {
  const firstAnimal = getAnimalForLevel(1);
  const firstMap = getMapForLevel(1);
  const unlockedHeroes = getUnlockedHeroes(progress.highestLevel, progress.ownedSpecialHeroes);
  const hero = getHeroById(
    unlockedHeroes.includes(progress.equippedHero) ? progress.equippedHero : 'meerkat'
  );
  const maxHp = 3 + progress.extraLivesBought;
  const maxShield = getShieldById(progress.equippedShield).charges;
  return {
    score: 0,
    highScore: progress.highScore,
    isNewRecord: false,
    bananas: progress.bananas,
    skinPoints: progress.skinPoints ?? 0,
    level: 1,
    mapId: firstMap.id,
    mapIndex: firstMap.index,
    mapName: firstMap.name,
    round: 1,
    totalRounds: ROUNDS_PER_ANIMAL,
    animalName: firstAnimal.name,
    animalKind: firstAnimal.kind,
    isBossLevel: firstAnimal.isBossLevel,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    heroId: hero.id,
    heroName: hero.name,
    heroSpecialName: hero.specialName,
    unlockedHeroes,
    waveBanner: null,
    hp: maxHp,
    maxHp,
    shieldCharges: maxShield,
    maxShieldCharges: maxShield,
    frenzyTimer: 0,
    activeStatuses: [],
    combo: 1,
    comboTimerRatio: 0,
    burrowReadyRatio: 1,
    kills: 0,
    enemiesRemaining: 0,
    enemiesTotal: 0,
    difficulty: 'normal',
    equippedWeapon: progress.equippedWeapon,
    equippedShield: progress.equippedShield,
    equippedOutfit: progress.equippedOutfit,
    levelRewardBananas: 0,
    levelRewardSkinPoints: 0,
    lastSavedAnimal: null,
    justUnlockedMap: null,
    justUnlockedHero: null,
    cutsceneText: null,
    gameMode: 'story',
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MeerkatEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const gameSectionRef = useRef<HTMLElement | null>(null);
  const [gameExpanded, setGameExpanded] = useState<boolean>(false);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [activeSiteSection, setActiveSiteSection] = useState<'home' | 'reviews' | 'game' | 'weetjes' | 'dieren'>('home');
  const [siteStats, setSiteStats] = useState<SiteStatsDoc>({ visits: 0, downloads: 0 });
  const [siteStatsLoaded, setSiteStatsLoaded] = useState<boolean>(false);

  const [progress, setProgress] = useState<PlayerProgress>(() => readInitialProgress());
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(() => {
    const p = readInitialProgress();
    return Math.min(130, Math.max(1, p.highestLevel, p.lastCheckpointLevel ?? 1));
  });
  const prevLockedLevelRef = useRef<number>(selectedStartLevel);
  const explicitReplayLevelRef = useRef<number | null>(null);
  const [selectedGameMode, setSelectedGameMode] = useState<GameMode>('story');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [audioOpen, setAudioOpen] = useState<boolean>(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState<boolean>(false);
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardTab>('score');
  const [profileOpen, setProfileOpen] = useState<boolean>(false);
  const [heroesOpen, setHeroesOpen] = useState<boolean>(false);
  const [newsOpen, setNewsOpen] = useState<boolean>(false);
  const [clubsOpen, setClubsOpen] = useState<boolean>(false);
  const [friendsOpen, setFriendsOpen] = useState<boolean>(false);
  const [heroPanelSelected, setHeroPanelSelected] = useState<HeroId>(() => readInitialProgress().equippedHero);
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const authUserRef = useRef<User | null>(auth.currentUser);
  authUserRef.current = authUser;
  const lastLbSyncKeyRef = useRef<string>('');
  const lastSurvSyncKeyRef = useRef<string>('');
  const [activeClub, setActiveClub] = useState<ClubDoc | null>(null);
  const activeClubRef = useRef<ClubDoc | null>(null);
  activeClubRef.current = activeClub;
  const lastClubScoreSubmittedRef = useRef<number>(0);

  // Friend-only 1v1 Showdown state
  const [showdownRooms, setShowdownRooms] = useState<ShowdownRoomDoc[]>([]);
  const [activeShowdownRoomId, setActiveShowdownRoomId] = useState<string | null>(null);
  const activeShowdownRoomRef = useRef<ShowdownRoomDoc | null>(null);
  const showdownFinishedRef = useRef<string | null>(null);

  // Code-based Lobby (Showdown with custom minutes/rounds + Duo Survivor real-player-only)
  const [lobbyOpen, setLobbyOpen] = useState<boolean>(false);
  const [lobbyInitialMode, setLobbyInitialMode] = useState<LobbyMode>('showdown');
  const [activeLobby, setActiveLobby] = useState<GameLobbyDoc | null>(null);
  const activeLobbyRef = useRef<GameLobbyDoc | null>(null);
  activeLobbyRef.current = activeLobby;
  const startedLobbyCodeRef = useRef<string | null>(null);
  const finishedLobbyCodeRef = useRef<string | null>(null);
  const [showdownRules, setShowdownRules] = useState<ShowdownRules>(() => ({
    ...DEFAULT_SHOWDOWN_RULES,
    mapId: getMapForLevel(
      Math.min(130, Math.max(1, readInitialProgress().highestLevel, readInitialProgress().lastCheckpointLevel ?? 1))
    ).id,
  }));

  // Daily poll (stelling van de dag)
  const todayPoll = getDailyPollForDate();
  const [dailyPollOpen, setDailyPollOpen] = useState<boolean>(false);
  const [dailyPollVotes, setDailyPollVotes] = useState<DailyPollVoteDoc[]>([]);
  const [dailyPollLoading, setDailyPollLoading] = useState<boolean>(false);
  const [votedPollDateKey, setVotedPollDateKey] = useState<string>(() => {
    try {
      return localStorage.getItem('dierenwacht_voted_poll_date') || '';
    } catch {
      return '';
    }
  });
  const hasDailyPollNotification = votedPollDateKey !== todayPoll.dateKey;

  // Notification dots & unread news banner
  const [latestNewsPost, setLatestNewsPost] = useState<NewsPost | null>(null);
  const [seenNewsAt, setSeenNewsAt] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('dierenwacht_seen_news_at') || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [dismissedNewsId, setDismissedNewsId] = useState<string>(() => {
    try {
      return localStorage.getItem('dierenwacht_dismissed_news_id') || '';
    } catch {
      return '';
    }
  });
  const [hasClubNotification, setHasClubNotification] = useState<boolean>(false);
  const [seenClubAt, setSeenClubAt] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('dierenwacht_seen_club_at') || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [hasFriendNotification, setHasFriendNotification] = useState<boolean>(false);
  const [seenFriendAt, setSeenFriendAt] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('dierenwacht_seen_friend_at') || '0') || 0;
    } catch {
      return 0;
    }
  });

  // PWA install prompt state
  const deferredInstallPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstallApp, setCanInstallApp] = useState<boolean>(false);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(false);
  const [installTip, setInstallTip] = useState<string | null>(null);

  const [resumeAfterShop, setResumeAfterShop] = useState<boolean>(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => readInitialAudio());
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(readInitialProgress()));

  const stickOriginRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchAttackRef = useRef<boolean>(false);
  const touchMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const checkTouch = () => {
      const touch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(touch);
      setShowTouchControls((prev) => prev || touch || window.innerWidth < 768);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    // One-time New Year 2027 exclusive hero unlock: Roedolf (ONLY on 2027-01-01)
    if (isNewYear2027UnlockActive()) {
      const currNy = progressRef.current;
      const specials = currNy.ownedSpecialHeroes ?? [];
      if (!specials.includes('rudolph')) {
        const nextProg: PlayerProgress = {
          ...currNy,
          ownedSpecialHeroes: [...specials, 'rudolph'],
        };
        progressRef.current = nextProg;
        setProgress(nextProg);
        saveProgress(nextProg);
        engineRef.current?.applyProgress(nextProg);
      }
    }
    let unsubAuth: (() => void) | null = null;
    const authTimer = window.setTimeout(() => {
      try {
        unsubAuth = onAuthStateChanged(auth, (u) => {
          setAuthUser(u);
          authUserRef.current = u;
          if (u) {
            // Unlock exclusive Grijze hoodie skin automatically upon Google sign-in
            const curr = progressRef.current;
            if (!curr.ownedOutfits.includes('grey_hoodie')) {
              const nextProg: PlayerProgress = {
                ...curr,
                ownedOutfits: [...curr.ownedOutfits, 'grey_hoodie'],
              };
              progressRef.current = nextProg;
              setProgress(nextProg);
              saveProgress(nextProg);
              engineRef.current?.applyProgress(nextProg);
            }
            const storedClubId = (() => {
              try {
                return localStorage.getItem('dierenwacht_club_id') || '';
              } catch {
                return '';
              }
            })();
            if (storedClubId) {
              void fetchClubById(storedClubId)
                .then((c) => {
                  if (c) setActiveClub(c);
                })
                .catch(() => {});
            }
          } else {
            setActiveClub(null);
            // Keep grey_hoodie exclusive to signed-in Google accounts
            const curr = progressRef.current;
            if (curr.equippedOutfit === 'grey_hoodie' || curr.ownedOutfits.includes('grey_hoodie')) {
              const nextProg: PlayerProgress = {
                ...curr,
                ownedOutfits: curr.ownedOutfits.filter((id) => id !== 'grey_hoodie'),
                equippedOutfit: curr.equippedOutfit === 'grey_hoodie' ? 'default' : curr.equippedOutfit,
              };
              progressRef.current = nextProg;
              setProgress(nextProg);
              saveProgress(nextProg);
              engineRef.current?.applyProgress(nextProg);
            }
          }
        });
      } catch {
        // Keep game playable offline/if Firebase auth is unavailable
      }
    }, 50);
    return () => {
      window.clearTimeout(authTimer);
      window.removeEventListener('resize', checkTouch);
      unsubAuth?.();
    };
  }, []);

  // Load today's daily poll votes in the background after initial render
  useEffect(() => {
    let active = true;
    const pollTimer = window.setTimeout(() => {
      if (!active) return;
      setDailyPollLoading(true);
      void fetchDailyPollVotes(todayPoll.dateKey)
        .then((votes) => {
          if (!active) return;
          setDailyPollVotes(votes);
          if (auth.currentUser && votes.some((v) => v.uid === auth.currentUser?.uid)) {
            setVotedPollDateKey(todayPoll.dateKey);
            try {
              localStorage.setItem('dierenwacht_voted_poll_date', todayPoll.dateKey);
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {
          // Keep previous state cleanly if offline
        })
        .finally(() => {
          if (active) setDailyPollLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(pollTimer);
    };
  }, [todayPoll.dateKey]);

  // Capture browser PWA install prompt ("Download app" button)
  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) setIsAppInstalled(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredInstallPromptRef.current = e as BeforeInstallPromptEvent;
      setCanInstallApp(true);
      setInstallTip(null);
    };
    const onInstalled = () => {
      deferredInstallPromptRef.current = null;
      setCanInstallApp(false);
      setIsAppInstalled(true);
      setInstallTip('Dierenwacht is geïnstalleerd!');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Subscribe to incoming/active friend-only 1v1 Showdown rooms
  useEffect(() => {
    if (!authUser) {
      setShowdownRooms([]);
      return;
    }
    const unsub = subscribeMyShowdownRooms(setShowdownRooms);
    return () => unsub();
  }, [authUser]);

  // Keep the default level synced forward whenever the player unlocks a new level
  useEffect(() => {
    const lockedLvl = Math.min(130, Math.max(1, progress.highestLevel, progress.lastCheckpointLevel ?? 1));
    if (lockedLvl !== prevLockedLevelRef.current) {
      prevLockedLevelRef.current = lockedLvl;
      explicitReplayLevelRef.current = null;
      setSelectedStartLevel(lockedLvl);
      engineRef.current?.setPreviewStartLevel(lockedLvl);
    }
  }, [progress.highestLevel, progress.lastCheckpointLevel]);

  // Automatically sync leaderboard & survival leaderboard whenever signed in and stats/name update
  useEffect(() => {
    if (!authUser) return;
    const cleanName = progress.displayName || authUser.displayName?.slice(0, 24) || 'Stokstaart';
    const safeOutfit = getCompatibleOutfitForHero(progress.equippedOutfit, progress.equippedHero);
    const lbKey = `${authUser.uid}|${cleanName}|${progress.highScore}|${progress.highestLevel}|${progress.equippedHero}|${safeOutfit}`;
    if (progress.highScore > 0 || progress.highestLevel > 1) {
      if (lbKey !== lastLbSyncKeyRef.current) {
        lastLbSyncKeyRef.current = lbKey;
        void submitLeaderboardEntry({
          displayName: cleanName,
          score: progress.highScore,
          highestLevel: progress.highestLevel,
          kills: hud.kills,
          heroId: progress.equippedHero,
          outfitId: safeOutfit,
        }).catch(() => {});
      }
    }
    const bestSurv = Math.max(progress.bestSurvivalSeconds ?? 0, 0);
    if (bestSurv > 0) {
      const survKey = `${authUser.uid}|${cleanName}|${bestSurv}|${progress.equippedHero}|${safeOutfit}`;
      if (survKey !== lastSurvSyncKeyRef.current) {
        lastSurvSyncKeyRef.current = survKey;
        void submitSurvivalEntry({
          displayName: cleanName,
          survivalSeconds: bestSurv,
          wave: Math.max(1, hud.round),
          kills: hud.kills,
          heroId: progress.equippedHero,
          outfitId: safeOutfit,
        }).catch(() => {});
      }
    }
  }, [
    authUser,
    progress.displayName,
    progress.highScore,
    progress.highestLevel,
    progress.bestSurvivalSeconds,
    progress.equippedHero,
    progress.equippedOutfit,
    hud.kills,
    hud.round,
  ]);

  // Sync public profile (zero PII) immediately when signed in or profile data changes
  useEffect(() => {
    if (!authUser) return;
    void syncPublicProfile({
      displayName: progress.displayName || authUser.displayName?.slice(0, 24) || 'Stokstaart',
      iconId: (progress.profileIcon || 'hoodie_meerkat') as AvatarIconId,
      titleId: progress.profileTitle || 'scout',
      heroId: progress.equippedHero,
      outfitId: progress.equippedOutfit,
      highestLevel: progress.highestLevel,
      highScore: progress.highScore,
      clubId: activeClub?.id ?? '',
    }).catch(() => {});
  }, [
    authUser,
    progress.displayName,
    progress.profileIcon,
    progress.profileTitle,
    progress.equippedHero,
    progress.equippedOutfit,
    progress.highestLevel,
    progress.highScore,
    activeClub?.id,
  ]);

  // Real-time Firestore presence sync during giant Club Arena sessions (NO fake AI!)
  useEffect(() => {
    if (!authUser || !activeClub || !hud.isClubArena || gameState !== 'PLAYING') {
      engineRef.current?.setCoopPlayers([]);
      return;
    }
    const clubId = activeClub.id;
    const unsub = subscribeClubPresence(clubId, (mates) => {
      engineRef.current?.setCoopPlayers(mates);
    });
    const timer = window.setInterval(() => {
      const local = engineRef.current?.getLocalPlayerState();
      if (!local) return;
      void publishClubPresence(clubId, {
        displayName: progressRef.current.displayName || authUser.displayName?.slice(0, 24) || 'Stokstaart',
        heroId: local.heroId,
        outfitId: local.outfitId,
        x: local.x,
        y: local.y,
        angle: local.angle,
        score: local.score,
      });
    }, 280);
    return () => {
      unsub();
      window.clearInterval(timer);
      void clearClubPresence(clubId);
      engineRef.current?.setCoopPlayers([]);
    };
  }, [authUser, activeClub?.id, hud.isClubArena, gameState]);

  // Real-time Firestore sync for friend-only 1v1 Showdown duels (NO fake AI!)
  useEffect(() => {
    if (!authUser || !activeShowdownRoomId) {
      engineRef.current?.setShowdownOpponent(null);
      return;
    }
    showdownFinishedRef.current = null;
    const unsub = subscribeShowdownRoom(activeShowdownRoomId, (room) => {
      if (!room) {
        activeShowdownRoomRef.current = null;
        engineRef.current?.setShowdownOpponent(null);
        setActiveShowdownRoomId(null);
        return;
      }
      activeShowdownRoomRef.current = room;
      const isHost = room.hostUid === authUser.uid;
      const oppState = isHost ? room.guestState : room.hostState;
      engineRef.current?.setShowdownOpponent(oppState);

      if (room.status === 'finished' && room.winnerUid) {
        const winnerName = room.winnerUid === room.hostUid ? room.hostName : room.guestName;
        engineRef.current?.endShowdownMatch(winnerName);
      }
    });

    const interval = window.setInterval(() => {
      const room = activeShowdownRoomRef.current;
      if (!room || room.status === 'finished' || !engineRef.current) return;
      const isHost = room.hostUid === authUser.uid;
      const local = engineRef.current.getLocalShowdownState(authUser.uid);
      if (!local) return;
      void publishShowdownState(room.id, isHost, {
        ...local,
        displayName:
          progressRef.current.displayName || authUser.displayName?.slice(0, 24) || 'Stokstaart',
      });
      if (local.kos >= 3 && showdownFinishedRef.current !== room.id) {
        showdownFinishedRef.current = room.id;
        void finishShowdownRoom(room.id, authUser.uid);
      }
    }, 140);

    return () => {
      unsub();
      window.clearInterval(interval);
      engineRef.current?.setShowdownOpponent(null);
    };
  }, [authUser, activeShowdownRoomId]);

  // Fetch latest news once on startup for unread dot & dismissible lobby banner
  useEffect(() => {
    let active = true;
    void fetchNews(1)
      .then((posts) => {
        if (active && posts.length > 0) setLatestNewsPost(posts[0]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Live club unread message dot (single bounded subscription when in a club)
  useEffect(() => {
    if (!authUser || !activeClub) {
      setHasClubNotification(false);
      return;
    }
    const unsub = subscribeClubMessages(activeClub.id, (msgs) => {
      if (clubsOpen) {
        setHasClubNotification(false);
        return;
      }
      const newestOther = msgs
        .filter((m) => m.uid !== authUser.uid)
        .reduce((acc, m) => Math.max(acc, m.createdAt?.getTime() ?? 0), 0);
      setHasClubNotification(newestOther > seenClubAt);
    });
    return () => unsub();
  }, [authUser, activeClub?.id, clubsOpen, seenClubAt]);

  // Check incoming/accepted friend requests for friend notification dot
  useEffect(() => {
    if (!authUser) {
      setHasFriendNotification(false);
      return;
    }
    let active = true;
    void fetchFriendRequests()
      .then((reqs) => {
        if (!active || friendsOpen) return;
        const hasPendingIncoming = reqs.some(
          (r) => r.status === 'pending' && r.toUid === authUser.uid
        );
        const hasNewAccepted = reqs.some(
          (r) => r.status === 'accepted' && (r.updatedAt?.getTime() ?? 0) > seenFriendAt
        );
        setHasFriendNotification(hasPendingIncoming || hasNewAccepted);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authUser, friendsOpen, seenFriendAt]);

  // Real-time Firestore sync for code-based GameLobby (Showdown 1v1 & Duo Survivor!)
  const activeLobbyCode = activeLobby?.code ?? null;
  useEffect(() => {
    if (!authUser || !activeLobbyCode) return;
    const unsub = subscribeGameLobby(activeLobbyCode, (lobby) => {
      if (!lobby) {
        setActiveLobby(null);
        activeLobbyRef.current = null;
        startedLobbyCodeRef.current = null;
        return;
      }
      setActiveLobby(lobby);
      activeLobbyRef.current = lobby;

      const isHost = lobby.hostUid === authUser.uid;
      const otherName = isHost ? lobby.guestName || 'Vriend' : lobby.hostName || 'Host';
      const otherState = isHost ? lobby.guestState : lobby.hostState;

      // Launch match automatically for both players when Host presses Start
      if (lobby.status === 'active' && startedLobbyCodeRef.current !== lobby.code) {
        startedLobbyCodeRef.current = lobby.code;
        finishedLobbyCodeRef.current = null;
        setLobbyOpen(false);
        setShopOpen(false);
        setActiveShowdownRoomId(null);
        if (lobby.mode === 'duo_survivor') {
          setSelectedGameMode('duo_survivor');
          engineRef.current?.startDuoSurvivorRun(lobby.mapId, otherName, isHost, lobby.modifier);
        } else {
          setSelectedGameMode('showdown');
          engineRef.current?.startShowdownRun(lobby.mapId, otherName, isHost, {
            timeLimitMinutes: lobby.timeLimitMinutes,
            targetRounds: lobby.targetRounds,
            modifier: lobby.modifier,
            mapId: lobby.mapId,
          });
        }
      }

      if (lobby.status === 'active') {
        if (lobby.mode === 'duo_survivor') {
          engineRef.current?.setDuoPartner(otherState);
        } else {
          engineRef.current?.setShowdownOpponent(otherState);
        }
      }

      if (lobby.status === 'finished' && lobby.winnerUid && lobby.mode === 'showdown') {
        const winnerName =
          lobby.winnerUid === 'draw'
            ? 'Gelijkspel'
            : lobby.winnerUid === lobby.hostUid
              ? lobby.hostName
              : lobby.guestName;
        engineRef.current?.endShowdownMatch(winnerName);
      }
    });

    const interval = window.setInterval(() => {
      const lobby = activeLobbyRef.current;
      if (!lobby || lobby.status !== 'active' || !engineRef.current) return;
      const isHost = lobby.hostUid === authUser.uid;
      const cleanDisplay =
        progressRef.current.displayName || authUser.displayName?.slice(0, 24) || 'Stokstaart';
      if (lobby.mode === 'duo_survivor') {
        const local = engineRef.current.getLocalDuoState(authUser.uid);
        if (!local) return;
        void publishGameLobbyState(lobby.code, isHost, { ...local, displayName: cleanDisplay });
      } else {
        const local = engineRef.current.getLocalShowdownState(authUser.uid);
        if (!local) return;
        void publishGameLobbyState(lobby.code, isHost, { ...local, displayName: cleanDisplay });
        if (
          lobby.targetRounds > 0 &&
          local.kos >= lobby.targetRounds &&
          finishedLobbyCodeRef.current !== lobby.code
        ) {
          finishedLobbyCodeRef.current = lobby.code;
          void finishGameLobby(lobby.code, authUser.uid);
        }
      }
    }, 200);

    return () => {
      unsub();
      window.clearInterval(interval);
    };
  }, [authUser, activeLobbyCode]);

  const commitProgress = useCallback(
    (
      next: PlayerProgress,
      opts?: { healOne?: boolean; refreshShield?: boolean; heroSwapped?: boolean }
    ) => {
      progressRef.current = next;
      setProgress(next);
      saveProgress(next);
      engineRef.current?.applyProgress(next, opts);
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sound = new SoundEngine(readInitialAudio());
    soundRef.current = sound;

    const syncFromHud = (snapshot: HudSnapshot) => {
      setHud(snapshot);
      const curr = progressRef.current;
      const isStoryProgression = snapshot.gameMode === 'story' && !snapshot.isClubArena;
      const nextHighest = isStoryProgression
        ? Math.max(curr.highestLevel, snapshot.level)
        : curr.highestLevel;
      if (
        snapshot.bananas !== curr.bananas ||
        snapshot.skinPoints !== (curr.skinPoints ?? 0) ||
        snapshot.highScore !== curr.highScore ||
        nextHighest !== curr.highestLevel
      ) {
        const updated: PlayerProgress = {
          ...curr,
          bananas: Math.max(0, snapshot.bananas),
          skinPoints: Math.max(0, snapshot.skinPoints),
          highScore: Math.max(curr.highScore, snapshot.highScore),
          highestLevel: nextHighest,
        };
        progressRef.current = updated;
        setProgress(updated);
        saveProgress(updated);
      }
    };

    const engine = new MeerkatEngine(
      canvas,
      sound,
      readInitialProgress(),
      'normal',
      {
        onHudUpdate: syncFromHud,
        onStateChange: (nextState, snapshot) => {
          syncFromHud(snapshot);
          setGameState(nextState);
        },
        onLevelClear: (snapshot) => {
          syncFromHud(snapshot);
          if (snapshot.gameMode === 'story' && !snapshot.isClubArena) {
            const curr = progressRef.current;
            const nextCheckpoint = Math.max(curr.lastCheckpointLevel ?? 1, snapshot.level);
            const nextHighest = Math.max(curr.highestLevel, snapshot.level + 1);
            if (nextHighest !== curr.highestLevel || nextCheckpoint !== (curr.lastCheckpointLevel ?? 1)) {
              const updated: PlayerProgress = {
                ...curr,
                highestLevel: nextHighest,
                lastCheckpointLevel: nextCheckpoint,
              };
              progressRef.current = updated;
              setProgress(updated);
              saveProgress(updated);
            }
          }
          if (snapshot.isClubArena && activeClubRef.current) {
            const delta = snapshot.score - lastClubScoreSubmittedRef.current;
            if (delta > 0) {
              lastClubScoreSubmittedRef.current = snapshot.score;
              void updateClubScore(activeClubRef.current.id, delta).catch(() => {});
            }
          }
          setGameState('LEVEL_CLEAR');
        },
        onGameOver: (snapshot) => {
          syncFromHud(snapshot);
          if (snapshot.gameMode === 'survival') {
            const secs = Math.floor(snapshot.survivalSeconds ?? 0);
            const curr = progressRef.current;
            if (secs > (curr.bestSurvivalSeconds ?? 0)) {
              const updated: PlayerProgress = {
                ...curr,
                bestSurvivalSeconds: secs,
              };
              progressRef.current = updated;
              setProgress(updated);
              saveProgress(updated);
            }
          }
          if (snapshot.isClubArena && activeClubRef.current) {
            const delta = snapshot.score - lastClubScoreSubmittedRef.current;
            if (delta > 0) {
              lastClubScoreSubmittedRef.current = snapshot.score;
              void updateClubScore(activeClubRef.current.id, delta).catch(() => {});
            }
          }
          setGameState('GAME_OVER');
        },
      }
    );

    const initProg = readInitialProgress();
    const startLvl = Math.min(130, Math.max(1, initProg.highestLevel, initProg.lastCheckpointLevel ?? 1));
    engine.setPreviewStartLevel(startLvl);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      sound.destroy();
      engineRef.current = null;
      soundRef.current = null;
    };
  }, []);

  const handleUpdateAudio = useCallback((partial: Partial<AudioSettings>) => {
    setAudioSettings((prev) => {
      const next: AudioSettings = { ...prev, ...partial };
      soundRef.current?.unlock();
      soundRef.current?.updateSettings(next);
      saveAudio(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    handleUpdateAudio({ muted: !audioSettings.muted });
  }, [audioSettings.muted, handleUpdateAudio]);

  const handleSelectStartLevel = useCallback((level: number) => {
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    const safeLvl = Math.min(lockedLvl, Math.max(1, Math.round(level)));
    setSelectedStartLevel(safeLvl);
    engineRef.current?.setPreviewStartLevel(safeLvl);
  }, []);

  const handlePlaySpecificLevel = useCallback((level: number) => {
    soundRef.current?.unlock();
    setShopOpen(false);
    setActiveShowdownRoomId(null);
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    const safeLvl = Math.min(lockedLvl, Math.max(1, Math.round(level)));
    explicitReplayLevelRef.current = safeLvl < lockedLvl ? safeLvl : null;
    setSelectedGameMode('story');
    setSelectedStartLevel(safeLvl);
    engineRef.current?.startNewRun(safeLvl);
  }, []);

  const handleSwitchHero = useCallback(
    (id: HeroId) => {
      const curr = progressRef.current;
      const unlocked = getUnlockedHeroes(curr.highestLevel, curr.ownedSpecialHeroes);
      if (!unlocked.includes(id) || curr.equippedHero === id) return;
      soundRef.current?.playHeroSwap();
      commitProgress({ ...curr, equippedHero: id }, { heroSwapped: true });
    },
    [commitProgress]
  );

  const handleCycleHero = useCallback(() => {
    const curr = progressRef.current;
    const unlocked = getUnlockedHeroes(curr.highestLevel, curr.ownedSpecialHeroes);
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(curr.equippedHero);
    const nextHero = unlocked[(idx + 1) % unlocked.length];
    soundRef.current?.playHeroSwap();
    commitProgress({ ...curr, equippedHero: nextHero }, { heroSwapped: true });
  }, [commitProgress]);

  const handlePrevHero = useCallback(() => {
    const curr = progressRef.current;
    const unlocked = getUnlockedHeroes(curr.highestLevel, curr.ownedSpecialHeroes);
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(curr.equippedHero);
    const prevHero = unlocked[(idx - 1 + unlocked.length) % unlocked.length];
    soundRef.current?.playHeroSwap();
    commitProgress({ ...curr, equippedHero: prevHero }, { heroSwapped: true });
  }, [commitProgress]);

  const computePlayerSkillRating = useCallback(() => {
    const p = progressRef.current;
    const weaponIdx = Math.max(0, WEAPONS.findIndex((w) => w.id === p.equippedWeapon));
    const shieldIdx = Math.max(0, SHIELDS.findIndex((s) => s.id === p.equippedShield));
    const upgradeSum = Object.values(p.heroUpgrades ?? {}).reduce(
      (sum, m) => sum + Object.values(m ?? {}).reduce((a, b) => a + b, 0),
      0
    );
    const levelFactor = Math.min(0.65, (Math.max(1, p.highestLevel) - 1) * 0.025);
    const scoreFactor = Math.min(0.35, Math.max(0, p.highScore) / 25000);
    const gearFactor = Math.min(0.35, weaponIdx * 0.03 + shieldIdx * 0.025 + upgradeSum * 0.018);
    return Math.max(0.35, Math.min(1.45, 0.35 + levelFactor + scoreFactor + gearFactor));
  }, []);

  const handlePlayVsBot = useCallback(
    (mapId?: MapId, customRules?: ShowdownRules) => {
      soundRef.current?.unlock();
      setShopOpen(false);
      setFriendsOpen(false);
      setLobbyOpen(false);
      setActiveShowdownRoomId(null);
      activeShowdownRoomRef.current = null;
      setSelectedGameMode('showdown');
      const useRules = customRules ?? showdownRules;
      const targetMapId = customRules?.mapId ?? mapId ?? useRules.mapId ?? getMapForLevel(selectedStartLevel).id;
      engineRef.current?.startBotShowdownRun(targetMapId, computePlayerSkillRating(), useRules);
    },
    [computePlayerSkillRating, selectedStartLevel, showdownRules]
  );

  const handleOpenLobbyModal = useCallback((mode?: LobbyMode) => {
    if (mode) setLobbyInitialMode(mode);
    setLobbyOpen(true);
  }, []);

  const handleOpenDailyPoll = useCallback(() => {
    setDailyPollOpen(true);
    setDailyPollLoading(true);
    void fetchDailyPollVotes(todayPoll.dateKey)
      .then((votes) => {
        setDailyPollVotes(votes);
        if (auth.currentUser && votes.some((v) => v.uid === auth.currentUser?.uid)) {
          setVotedPollDateKey(todayPoll.dateKey);
          try {
            localStorage.setItem('dierenwacht_voted_poll_date', todayPoll.dateKey);
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {})
      .finally(() => setDailyPollLoading(false));
  }, [todayPoll.dateKey]);

  const handleSubmitDailyPollVote = useCallback(
    async (choiceIndex: number, reaction: string) => {
      const curr = progressRef.current;
      await submitDailyPollVote({
        dateKey: todayPoll.dateKey,
        pollId: todayPoll.pollId,
        choiceIndex,
        reaction,
        displayName: curr.displayName || auth.currentUser?.displayName || 'Stokstaart',
        iconId: (curr.profileIcon || 'hoodie_meerkat') as AvatarIconId,
        maxOptionIndex: Math.max(0, todayPoll.options.length - 1),
      });
      setVotedPollDateKey(todayPoll.dateKey);
      try {
        localStorage.setItem('dierenwacht_voted_poll_date', todayPoll.dateKey);
      } catch {
        // ignore
      }
      const refreshed = await fetchDailyPollVotes(todayPoll.dateKey);
      setDailyPollVotes(refreshed);
    },
    [todayPoll.dateKey, todayPoll.options.length, todayPoll.pollId]
  );

  const handleOpenNews = useCallback(() => {
    setNewsOpen(true);
    const now = Date.now();
    setSeenNewsAt(now);
    try {
      localStorage.setItem('dierenwacht_seen_news_at', String(now));
      if (latestNewsPost?.id) {
        setDismissedNewsId(latestNewsPost.id);
        localStorage.setItem('dierenwacht_dismissed_news_id', latestNewsPost.id);
      }
    } catch {
      // ignore
    }
  }, [latestNewsPost?.id]);

  const handleDismissNewsBanner = useCallback(() => {
    if (!latestNewsPost?.id) return;
    setDismissedNewsId(latestNewsPost.id);
    try {
      localStorage.setItem('dierenwacht_dismissed_news_id', latestNewsPost.id);
    } catch {
      // ignore
    }
  }, [latestNewsPost?.id]);

  const handleOpenClubs = useCallback(() => {
    setClubsOpen(true);
    const now = Date.now();
    setSeenClubAt(now);
    setHasClubNotification(false);
    try {
      localStorage.setItem('dierenwacht_seen_club_at', String(now));
    } catch {
      // ignore
    }
  }, []);

  const handleOpenFriends = useCallback(() => {
    setFriendsOpen(true);
    const now = Date.now();
    setSeenFriendAt(now);
    setHasFriendNotification(false);
    try {
      localStorage.setItem('dierenwacht_seen_friend_at', String(now));
    } catch {
      // ignore
    }
  }, []);

  const handleStart = useCallback(() => {
    soundRef.current?.unlock();
    setShopOpen(false);
    setActiveShowdownRoomId(null);
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    if (selectedGameMode === 'club_arena') {
      handleOpenClubs();
      return;
    }
    if (selectedGameMode === 'duo_survivor') {
      handleOpenLobbyModal('duo_survivor');
      return;
    }
    if (selectedGameMode === 'showdown') {
      handlePlayVsBot(getMapForLevel(lockedLvl).id, showdownRules);
      return;
    }
    explicitReplayLevelRef.current = null;
    setSelectedStartLevel(lockedLvl);
    if (selectedGameMode === 'survival') {
      engineRef.current?.startSurvivalRun(lockedLvl);
      return;
    }
    engineRef.current?.startNewRun(lockedLvl);
  }, [handleOpenClubs, handleOpenLobbyModal, handlePlayVsBot, selectedGameMode, showdownRules]);

  const handleRestart = useCallback(() => {
    soundRef.current?.unlock();
    setShopOpen(false);
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    if (hud.gameMode === 'survival') {
      engineRef.current?.startSurvivalRun(lockedLvl);
      return;
    }
    if (hud.gameMode === 'duo_survivor') {
      handleOpenLobbyModal('duo_survivor');
      return;
    }
    if (hud.gameMode === 'showdown' && hud.isBotShowdown) {
      handlePlayVsBot(showdownRules.mapId, showdownRules);
      return;
    }
    if (hud.gameMode === 'showdown' && activeShowdownRoomRef.current && authUser) {
      const room = activeShowdownRoomRef.current;
      const isHost = room.hostUid === authUser.uid;
      const oppName = isHost ? room.guestName : room.hostName;
      engineRef.current?.startShowdownRun(room.mapId, oppName, isHost, showdownRules);
      return;
    }
    engineRef.current?.startNewRun(explicitReplayLevelRef.current ?? lockedLvl);
  }, [authUser, handleOpenLobbyModal, handlePlayVsBot, hud.gameMode, hud.isBotShowdown, showdownRules]);

  const handleNextLevel = useCallback(() => {
    soundRef.current?.unlock();
    setShopOpen(false);
    if ((hud.isClubArena || hud.gameMode === 'club_arena') && activeClubRef.current) {
      const club = activeClubRef.current;
      engineRef.current?.startClubArenaRun(club.mapId, club.name);
      return;
    }
    engineRef.current?.startNextLevel();
  }, [hud.gameMode, hud.isClubArena]);

  const handlePause = useCallback(() => {
    setGameState('PAUSED');
    engineRef.current?.setState('PAUSED');
  }, []);

  const handleResume = useCallback(() => {
    soundRef.current?.unlock();
    setGameState('PLAYING');
    engineRef.current?.setState('PLAYING');
  }, []);

  const handleOpenShop = useCallback(() => {
    soundRef.current?.unlock();
    if (gameState === 'PLAYING') {
      setResumeAfterShop(true);
      setGameState('PAUSED');
      engineRef.current?.setState('PAUSED');
    } else {
      setResumeAfterShop(false);
    }
    setShopOpen(true);
  }, [gameState]);

  const handleCloseShop = useCallback(() => {
    setShopOpen(false);
    if (resumeAfterShop) {
      setResumeAfterShop(false);
      setGameState('PLAYING');
      engineRef.current?.setState('PLAYING');
    }
  }, [resumeAfterShop]);

  const handleReturnTitle = useCallback(() => {
    setShopOpen(false);
    setAudioOpen(false);
    setLeaderboardOpen(false);
    setProfileOpen(false);
    setHeroesOpen(false);
    setNewsOpen(false);
    setClubsOpen(false);
    setDailyPollOpen(false);
    setFriendsOpen(false);
    setLobbyOpen(false);
    setResumeAfterShop(false);
    setActiveShowdownRoomId(null);
    activeShowdownRoomRef.current = null;
    explicitReplayLevelRef.current = null;
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    setSelectedStartLevel(lockedLvl);
    engineRef.current?.setPreviewStartLevel(lockedLvl);
    engineRef.current?.setShowdownOpponent(null);
    engineRef.current?.setDuoPartner(null);
    setGameState('TITLE_MENU');
    engineRef.current?.returnToTitle();
  }, []);

  const handleBuyWeapon = useCallback(
    (id: WeaponId) => {
      const def = WEAPONS.find((w) => w.id === id) ?? getWeaponById(id);
      const curr = progressRef.current;
      if (curr.ownedWeapons.includes(id) || curr.bananas < def.price) return;
      soundRef.current?.playPurchase();
      commitProgress({
        ...curr,
        bananas: curr.bananas - def.price,
        ownedWeapons: [...curr.ownedWeapons, id],
        equippedWeapon: id,
      });
    },
    [commitProgress]
  );

  const handleEquipWeapon = useCallback(
    (id: WeaponId) => {
      const curr = progressRef.current;
      if (!curr.ownedWeapons.includes(id)) return;
      soundRef.current?.playCoin();
      commitProgress({ ...curr, equippedWeapon: id });
    },
    [commitProgress]
  );

  const handleBuyShield = useCallback(
    (id: ShieldId) => {
      const def = SHIELDS.find((s) => s.id === id) ?? getShieldById(id);
      const curr = progressRef.current;
      if (curr.ownedShields.includes(id) || curr.bananas < def.price) return;
      soundRef.current?.playPurchase();
      commitProgress(
        {
          ...curr,
          bananas: curr.bananas - def.price,
          ownedShields: [...curr.ownedShields, id],
          equippedShield: id,
        },
        { refreshShield: true }
      );
    },
    [commitProgress]
  );

  const handleEquipShield = useCallback(
    (id: ShieldId) => {
      const curr = progressRef.current;
      if (!curr.ownedShields.includes(id)) return;
      soundRef.current?.playCoin();
      commitProgress({ ...curr, equippedShield: id }, { refreshShield: true });
    },
    [commitProgress]
  );

  const handleBuyOutfit = useCallback(
    (id: OutfitId) => {
      const def = OUTFITS.find((o) => o.id === id);
      if (!def) return;
      if (def.loginExclusive) {
        void signInForLeaderboard().catch(() => {});
        return;
      }
      const curr = progressRef.current;
      if (curr.ownedOutfits.includes(id)) return;
      if (typeof def.skinPointsPrice === 'number' && def.skinPointsPrice > 0) {
        const sp = curr.skinPoints ?? 0;
        if (sp < def.skinPointsPrice) return;
        soundRef.current?.playPurchase();
        commitProgress({
          ...curr,
          skinPoints: sp - def.skinPointsPrice,
          ownedOutfits: [...curr.ownedOutfits, id],
          equippedOutfit: id,
        });
        return;
      }
      if (curr.bananas < def.price) return;
      soundRef.current?.playPurchase();
      commitProgress({
        ...curr,
        bananas: curr.bananas - def.price,
        ownedOutfits: [...curr.ownedOutfits, id],
        equippedOutfit: id,
      });
    },
    [commitProgress]
  );

  const handleEquipOutfit = useCallback(
    (id: OutfitId) => {
      const def = OUTFITS.find((o) => o.id === id);
      if (def?.loginExclusive && !authUserRef.current) return;
      const curr = progressRef.current;
      if (!curr.ownedOutfits.includes(id)) return;
      soundRef.current?.playCoin();
      commitProgress({ ...curr, equippedOutfit: id });
    },
    [commitProgress]
  );

  const handleBuyBandage = useCallback(() => {
    const curr = progressRef.current;
    if (curr.bananas < UPGRADE_PRICES.bandage || hud.hp >= hud.maxHp) return;
    soundRef.current?.playPickup('heart');
    commitProgress({ ...curr, bananas: curr.bananas - UPGRADE_PRICES.bandage }, { healOne: true });
  }, [commitProgress, hud.hp, hud.maxHp]);

  const handleBuyExtraLife = useCallback(() => {
    const curr = progressRef.current;
    if (curr.extraLivesBought >= UPGRADE_PRICES.extraLife.length) return;
    const price = UPGRADE_PRICES.extraLife[curr.extraLivesBought];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({
      ...curr,
      bananas: curr.bananas - price,
      extraLivesBought: curr.extraLivesBought + 1,
    });
  }, [commitProgress]);

  const handleBuyBoots = useCallback(() => {
    const curr = progressRef.current;
    if (curr.bootsLevel >= UPGRADE_PRICES.boots.length) return;
    const price = UPGRADE_PRICES.boots[curr.bootsLevel];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, bootsLevel: curr.bootsLevel + 1 });
  }, [commitProgress]);

  const handleBuyDig = useCallback(() => {
    const curr = progressRef.current;
    if (curr.digLevel >= UPGRADE_PRICES.dig.length) return;
    const price = UPGRADE_PRICES.dig[curr.digLevel];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, digLevel: curr.digLevel + 1 });
  }, [commitProgress]);

  const handleBuyMagnet = useCallback(() => {
    const curr = progressRef.current;
    if (curr.magnetLevel >= UPGRADE_PRICES.magnet.length) return;
    const price = UPGRADE_PRICES.magnet[curr.magnetLevel];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, magnetLevel: curr.magnetLevel + 1 });
  }, [commitProgress]);

  const handleBuyWard = useCallback(() => {
    const curr = progressRef.current;
    if (curr.wardLevel >= UPGRADE_PRICES.ward.length) return;
    const price = UPGRADE_PRICES.ward[curr.wardLevel];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, wardLevel: curr.wardLevel + 1 });
  }, [commitProgress]);

  const handleBuyCrit = useCallback(() => {
    const curr = progressRef.current;
    const lvl = curr.critLevel ?? 0;
    if (lvl >= UPGRADE_PRICES.crit.length) return;
    const price = UPGRADE_PRICES.crit[lvl];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, critLevel: lvl + 1 });
  }, [commitProgress]);

  const handleBuyReflex = useCallback(() => {
    const curr = progressRef.current;
    const lvl = curr.reflexLevel ?? 0;
    if (lvl >= UPGRADE_PRICES.reflex.length) return;
    const price = UPGRADE_PRICES.reflex[lvl];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, reflexLevel: lvl + 1 });
  }, [commitProgress]);

  const handleBuyRegen = useCallback(() => {
    const curr = progressRef.current;
    const lvl = curr.regenLevel ?? 0;
    if (lvl >= UPGRADE_PRICES.regen.length) return;
    const price = UPGRADE_PRICES.regen[lvl];
    if (curr.bananas < price) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - price, regenLevel: lvl + 1 });
  }, [commitProgress]);

  const handleBuyChiliStart = useCallback(() => {
    const curr = progressRef.current;
    if (curr.chiliStartOwned || curr.bananas < UPGRADE_PRICES.chiliStart) return;
    soundRef.current?.playPurchase();
    commitProgress({ ...curr, bananas: curr.bananas - UPGRADE_PRICES.chiliStart, chiliStartOwned: true });
  }, [commitProgress]);

  const handleBuyHeroUpgrade = useCallback(
    (heroId: HeroId, upgradeId: string) => {
      const curr = progressRef.current;
      const defs = HERO_UPGRADES[heroId] ?? [];
      const def = defs.find((d) => d.id === upgradeId);
      if (!def) return;
      const lvl = getHeroUpgradeLevel(curr, heroId, upgradeId);
      if (lvl >= def.prices.length) return;
      const price = def.prices[lvl];
      if (curr.bananas < price) return;
      soundRef.current?.playPurchase();
      const prevMap = curr.heroUpgrades ?? {};
      const prevHeroMap = prevMap[heroId] ?? {};
      commitProgress({
        ...curr,
        bananas: curr.bananas - price,
        heroUpgrades: {
          ...prevMap,
          [heroId]: { ...prevHeroMap, [upgradeId]: lvl + 1 },
        },
      });
    },
    [commitProgress]
  );

  const handleSaveProfile = useCallback(
    (patch: { displayName: string; profileIcon: AvatarIconId; profileTitle: string }) => {
      const curr = progressRef.current;
      const cleanName = sanitizePlayerName(patch.displayName) || 'Stokstaart';
      persistPlayerName(cleanName);
      commitProgress({ ...curr, ...patch, displayName: cleanName, nameChosen: true });
    },
    [commitProgress]
  );

  const handleConfirmFirstName = useCallback(
    (displayName: string) => {
      const curr = progressRef.current;
      const cleanName = sanitizePlayerName(displayName) || 'Stokstaart';
      persistPlayerName(cleanName);
      commitProgress({ ...curr, displayName: cleanName, nameChosen: true });
    },
    [commitProgress]
  );

  const handleClubChange = useCallback((club: ClubDoc | null) => {
    setActiveClub(club);
    try {
      if (club) localStorage.setItem('dierenwacht_club_id', club.id);
      else localStorage.removeItem('dierenwacht_club_id');
    } catch {
      // ignore
    }
  }, []);

  const handleStartClubArena = useCallback((club: ClubDoc) => {
    soundRef.current?.unlock();
    setClubsOpen(false);
    setShopOpen(false);
    lastClubScoreSubmittedRef.current = 0;
    engineRef.current?.startClubArenaRun(club.mapId, club.name);
  }, []);

  const handleChallengeFriend = useCallback(
    async (friendUid: string, friendName: string, mapId: MapId) => {
      if (!authUser) throw new Error('Log eerst in met Google.');
      const hostName =
        progressRef.current.displayName || authUser.displayName?.slice(0, 24) || 'Stokstaart';
      await createShowdownInvite({
        hostName,
        guestUid: friendUid,
        guestName: friendName,
        mapId,
      });
    },
    [authUser]
  );

  const handleAcceptShowdown = useCallback(
    async (room: ShowdownRoomDoc) => {
      if (!authUser) return;
      soundRef.current?.unlock();
      if (room.status === 'invited') {
        await acceptShowdownInvite(room.id);
      }
      const isHost = room.hostUid === authUser.uid;
      const oppName = isHost ? room.guestName : room.hostName;
      activeShowdownRoomRef.current = { ...room, status: 'active' };
      setActiveShowdownRoomId(room.id);
      setFriendsOpen(false);
      setShopOpen(false);
      setSelectedGameMode('showdown');
      engineRef.current?.startShowdownRun(room.mapId, oppName, isHost);
    },
    [authUser]
  );

  const handleDeclineShowdown = useCallback(
    async (roomId: string) => {
      if (activeShowdownRoomId === roomId) {
        setActiveShowdownRoomId(null);
        activeShowdownRoomRef.current = null;
      }
      await leaveShowdownRoom(roomId);
    },
    [activeShowdownRoomId]
  );

  const handleInstallApp = useCallback(async () => {
    void recordAppDownloadOnce()
      .then((next) => {
        setSiteStats(next);
        setSiteStatsLoaded(true);
      })
      .catch(() => {});

    if (isAppInstalled) {
      setInstallTip('Superbanaan staat al op je apparaat!');
      return;
    }
    const promptEvt = deferredInstallPromptRef.current;
    if (promptEvt) {
      try {
        await promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice.outcome === 'accepted') {
          deferredInstallPromptRef.current = null;
          setCanInstallApp(false);
          setIsAppInstalled(true);
          setInstallTip('Gelukt! Superbanaan wordt geïnstalleerd.');
        }
      } catch {
        setInstallTip('Installeren geannuleerd.');
      }
      return;
    }
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setInstallTip('Tik in Safari op Deel (vierkant met pijl) → Zet op beginscherm.');
    } else {
      setInstallTip('Open het browsermenu (⋮) en kies "App installeren" of "Toevoegen aan startscherm".');
    }
  }, [isAppInstalled]);

  // Count real site visit at most once every 24 hours per browser (deferred so first frame paints instantly)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      recordSiteVisitOnce()
        .then((stats) => {
          setSiteStats(stats);
          setSiteStatsLoaded(true);
        })
        .catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  // Track which site section is currently visible so its top nav link turns orange
  useEffect(() => {
    const sectionIds: Array<'home' | 'reviews' | 'game' | 'weetjes' | 'dieren'> = [
      'home',
      'reviews',
      'game',
      'weetjes',
      'dieren',
    ];
    const updateActive = () => {
      if (gameExpanded) {
        setActiveSiteSection('game');
        return;
      }
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      if (scrollY + winHeight >= docHeight - 60) {
        setActiveSiteSection('dieren');
        return;
      }
      const marker = scrollY + Math.min(220, winHeight * 0.3);
      let current: 'home' | 'reviews' | 'game' | 'weetjes' | 'dieren' = 'home';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top + scrollY <= marker) {
          current = id;
        }
      }
      setActiveSiteSection(current);
    };
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, [gameExpanded]);

  // Open straight on Game when launched from the installed app or direct game link (?game=1 / #game)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const wantsDownload = params.has('download') || window.location.hash === '#home';
    const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
    const wantsGame = params.has('game') || window.location.hash === '#game' || isStandalone;
    if (wantsDownload) {
      setActiveSiteSection('home');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (wantsGame) {
      setActiveSiteSection('game');
      if (isStandalone) {
        setGameExpanded(true);
      } else {
        window.setTimeout(() => {
          gameSectionRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 60);
      }
    }
  }, []);

  const handleCopyGameLink = useCallback(async () => {
    const url = `${window.location.origin}${window.location.pathname}?game=1#game`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
    } catch {
      setInstallTip(`Speellink: ${url}`);
      setLinkCopied(true);
    }
    window.setTimeout(() => setLinkCopied(false), 2400);
  }, []);

  const handleSignIn = useCallback(async () => {
    await signInForLeaderboard();
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutLeaderboard();
  }, []);

  useEffect(() => {
    const heroKeys: Record<string, HeroId> = {
      Digit1: 'meerkat',
      Digit2: 'jaguar',
      Digit3: 'fennec',
      Digit4: 'polar_bear',
      Digit5: 'eagle',
      Digit6: 'crocodile',
      Digit7: 'komodo',
      Digit8: 'sea_turtle',
      Digit9: 'panda',
      Digit0: 'night_wolf',
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        if (e.code === 'Escape') target.blur();
        return;
      }
      if (e.code === 'KeyM') {
        handleToggleMute();
        return;
      }
      const anyModalOpen =
        shopOpen ||
        leaderboardOpen ||
        audioOpen ||
        profileOpen ||
        heroesOpen ||
        newsOpen ||
        clubsOpen ||
        friendsOpen;
      if (e.code === 'KeyQ' && (gameState === 'PLAYING' || gameState === 'PAUSED') && !anyModalOpen) {
        handleCycleHero();
        return;
      }
      if (
        heroKeys[e.code] &&
        !anyModalOpen &&
        gameState !== 'INTRO_CAPTURE' &&
        gameState !== 'RESCUE_ANIM'
      ) {
        handleSwitchHero(heroKeys[e.code]);
        return;
      }
      if (
        e.code === 'KeyB' &&
        !leaderboardOpen &&
        !profileOpen &&
        !heroesOpen &&
        !newsOpen &&
        !clubsOpen &&
        !friendsOpen &&
        gameState !== 'INTRO_CAPTURE' &&
        gameState !== 'RESCUE_ANIM'
      ) {
        if (shopOpen) handleCloseShop();
        else handleOpenShop();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (profileOpen) setProfileOpen(false);
        else if (heroesOpen) setHeroesOpen(false);
        else if (newsOpen) setNewsOpen(false);
        else if (clubsOpen) setClubsOpen(false);
        else if (friendsOpen) setFriendsOpen(false);
        else if (leaderboardOpen) setLeaderboardOpen(false);
        else if (audioOpen) setAudioOpen(false);
        else if (dailyPollOpen) setDailyPollOpen(false);
        else if (lobbyOpen) setLobbyOpen(false);
        else if (shopOpen) handleCloseShop();
        else if (gameState === 'PLAYING') handlePause();
        else if (gameState === 'PAUSED') handleResume();
        else if (gameExpanded && e.code === 'Escape') setGameExpanded(false);
        return;
      }
      if (e.code === 'Enter' && !anyModalOpen) {
        if (gameState === 'TITLE_MENU') {
          e.preventDefault();
          handleStart();
        } else if (gameState === 'GAME_OVER') {
          e.preventDefault();
          handleRestart();
        } else if (gameState === 'LEVEL_CLEAR') {
          e.preventDefault();
          handleNextLevel();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    shopOpen,
    audioOpen,
    leaderboardOpen,
    profileOpen,
    heroesOpen,
    newsOpen,
    clubsOpen,
    friendsOpen,
    dailyPollOpen,
    lobbyOpen,
    gameExpanded,
    handleCloseShop,
    handleCycleHero,
    handleNextLevel,
    handleOpenShop,
    handlePause,
    handleRestart,
    handleResume,
    handleStart,
    handleSwitchHero,
    handleToggleMute,
  ]);

  // Lock page scrolling while game is expanded and resize canvas immediately on toggle
  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    if (gameExpanded) {
      htmlEl.classList.add('game-expanded-lock');
      bodyEl.classList.add('game-expanded-lock');
    } else {
      htmlEl.classList.remove('game-expanded-lock');
      bodyEl.classList.remove('game-expanded-lock');
    }
    const raf = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 90);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      htmlEl.classList.remove('game-expanded-lock');
      bodyEl.classList.remove('game-expanded-lock');
    };
  }, [gameExpanded]);

  const syncTouchInput = useCallback((active: boolean) => {
    engineRef.current?.setTouchInput({
      moveX: touchMoveRef.current.x,
      moveY: touchMoveRef.current.y,
      active,
      attacking: touchAttackRef.current,
    });
  }, []);

  const handleStickStart = (e: React.TouchEvent<HTMLDivElement>) => {
    soundRef.current?.unlock();
    const touch = e.changedTouches[0];
    if (!touch || stickOriginRef.current !== null) return;
    stickOriginRef.current = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
    touchMoveRef.current = { x: 0, y: 0 };
    setStickOffset({ x: 0, y: 0 });
    syncTouchInput(true);
  };

  const handleStickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const origin = stickOriginRef.current;
    if (!origin) return;
    const touch = Array.from(e.changedTouches).find((t) => t.identifier === origin.id);
    if (!touch) return;
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    const maxR = 40;
    const len = Math.hypot(dx, dy);
    const clampedLen = Math.min(len, maxR);
    const nx = len > 0.1 ? dx / len : 0;
    const ny = len > 0.1 ? dy / len : 0;
    setStickOffset({ x: nx * clampedLen, y: ny * clampedLen });
    touchMoveRef.current = { x: nx * (clampedLen / maxR), y: ny * (clampedLen / maxR) };
    syncTouchInput(true);
  };

  const handleStickEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const origin = stickOriginRef.current;
    if (origin && !Array.from(e.changedTouches).some((t) => t.identifier === origin.id)) {
      return;
    }
    stickOriginRef.current = null;
    touchMoveRef.current = { x: 0, y: 0 };
    setStickOffset({ x: 0, y: 0 });
    syncTouchInput(touchAttackRef.current);
  };

  const handleAttackTouchStart = () => {
    soundRef.current?.unlock();
    touchAttackRef.current = true;
    syncTouchInput(true);
  };

  const handleAttackTouchEnd = () => {
    touchAttackRef.current = false;
    syncTouchInput(stickOriginRef.current !== null);
  };

  const scrollToGame = () => {
    gameSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeMap = getMapById(hud.mapId);
  const unlockedHeroes = getUnlockedHeroes(progress.highestLevel, progress.ownedSpecialHeroes);

  return (
    <div className="min-h-screen bg-[#0a0b0e] text-[#f4f4f5] selection:bg-[#f97316] selection:text-[#0a0b0e]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#272b36] bg-[#0a0b0e]/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#home" className="flex items-center gap-3 group">
            <img
              src="./app-icon.jpg?v=3"
              alt="Superbanaan"
              className="h-9 w-9 rounded-lg border border-[#2a2f3c] object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <div className="flex flex-col leading-none">
              <span className="font-display text-lg font-bold tracking-tight text-[#f4f4f5]">
                Superbanaan
              </span>
              <span className="hidden sm:block text-[10px] font-mono-num text-[#71717a] mt-0.5">
                superbanaan.nl
              </span>
            </div>
          </a>

          <nav className="flex items-center gap-4 sm:gap-7 text-sm font-medium">
            {([
              { id: 'home', label: 'Home' },
              { id: 'reviews', label: 'Reviews' },
              { id: 'game', label: 'Game' },
              { id: 'weetjes', label: 'Weetjes' },
              { id: 'dieren', label: 'Dieren' },
            ] as const).map((item) => {
              const isActive = activeSiteSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => setActiveSiteSection(item.id)}
                  className={
                    isActive
                      ? 'py-1 border-b-2 border-[#f97316] font-semibold text-[#f97316] transition-colors hover:text-[#fb923c]'
                      : `${item.id === 'game' ? '' : 'hidden sm:inline '}py-1 border-b-2 border-transparent text-[#a1a1aa] transition-colors hover:text-[#f4f4f5]`
                  }
                >
                  {item.label}
                </a>
              );
            })}
            <button
              type="button"
              onClick={() => setGameExpanded(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#f97316] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Vergroot game</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Home / Hero Section — Exact 50/50 Split */}
      <section
        id="home"
        className="scroll-mt-16 border-b border-[#272b36] bg-[#0a0b0e]"
      >
        <div className="grid w-full grid-cols-1 md:grid-cols-2 md:min-h-[calc(100dvh-4rem)] md:max-h-[820px]">
          {/* Linker helft: foto vult precies de helft van de bladzijde */}
          <div className="relative w-full h-[42vh] min-h-[260px] md:h-full overflow-hidden border-b md:border-b-0 md:border-r border-[#272b36] bg-[#12141a]">
            <img
              src={heroBannerImg}
              alt="Superbanaan game helden — stokstaartje, jaguar en Roedolf"
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Rechter helft: naam Superbanaan, intro en knoppen */}
          <div className="flex flex-col items-start justify-center bg-[radial-gradient(ellipse_at_top_right,rgba(249,115,22,0.14),transparent_62%)] px-6 py-12 sm:px-10 md:px-12 lg:px-16 xl:px-20">
            <div className="max-w-lg w-full">
              <div className="font-mono-num text-xs font-semibold tracking-[0.16em] text-[#f97316]">
                superbanaan.nl
              </div>
              <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.02] tracking-tight text-[#f4f4f5]">
                SUPER<span className="text-[#f97316]">BANAAN</span>
              </h1>

              <p className="mt-5 text-base lg:text-lg leading-relaxed text-[#a1a1aa]">
                Speel direct via de gamelink of download Superbanaan als app. Ontdek daarnaast echte dierenweetjes met foto’s en handige diereninfo.
              </p>

              <p className="mt-5 text-xs sm:text-sm font-mono-num tracking-wide text-[#a1a1aa]">
                14 helden · 130 levels · echte dierenweetjes
              </p>

              <div className="mt-8 flex flex-wrap items-start gap-3">
                <button
                  type="button"
                  onClick={scrollToGame}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#f97316] px-5 py-3 text-sm font-semibold text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Speel via link</span>
                </button>

                <div className="flex flex-col items-start">
                  <button
                    type="button"
                    onClick={() => void handleInstallApp()}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2a2f3c] bg-[#181b22] px-5 py-3 text-sm font-semibold text-[#f4f4f5] transition-colors hover:border-[#f97316]/70 hover:bg-[#1f242e] cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#f97316]" />
                    <span>Download app</span>
                  </button>

                  {/* Echte tellers direct onder de downloadknop */}
                  <div className="mt-2.5 pl-0.5 space-y-1 text-xs font-mono-num text-[#a1a1aa]">
                    <div>
                      Downloads:{' '}
                      <span className="font-semibold text-[#f4f4f5]">
                        {siteStatsLoaded ? siteStats.downloads.toLocaleString('nl-NL') : '…'}
                      </span>
                    </div>
                    <div>
                      Bezoekers:{' '}
                      <span className="font-semibold text-[#f97316]">
                        {siteStatsLoaded ? siteStats.visits.toLocaleString('nl-NL') : '…'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyGameLink()}
                  className="inline-flex items-center gap-1.5 px-2 py-3 text-xs font-semibold text-[#a1a1aa] transition-colors hover:text-[#f97316] cursor-pointer"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#f97316]" />
                      <span className="text-[#f97316]">Gamelink gekopieerd</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Kopieer gamelink</span>
                    </>
                  )}
                </button>
              </div>

              {installTip && (
                <p className="mt-3 text-xs leading-relaxed text-[#fb923c]">
                  {installTip}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Reviews rechtstreeks op de site — tussen Home en Game */}
      <GameReviewsSection
        user={authUser}
        progress={progress}
        onSignIn={handleSignIn}
      />

      {/* Game Section */}
      <section
        id="game"
        ref={gameSectionRef}
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f4f4f5]">
              Game
            </h2>
            <p className="mt-1 text-sm text-[#a1a1aa]">
              Speel Superbanaan direct hieronder of vergroot het scherm voor het hele uitzicht.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGameExpanded((v) => !v)}
            className="self-start sm:self-auto inline-flex items-center gap-2 text-sm font-semibold text-[#f97316] transition-colors hover:text-[#fb923c] cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" />
            <span>Open op volledig scherm</span>
          </button>
        </div>

        {/* Game Window (expands seamlessly without unmounting canvas) */}
        <div
          className={
            gameExpanded
              ? 'fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col bg-[#0a0b0e]'
              : 'overflow-hidden rounded-2xl border-2 border-[#2a2f3c] bg-[#12141a] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9)]'
          }
        >
          {/* Window Top Bar */}
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#272b36] bg-[#12141a] px-4">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#f97316]" aria-hidden="true" />
              <span className="text-sm font-semibold tracking-wide text-[#f4f4f5]">
                Game
              </span>
              <span className="text-xs text-[#71717a] hidden sm:inline">
                Superbanaan
              </span>
            </div>

            <button
              type="button"
              onClick={() => setGameExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#f97316]/50 bg-[#181b22] px-3 py-1.5 text-xs font-semibold text-[#f4f4f5] transition-colors hover:border-[#f97316] hover:bg-[#f97316] hover:text-[#0a0b0e] cursor-pointer"
              aria-label={gameExpanded ? 'Verklein game' : 'Vergroot game'}
            >
              {gameExpanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Verkleinen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Vergroten</span>
                </>
              )}
            </button>
          </div>

          {/* Contained Game Viewport */}
          <div
            className={
              gameExpanded
                ? 'relative flex-1 min-h-0 w-full overflow-hidden transform-gpu'
                : 'relative h-[560px] sm:h-[640px] lg:h-[700px] w-full overflow-hidden transform-gpu'
            }
          >
            <main
              className="relative w-full h-full overflow-hidden select-none touch-none transition-colors duration-500"
              style={{ backgroundColor: activeMap.bgOuter }}
            >
      <canvas
        ref={canvasRef}
        className={`block w-full h-full touch-none select-none ${gameState === 'PLAYING' && !shopOpen && !leaderboardOpen ? 'cursor-crosshair' : 'cursor-default'}`}
      />

      {gameState === 'PLAYING' && (
        <GameHud
          hud={hud}
          muted={audioSettings.muted}
          onToggleMute={handleToggleMute}
          onOpenAudio={() => setAudioOpen(true)}
          onPause={handlePause}
          onOpenShop={handleOpenShop}
          onCycleHero={handleCycleHero}
          onGoLobby={handleReturnTitle}
        />
      )}

      {(gameState === 'INTRO_CAPTURE' || gameState === 'RESCUE_ANIM') && hud.cutsceneText && (
        <div
          onClick={() => engineRef.current?.skipCutscene()}
          className="fixed inset-x-0 bottom-10 z-20 flex flex-col items-center justify-center px-6 text-center cursor-pointer"
        >
          <div className="px-6 py-3 rounded-xl bg-[#2B190C]/85 backdrop-blur-sm border border-[#FFF8EB]/18 shadow-xl animate-rise">
            <div className="font-display text-xl sm:text-2xl font-bold text-[#FFF8EB]">
              {hud.cutsceneText}
            </div>
            <div className="mt-1 text-[11px] text-[#FFF8EB]/68">
              Tik of druk op Spatie om door te gaan
            </div>
          </div>
        </div>
      )}

      {gameState === 'PLAYING' && hud.isClubArena && hud.clubName && (
        <div className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-emerald-400/45 bg-[#0f2419]/85 px-3 py-1 text-[11px] font-black text-emerald-200 shadow-lg">
          Club-arena: {hud.clubName}
        </div>
      )}

      {gameState === 'TITLE_MENU' &&
        !shopOpen &&
        !audioOpen &&
        !leaderboardOpen &&
        !profileOpen &&
        !heroesOpen &&
        !newsOpen &&
        !clubsOpen &&
        !dailyPollOpen &&
        !friendsOpen &&
        !lobbyOpen && (() => {
          const pendingShowdownCount = showdownRooms.filter(
            (r) => r.status === 'invited' && authUser && r.guestUid === authUser.uid
          ).length;
          const latestNewsMs = latestNewsPost?.createdAt?.getTime() ?? 0;
          const hasNewsNotification = Boolean(latestNewsPost && latestNewsMs > seenNewsAt);
          const latestUnreadNews =
            hasNewsNotification && latestNewsPost && latestNewsPost.id !== dismissedNewsId
              ? {
                  id: latestNewsPost.id,
                  title: latestNewsPost.title,
                  category: latestNewsPost.category,
                }
              : null;
          return (
            <TitleOverlay
              progress={progress}
              selectedStartLevel={selectedStartLevel}
              selectedGameMode={selectedGameMode}
              equippedHero={progress.equippedHero}
              equippedOutfit={getCompatibleOutfitForHero(progress.equippedOutfit, progress.equippedHero)}
              activeClub={activeClub}
              activeLobbyCode={activeLobby?.code ?? null}
              pendingShowdownCount={pendingShowdownCount}
              hasNewsNotification={hasNewsNotification}
              hasClubNotification={hasClubNotification}
              hasFriendNotification={hasFriendNotification || pendingShowdownCount > 0}
              latestUnreadNews={latestUnreadNews}
              onDismissNewsBanner={handleDismissNewsBanner}
              isLoggedIn={Boolean(authUser)}
              canInstallApp={canInstallApp}
              isAppInstalled={isAppInstalled}
              installTip={installTip}
              muted={audioSettings.muted}
              isTouchDevice={isTouchDevice}
              onSignIn={handleSignIn}
              onSelectStartLevel={handleSelectStartLevel}
              onPlaySpecificLevel={handlePlaySpecificLevel}
              onSelectGameMode={setSelectedGameMode}
              onCycleHero={handleCycleHero}
              onPrevHero={handlePrevHero}
              onStart={handleStart}
              onPlayVsBot={() => handlePlayVsBot(showdownRules.mapId, showdownRules)}
              onOpenLobby={handleOpenLobbyModal}
              onOpenHeroes={() => {
                setHeroPanelSelected(progress.equippedHero);
                setHeroesOpen(true);
              }}
              onOpenNews={handleOpenNews}
              onOpenClubs={handleOpenClubs}
              onOpenFriends={handleOpenFriends}
              onOpenProfile={() => setProfileOpen(true)}
              onOpenShop={handleOpenShop}
              onOpenDailyPoll={handleOpenDailyPoll}
              dailyPollQuestion={todayPoll.question}
              dailyPollVoteCount={dailyPollVotes.length}
              hasDailyPollNotification={hasDailyPollNotification}
              onOpenLeaderboard={() => {
                setLeaderboardTab('score');
                setLeaderboardOpen(true);
              }}
              onInstallApp={() => {
                void handleInstallApp();
              }}
              onOpenAudio={() => setAudioOpen(true)}
              onToggleMute={handleToggleMute}
            />
          );
        })()}

      {gameState === 'PAUSED' && !shopOpen && !audioOpen && !leaderboardOpen && (
        <PauseOverlay
          unlockedHeroes={unlockedHeroes}
          equippedHero={hud.heroId}
          equippedOutfit={progress.equippedOutfit}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onSwitchHero={handleSwitchHero}
          onResume={handleResume}
          onOpenShop={handleOpenShop}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenAudio={() => setAudioOpen(true)}
          onRestart={handleRestart}
          onTitle={handleReturnTitle}
        />
      )}

      {gameState === 'LEVEL_CLEAR' && !shopOpen && !audioOpen && !leaderboardOpen && (
        <LevelClearOverlay
          hud={hud}
          onOpenShop={handleOpenShop}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onNextLevel={handleNextLevel}
          onSwitchHero={handleSwitchHero}
          onTitle={handleReturnTitle}
        />
      )}

      {gameState === 'GAME_OVER' && !shopOpen && !audioOpen && !leaderboardOpen && (
        <GameOverOverlay
          hud={hud}
          checkpointLevel={Math.max(1, progress.lastCheckpointLevel ?? 1)}
          bestSurvivalSeconds={Math.max(progress.bestSurvivalSeconds ?? 0, Math.floor(hud.survivalSeconds ?? 0))}
          onRestart={handleRestart}
          onOpenShop={handleOpenShop}
          onOpenLeaderboard={(tab) => {
            setLeaderboardTab(tab ?? (hud.gameMode === 'survival' ? 'survival' : 'score'));
            setLeaderboardOpen(true);
          }}
          onTitle={handleReturnTitle}
        />
      )}

      {shopOpen && (
        <ShopModal
          progress={progress}
          isLoggedIn={Boolean(authUser)}
          currentHp={hud.hp}
          maxHp={hud.maxHp}
          inRun={gameState === 'PAUSED' || gameState === 'LEVEL_CLEAR'}
          onClose={handleCloseShop}
          onGoLobby={handleReturnTitle}
          onSignIn={handleSignIn}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={handleEquipWeapon}
          onBuyShield={handleBuyShield}
          onEquipShield={handleEquipShield}
          onBuyOutfit={handleBuyOutfit}
          onEquipOutfit={handleEquipOutfit}
          onSwitchHero={handleSwitchHero}
          onBuyBandage={handleBuyBandage}
          onBuyExtraLife={handleBuyExtraLife}
          onBuyBoots={handleBuyBoots}
          onBuyDig={handleBuyDig}
          onBuyMagnet={handleBuyMagnet}
          onBuyWard={handleBuyWard}
          onBuyCrit={handleBuyCrit}
          onBuyReflex={handleBuyReflex}
          onBuyRegen={handleBuyRegen}
          onBuyChiliStart={handleBuyChiliStart}
        />
      )}

      {audioOpen && (
        <AudioSettingsModal
          settings={audioSettings}
          mapName={activeMap.name}
          onChange={handleUpdateAudio}
          onTestSfx={() => soundRef.current?.playTestSfx()}
          onClose={() => setAudioOpen(false)}
          onGoLobby={handleReturnTitle}
        />
      )}

      {leaderboardOpen && (
        <LeaderboardModal
          playerName={progress.displayName || 'Stokstaart'}
          bestScore={Math.max(progress.highScore, hud.score)}
          highestLevel={progress.highestLevel}
          kills={hud.kills}
          bestSurvivalSeconds={Math.max(progress.bestSurvivalSeconds ?? 0, Math.floor(hud.survivalSeconds ?? 0))}
          survivalWave={Math.max(1, hud.round)}
          initialTab={leaderboardTab}
          heroId={hud.heroId}
          outfitId={getCompatibleOutfitForHero(progress.equippedOutfit, hud.heroId)}
          onClose={() => setLeaderboardOpen(false)}
          onGoLobby={handleReturnTitle}
        />
      )}

      <ProfileModal
        open={profileOpen}
        user={authUser}
        progress={progress}
        onClose={() => setProfileOpen(false)}
        onGoLobby={handleReturnTitle}
        onSaveProfile={handleSaveProfile}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <HeroUpgradesPanel
        open={heroesOpen}
        progress={progress}
        selectedHeroId={heroPanelSelected}
        onSelectHero={(hId) => {
          setHeroPanelSelected(hId);
          handleSwitchHero(hId);
        }}
        onBuyUpgrade={handleBuyHeroUpgrade}
        onClose={() => setHeroesOpen(false)}
        onGoLobby={handleReturnTitle}
      />

      <NewsModal
        open={newsOpen}
        user={authUser}
        displayName={progress.displayName || authUser?.displayName?.slice(0, 24) || 'Stokstaart'}
        onClose={() => setNewsOpen(false)}
        onGoLobby={handleReturnTitle}
      />

      <ClubsModal
        open={clubsOpen}
        user={authUser}
        progress={progress}
        activeClub={activeClub}
        onClubChange={handleClubChange}
        onStartClubArena={handleStartClubArena}
        onSignIn={handleSignIn}
        onClose={() => setClubsOpen(false)}
        onGoLobby={handleReturnTitle}
      />

      <FriendsModal
        open={friendsOpen}
        user={authUser}
        progress={progress}
        selectedMapId={getMapForLevel(selectedStartLevel).id}
        showdownRooms={showdownRooms}
        onSignIn={handleSignIn}
        onChallengeFriend={handleChallengeFriend}
        onPlayVsBot={handlePlayVsBot}
        onAcceptShowdown={handleAcceptShowdown}
        onDeclineShowdown={handleDeclineShowdown}
        onClose={() => setFriendsOpen(false)}
        onGoLobby={handleReturnTitle}
      />

      <LobbyModal
        open={lobbyOpen}
        user={authUser}
        progress={progress}
        activeLobby={activeLobby}
        rules={showdownRules}
        initialMode={lobbyInitialMode}
        onRulesChange={setShowdownRules}
        onLobbyChange={(lobby) => {
          setActiveLobby(lobby);
          activeLobbyRef.current = lobby;
          if (!lobby) startedLobbyCodeRef.current = null;
        }}
        onStartBotShowdown={(rules) => handlePlayVsBot(rules.mapId, rules)}
        onSignIn={handleSignIn}
        onClose={() => setLobbyOpen(false)}
        onGoLobby={handleReturnTitle}
      />

      <DailyPollModal
        open={dailyPollOpen}
        poll={todayPoll}
        votes={dailyPollVotes}
        loading={dailyPollLoading}
        user={authUser}
        displayName={progress.displayName || 'Stokstaart'}
        iconId={(progress.profileIcon || 'hoodie_meerkat') as AvatarIconId}
        onSubmitVote={handleSubmitDailyPollVote}
        onSignIn={handleSignIn}
        onClose={() => setDailyPollOpen(false)}
      />

      <WelcomeNameModal
        open={!progress.nameChosen}
        initialName={progress.displayName}
        onConfirm={handleConfirmFirstName}
      />

      {showTouchControls && gameState === 'PLAYING' && !shopOpen && !audioOpen && !leaderboardOpen && !lobbyOpen && !dailyPollOpen && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 sm:px-6 pb-5"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        >
          {/* Multi-touch floating virtual joystick */}
          <div
            onTouchStart={handleStickStart}
            onTouchMove={handleStickMove}
            onTouchEnd={handleStickEnd}
            onTouchCancel={handleStickEnd}
            className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#2B190C]/48 border-2 border-[#FFF8EB]/32 flex items-center justify-center touch-none shadow-lg"
            aria-label="Loop-joystick"
          >
            <div
              className="w-11 h-11 rounded-full bg-[#FFF8EB]/85 shadow-md"
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            />
          </div>

          {/* Right thumb action buttons */}
          <div className="pointer-events-auto flex flex-col items-end gap-2.5">
            {unlockedHeroes.length > 1 && (
              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  handleCycleHero();
                }}
                onClick={handleCycleHero}
                className="px-3 py-1.5 rounded-full bg-[#2B190C]/82 border border-[#FFE14D]/45 text-[#FFF8EB] text-[11px] font-semibold active:scale-95 shadow-md"
              >
                Wissel dier
              </button>
            )}
            <div className="flex items-end gap-3">
              {/* Special button with circular cooldown indicator */}
              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  soundRef.current?.unlock();
                  engineRef.current?.triggerBurrow();
                }}
                onClick={() => engineRef.current?.triggerBurrow()}
                className="relative w-16 h-16 rounded-full bg-[#214F49]/88 border-2 text-[#FFF8EB] text-[11px] font-bold flex flex-col items-center justify-center active:scale-95 shadow-lg"
                style={{
                  borderColor: hud.burrowReadyRatio >= 0.99 ? '#7CEBE0' : 'rgba(255,248,235,0.28)',
                  opacity: hud.burrowReadyRatio >= 0.99 ? 1 : 0.72,
                }}
              >
                <span>Special</span>
                {hud.burrowReadyRatio < 0.99 && (
                  <span className="text-[9px] font-mono-num text-[#FFE14D]">
                    {Math.round(hud.burrowReadyRatio * 100)}%
                  </span>
                )}
              </button>

              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  handleAttackTouchStart();
                }}
                onTouchEnd={handleAttackTouchEnd}
                onTouchCancel={handleAttackTouchEnd}
                onMouseDown={handleAttackTouchStart}
                onMouseUp={handleAttackTouchEnd}
                className="w-[78px] h-[78px] rounded-full bg-[#C9422B]/92 border-2 border-[#FFF8EB]/50 text-[#FFF8EB] text-sm font-bold flex items-center justify-center active:scale-95 shadow-xl"
              >
                Slaan
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
          </div>
        </div>
      </section>

      {/* Dierenweetjes & Dierenencyclopedie */}
      <AnimalInfoSection
        isLoggedIn={Boolean(authUser)}
        onSignIn={() => void handleSignIn()}
      />

      {/* Footer */}
      <footer className="border-t border-[#1f232c] bg-[#0a0b0e]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#f4f4f5]">
            <img
              src="./app-icon.jpg?v=3"
              alt="Superbanaan"
              className="h-6 w-6 rounded-md border border-[#2a2f3c] object-cover"
            />
            <span>Superbanaan</span>
            <span className="font-mono-num text-xs font-normal text-[#71717a]">superbanaan.nl</span>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-[#a1a1aa]">
            <a href="#home" className="transition-colors hover:text-[#f4f4f5]">
              Home
            </a>
            <a href="#reviews" className="transition-colors hover:text-[#f4f4f5]">
              Reviews
            </a>
            <a href="#game" className="transition-colors hover:text-[#f97316]">
              Game
            </a>
            <a href="#weetjes" className="transition-colors hover:text-[#f4f4f5]">
              Weetjes
            </a>
            <a href="#dieren" className="transition-colors hover:text-[#f4f4f5]">
              Dieren
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
