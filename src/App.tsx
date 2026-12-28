import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { ClubsModal } from './components/ClubsModal';
import { FriendsModal } from './components/FriendsModal';
import { GameHud } from './components/GameHud';
import { GameOverOverlay } from './components/GameOverOverlay';
import { HeroUpgradesPanel } from './components/HeroUpgradesPanel';
import { LeaderboardModal, LeaderboardTab } from './components/LeaderboardModal';
import { LevelClearOverlay } from './components/LevelClearOverlay';
import { NewsModal } from './components/NewsModal';
import { PauseOverlay } from './components/PauseOverlay';
import { ProfileModal } from './components/ProfileModal';
import { ReviewModal } from './components/ReviewModal';
import { ShopModal } from './components/ShopModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WelcomeNameModal } from './components/WelcomeNameModal';
import { auth, testConnection } from './firebase/config';
import {
  signInForLeaderboard,
  signOutLeaderboard,
  submitLeaderboardEntry,
  submitSurvivalEntry,
} from './firebase/leaderboard';
import {
  acceptShowdownInvite,
  clearClubPresence,
  ClubDoc,
  createShowdownInvite,
  fetchClubById,
  finishShowdownRoom,
  leaveShowdownRoom,
  publishClubPresence,
  publishShowdownState,
  ShowdownRoomDoc,
  subscribeClubPresence,
  subscribeMyShowdownRooms,
  subscribeShowdownRoom,
  syncPublicProfile,
  updateClubScore,
} from './firebase/social';
import { DEFAULT_AUDIO_SETTINGS, SoundEngine } from './game/audio';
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
  GameMode,
  GameState,
  HeroId,
  HudSnapshot,
  MapId,
  OutfitId,
  PlayerProgress,
  ShieldId,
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
};

function readInitialProgress(): PlayerProgress {
  const base = createDefaultProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress> & { coins?: number };
    const bananas =
      typeof parsed.bananas === 'number'
        ? parsed.bananas
        : typeof parsed.coins === 'number'
        ? parsed.coins
        : base.bananas;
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
      magnetLevel: typeof parsed.magnetLevel === 'number' ? Math.max(0, Math.min(2, parsed.magnetLevel)) : 0,
      wardLevel: typeof parsed.wardLevel === 'number' ? Math.max(0, Math.min(2, parsed.wardLevel)) : 0,
      critLevel: typeof parsed.critLevel === 'number' ? Math.max(0, Math.min(3, parsed.critLevel)) : 0,
      reflexLevel: typeof parsed.reflexLevel === 'number' ? Math.max(0, Math.min(3, parsed.reflexLevel)) : 0,
      regenLevel: typeof parsed.regenLevel === 'number' ? Math.max(0, Math.min(2, parsed.regenLevel)) : 0,
      heroUpgrades: parsed.heroUpgrades && typeof parsed.heroUpgrades === 'object' ? parsed.heroUpgrades : {},
      profileIcon: parsed.profileIcon ?? 'hoodie_meerkat',
      profileTitle: typeof parsed.profileTitle === 'string' ? parsed.profileTitle : 'scout',
      displayName: typeof parsed.displayName === 'string' && parsed.displayName.trim().length >= 2 ? parsed.displayName.trim().slice(0, 24) : 'Stokstaart',
      nameChosen:
        parsed.nameChosen === true ||
        (typeof parsed.displayName === 'string' &&
          parsed.displayName.trim().length >= 2 &&
          parsed.displayName.trim() !== 'Stokstaart'),
    };
  } catch {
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
  const unlockedHeroes = getUnlockedHeroes(progress.highestLevel);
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

  const [progress, setProgress] = useState<PlayerProgress>(() => readInitialProgress());
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(() => {
    const p = readInitialProgress();
    return Math.min(130, Math.max(1, p.highestLevel, p.lastCheckpointLevel ?? 1));
  });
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
  const [reviewOpen, setReviewOpen] = useState<boolean>(false);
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
    void testConnection();
    const unsubAuth = onAuthStateChanged(auth, (u) => {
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
    return () => {
      window.removeEventListener('resize', checkTouch);
      unsubAuth();
    };
  }, []);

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

  // Sync current locked story level strictly forward (never return to completed levels)
  useEffect(() => {
    const lockedLvl = Math.min(130, Math.max(1, progress.highestLevel, progress.lastCheckpointLevel ?? 1));
    if (selectedStartLevel !== lockedLvl) {
      setSelectedStartLevel(lockedLvl);
      engineRef.current?.setPreviewStartLevel(lockedLvl);
    }
  }, [progress.highestLevel, progress.lastCheckpointLevel, selectedStartLevel]);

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
      const nextHighest = Math.max(curr.highestLevel, snapshot.level);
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

  const handleSelectStartLevel = useCallback((_level: number) => {
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    setSelectedStartLevel(lockedLvl);
    engineRef.current?.setPreviewStartLevel(lockedLvl);
  }, []);

  const handleSwitchHero = useCallback(
    (id: HeroId) => {
      const curr = progressRef.current;
      const unlocked = getUnlockedHeroes(curr.highestLevel);
      if (!unlocked.includes(id) || curr.equippedHero === id) return;
      soundRef.current?.playHeroSwap();
      commitProgress({ ...curr, equippedHero: id }, { heroSwapped: true });
    },
    [commitProgress]
  );

  const handleCycleHero = useCallback(() => {
    const curr = progressRef.current;
    const unlocked = getUnlockedHeroes(curr.highestLevel);
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(curr.equippedHero);
    const nextHero = unlocked[(idx + 1) % unlocked.length];
    soundRef.current?.playHeroSwap();
    commitProgress({ ...curr, equippedHero: nextHero }, { heroSwapped: true });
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
    (mapId?: MapId) => {
      soundRef.current?.unlock();
      setShopOpen(false);
      setFriendsOpen(false);
      setActiveShowdownRoomId(null);
      activeShowdownRoomRef.current = null;
      setSelectedGameMode('showdown');
      const targetMapId = mapId ?? getMapForLevel(selectedStartLevel).id;
      engineRef.current?.startBotShowdownRun(targetMapId, computePlayerSkillRating());
    },
    [computePlayerSkillRating, selectedStartLevel]
  );

  const handleStart = useCallback(() => {
    soundRef.current?.unlock();
    setShopOpen(false);
    setActiveShowdownRoomId(null);
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    if (selectedGameMode === 'club_arena') {
      setClubsOpen(true);
      return;
    }
    if (selectedGameMode === 'showdown') {
      handlePlayVsBot(getMapForLevel(lockedLvl).id);
      return;
    }
    if (selectedGameMode === 'survival') {
      engineRef.current?.startSurvivalRun(lockedLvl);
      return;
    }
    engineRef.current?.startNewRun(lockedLvl);
  }, [handlePlayVsBot, selectedGameMode]);

  const handleRestart = useCallback(() => {
    soundRef.current?.unlock();
    setShopOpen(false);
    const curr = progressRef.current;
    const lockedLvl = Math.min(130, Math.max(1, curr.highestLevel, curr.lastCheckpointLevel ?? 1));
    if (hud.gameMode === 'survival') {
      engineRef.current?.startSurvivalRun(lockedLvl);
      return;
    }
    if (hud.gameMode === 'showdown' && hud.isBotShowdown) {
      handlePlayVsBot(getMapForLevel(lockedLvl).id);
      return;
    }
    if (hud.gameMode === 'showdown' && activeShowdownRoomRef.current && authUser) {
      const room = activeShowdownRoomRef.current;
      const isHost = room.hostUid === authUser.uid;
      const oppName = isHost ? room.guestName : room.hostName;
      engineRef.current?.startShowdownRun(room.mapId, oppName, isHost);
      return;
    }
    engineRef.current?.startNewRun(lockedLvl);
  }, [authUser, handlePlayVsBot, hud.gameMode, hud.isBotShowdown]);

  const handleNextLevel = useCallback(() => {
    soundRef.current?.unlock();
    setShopOpen(false);
    engineRef.current?.startNextLevel();
  }, []);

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
    setFriendsOpen(false);
    setReviewOpen(false);
    setResumeAfterShop(false);
    setActiveShowdownRoomId(null);
    activeShowdownRoomRef.current = null;
    engineRef.current?.setShowdownOpponent(null);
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
      try {
        localStorage.setItem('stokstaart_leaderboard_name_v1', patch.displayName);
      } catch {
        // ignore storage errors
      }
      commitProgress({ ...curr, ...patch, nameChosen: true });
    },
    [commitProgress]
  );

  const handleConfirmFirstName = useCallback(
    (displayName: string) => {
      const curr = progressRef.current;
      try {
        localStorage.setItem('stokstaart_leaderboard_name_v1', displayName);
      } catch {
        // ignore storage errors
      }
      commitProgress({ ...curr, displayName, nameChosen: true });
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
    if (isAppInstalled) {
      setInstallTip('Dierenwacht staat al op je apparaat!');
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
          setInstallTip('Gelukt! Dierenwacht wordt geïnstalleerd.');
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
        friendsOpen ||
        reviewOpen;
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
        !reviewOpen &&
        gameState !== 'INTRO_CAPTURE' &&
        gameState !== 'RESCUE_ANIM'
      ) {
        if (shopOpen) handleCloseShop();
        else handleOpenShop();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (reviewOpen) setReviewOpen(false);
        else if (profileOpen) setProfileOpen(false);
        else if (heroesOpen) setHeroesOpen(false);
        else if (newsOpen) setNewsOpen(false);
        else if (clubsOpen) setClubsOpen(false);
        else if (friendsOpen) setFriendsOpen(false);
        else if (leaderboardOpen) setLeaderboardOpen(false);
        else if (audioOpen) setAudioOpen(false);
        else if (shopOpen) handleCloseShop();
        else if (gameState === 'PLAYING') handlePause();
        else if (gameState === 'PAUSED') handleResume();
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
    reviewOpen,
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

  const activeMap = getMapById(hud.mapId);
  const unlockedHeroes = getUnlockedHeroes(progress.highestLevel);

  return (
    <main
      className="relative w-full h-full overflow-hidden transition-colors duration-500"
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
        !friendsOpen &&
        !reviewOpen && (
          <TitleOverlay
            progress={progress}
            selectedStartLevel={selectedStartLevel}
            selectedGameMode={selectedGameMode}
            equippedHero={progress.equippedHero}
            equippedOutfit={getCompatibleOutfitForHero(progress.equippedOutfit, progress.equippedHero)}
            activeClub={activeClub}
            pendingShowdownCount={
              showdownRooms.filter((r) => r.status === 'invited' && authUser && r.guestUid === authUser.uid)
                .length
            }
            isLoggedIn={Boolean(authUser)}
            canInstallApp={canInstallApp}
            isAppInstalled={isAppInstalled}
            installTip={installTip}
            muted={audioSettings.muted}
            isTouchDevice={isTouchDevice}
            onSignIn={handleSignIn}
            onSelectStartLevel={handleSelectStartLevel}
            onSelectGameMode={setSelectedGameMode}
            onCycleHero={handleCycleHero}
            onStart={handleStart}
            onPlayVsBot={() => handlePlayVsBot(getMapForLevel(selectedStartLevel).id)}
            onOpenHeroes={() => {
              setHeroPanelSelected(progress.equippedHero);
              setHeroesOpen(true);
            }}
            onOpenNews={() => setNewsOpen(true)}
            onOpenClubs={() => setClubsOpen(true)}
            onOpenFriends={() => setFriendsOpen(true)}
            onOpenProfile={() => setProfileOpen(true)}
            onOpenShop={handleOpenShop}
            onOpenLeaderboard={() => {
              setLeaderboardTab('score');
              setLeaderboardOpen(true);
            }}
            onOpenReview={() => setReviewOpen(true)}
            onInstallApp={() => {
              void handleInstallApp();
            }}
            onOpenAudio={() => setAudioOpen(true)}
            onToggleMute={handleToggleMute}
          />
        )}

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

      <ReviewModal
        open={reviewOpen}
        user={authUser}
        progress={progress}
        onSignIn={handleSignIn}
        onClose={() => setReviewOpen(false)}
        onGoLobby={handleReturnTitle}
      />

      <WelcomeNameModal
        open={!progress.nameChosen}
        initialName={progress.displayName}
        onConfirm={handleConfirmFirstName}
      />

      {showTouchControls && gameState === 'PLAYING' && !shopOpen && !audioOpen && !leaderboardOpen && (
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
  );
}
