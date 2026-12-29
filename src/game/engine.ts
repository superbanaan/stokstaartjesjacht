import { SoundEngine } from './audio';
import {
  getAnimalForLevel,
  getCompatibleOutfitForHero,
  getHeroById,
  getHeroForMap,
  getHeroUpgradeBonuses,
  getMapById,
  getMapForLevel,
  getShieldById,
  getSkinPointsReward,
  getUnlockedHeroes,
  getWeaponById,
  pickRandomBotLoadout,
  ROUNDS_PER_ANIMAL,
} from './catalog';
import { getCurrentSeasonTheme } from './season';
import { drawHeroTopDown, drawRescueAnimal } from './drawAnimals';
import {
  ActiveStatus,
  AmbientMote,
  AnimalDef,
  ClubCoopPlayer,
  DIFFICULTIES,
  DifficultyId,
  FloatingText,
  FootprintDecal,
  GameMode,
  GameState,
  GrassTuft,
  GroundHazard,
  HeroDef,
  HeroId,
  HudSnapshot,
  HumanEnemy,
  HumanKind,
  MapDef,
  MapId,
  MatchModifier,
  Meerkat,
  Obstacle,
  Particle,
  Pickup,
  PickupKind,
  PlayerProgress,
  Projectile,
  RescueCage,
  ShowdownPlayerState,
  ShowdownRules,
  SlashEffect,
  TouchInput,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpAngle(current: number, target: number, t: number): number {
  const diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * t;
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}

const TOURIST_SHIRTS = ['#2A9D8F', '#E76F51', '#457B9D', '#E9C46A'];
const SKIN_TONES = ['#F2C9A5', '#E0AC7E', '#C68652', '#8D5524'];
const HAIR_COLORS = ['#3B2820', '#6E472B', '#231F20', '#B57B3A'];

interface Callbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStateChange: (state: GameState, snapshot: HudSnapshot) => void;
  onLevelClear: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
}

export class MeerkatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private callbacks: Callbacks;

  private width = 1280;
  private height = 720;
  private worldW = 1680;
  private worldH = 1140;
  private camX = 0;
  private camY = 0;
  private dpr = 1;

  private state: GameState = 'TITLE_MENU';
  private difficulty: DifficultyId = 'normal';
  private progress: PlayerProgress;
  private isNewRecord = false;
  private isClubArena = false;
  private clubName: string | null = null;
  private coopPlayers: ClubCoopPlayer[] = [];
  private gameMode: GameMode = 'story';
  private showdownOpponent: ShowdownPlayerState | null = null;
  private showdownOpponentName: string | null = null;
  private showdownIsHost = true;
  private showdownMyKos = 0;
  private showdownOppKos = 0;
  private showdownWinner: string | null = null;
  private showdownHitCooldown = 0;
  private showdownOppWasZero = false;
  private showdownRespawnTimer = 0;
  private isBotShowdown = false;
  private showdownBotSkill = 0.7;
  private showdownBotAttackCd = 0;
  private showdownBotStrafeTimer = 0;
  private showdownBotStrafeDir = 1;
  private showdownBotRespawnTimer = 0;
  private showdownBotHitFlash = 0;
  private showdownTimeLimitMinutes = 0;
  private showdownTimeLeftSeconds: number | null = null;
  private showdownTargetRounds = 3;
  private matchModifier: MatchModifier = 'normal';
  private duoPartnerName: string | null = null;
  private duoPartnerState: ShowdownPlayerState | null = null;
  private duoDowned = false;
  private survivalSeconds = 0;
  private survivalScoreTick = 0;

  private score = 0;
  private level = 1;
  private previewStartLevel = 1;
  private currentMap: MapDef = getMapForLevel(1);
  private round = 1;
  private waveBanner: string | null = null;
  private waveBannerTimer = 0;
  private cutsceneText: string | null = null;
  private cutsceneTimer = 0;
  private roundPauseTimer = 0;
  private cageDropTriggered = false;
  private levelRewardBananas = 0;
  private levelRewardSkinPoints = 0;
  private footstepTimer = 0;
  private footstepSide: -1 | 1 = 1;
  private lastSavedAnimal: AnimalDef | null = null;
  private justUnlockedMap: MapDef | null = null;
  private justUnlockedHero: HeroDef | null = null;
  private combo = 1;
  private comboTimer = 0;
  private readonly comboDuration = 4.5;
  private kills = 0;
  private enemiesTotalInRound = 0;
  private bananaSpawnTimer = 3.2;

  private swingHitIds = new Set<number>();
  private swingActiveDamage = 0;
  private swingActiveReach = 0;
  private swingActiveArcHalf = 0;
  private swingActiveIsSweep = false;
  private swingActiveKnock = 0;
  private swingActiveStun = 0;
  private swingActiveAngle = 0;
  private swingActivePoison = false;
  private swingActiveBurn = false;
  private swingShowdownHit = false;
  private swingHitAny = false;

  private nextId = 1;
  private elapsed = 0;
  private hitStopTimer = 0;
  private shakeIntensity = 0;
  private hudEmitTimer = 0;

  private meerkat: Meerkat;
  private cage: RescueCage;
  private obstacles: Obstacle[] = [];
  private grassTufts: GrassTuft[] = [];
  private footprints: FootprintDecal[] = [];
  private reindeerTracks: {
    x: number;
    y: number;
    angle: number;
    life: number;
    maxLife: number;
    tickTimer: number;
    side: -1 | 1;
  }[] = [];
  private reindeerBellTimer = 0;
  private reindeerTrackTimer = 0;
  private groundPatches: {
    x: number;
    y: number;
    rx: number;
    ry: number;
    rot: number;
    kind: 'patch' | 'pebble' | 'crack';
    alpha: number;
    shade: 'dark' | 'light';
  }[] = [];
  private snowDrifts: {
    x: number;
    y: number;
    rx: number;
    ry: number;
    rot: number;
    phase: number;
    speed: number;
  }[] = [];
  private motes: AmbientMote[] = [];
  private hazards: GroundHazard[] = [];
  private enemies: HumanEnemy[] = [];
  private projectiles: Projectile[] = [];
  private slashes: SlashEffect[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];

  private keys = new Set<string>();
  private mouseX = 640;
  private mouseY = 360;
  private mouseDown = false;
  private mouseActive = false;
  private touchInput: TouchInput = { moveX: 0, moveY: 0, active: false, attacking: false };

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    sound: SoundEngine,
    initialProgress: PlayerProgress,
    initialDifficulty: DifficultyId,
    callbacks: Callbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.sound = sound;
    this.progress = { ...initialProgress };
    this.difficulty = 'normal';
    this.callbacks = callbacks;

    this.currentMap = getMapForLevel(1);
    this.meerkat = this.createMeerkat();
    this.cage = this.createCage(1);
    this.handleResize();
    this.buildScenery();
    this.seedAmbientMotes();
    this.seedTitleShowcase();
    this.bindEvents();
    this.emitHud();

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private getActiveHero(): HeroDef {
    const unlocked = getUnlockedHeroes(this.progress.highestLevel, this.progress.ownedSpecialHeroes);
    const id = unlocked.includes(this.progress.equippedHero) ? this.progress.equippedHero : 'meerkat';
    return getHeroById(id);
  }

  private getMaxHp(): number {
    return 3 + this.progress.extraLivesBought;
  }

  private getMaxShield(): number {
    return getShieldById(this.progress.equippedShield).charges;
  }

  private getBurrowCooldown(): number {
    const hero = this.getActiveHero();
    const up = getHeroUpgradeBonuses(this.progress, hero.id);
    return Math.max(1.5, hero.specialCooldown - this.progress.digLevel * 0.28 - up.specialCdReduction);
  }

  private createMeerkat(): Meerkat {
    const hero = this.getActiveHero();
    const maxHp = this.getMaxHp();
    const maxShield = this.getMaxShield();
    return {
      x: this.worldW * 0.5,
      y: this.worldH * 0.66,
      vx: 0,
      vy: 0,
      angle: -Math.PI * 0.5,
      aimAngle: -Math.PI * 0.5,
      radius: hero.radius,
      hp: maxHp,
      maxHp,
      shieldCharges: maxShield,
      maxShieldCharges: maxShield,
      invulnTimer: 0,
      attackCooldown: 0,
      attackAnimTimer: 0,
      attackSwingDir: 1,
      attackArcAngle: -Math.PI * 0.5,
      attackComboStep: 0,
      burrowCooldown: 0,
      burrowMaxCooldown: this.getBurrowCooldown(),
      burrowTimer: 0,
      specialKind: 'burrow',
      specialHitIds: new Set<number>(),
      burrowDirX: 0,
      burrowDirY: -1,
      frenzyTimer: 0,
      prevFrenzyActive: false,
      poisonTimer: 0,
      poisonTickTimer: 0,
      dizzyTimer: 0,
      burnTimer: 0,
      sugarTimer: 0,
      exhaustedTimer: 0,
      inMud: false,
      walkPhase: 0,
      tailWag: 0,
      dustTimer: 0,
      standAlert: 0,
      swapFlash: 0,
    };
  }

  private createCage(level: number): RescueCage {
    const animal = getAnimalForLevel(level);
    return {
      x: this.worldW * 0.5,
      y: this.worldH * 0.36,
      radius: animal.cageRadius,
      animal,
      unlocked: false,
      cageDropped: true,
      dropY: 0,
      dropVel: 0,
      wobble: 0,
      celebratePhase: 0,
      animalRunX: 0,
      animalRunY: 0,
      showExclamation: 0,
      barsRemaining: 5,
    };
  }

  private seedAmbientMotes(): void {
    this.motes = [];
    const count = 42;
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: Math.random() * this.worldW,
        y: Math.random() * this.worldH,
        vx: randRange(-18, 28),
        vy: randRange(12, 34),
        size: randRange(2, 4.5),
        alpha: randRange(0.22, 0.58),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildScenery(): void {
    this.obstacles = [];
    this.grassTufts = [];
    this.footprints = [];
    this.reindeerTracks = [];
    this.groundPatches = [];
    this.snowDrifts = [];

    this.obstacles.push({
      x: this.worldW * 0.5,
      y: this.worldH * 0.68,
      radius: 28,
      kind: 'burrow',
      seed: 1,
    });

    const rockDefs = [
      { rx: 0.14, ry: 0.24, r: 30 },
      { rx: 0.86, ry: 0.22, r: 32 },
      { rx: 0.12, ry: 0.74, r: 31 },
      { rx: 0.88, ry: 0.76, r: 30 },
      { rx: 0.31, ry: 0.52, r: 24 },
      { rx: 0.69, ry: 0.52, r: 25 },
      { rx: 0.28, ry: 0.18, r: 23 },
      { rx: 0.72, ry: 0.84, r: 26 },
      { rx: 0.50, ry: 0.14, r: 24 },
      { rx: 0.50, ry: 0.88, r: 24 },
    ];

    rockDefs.forEach((def, idx) => {
      this.obstacles.push({
        x: this.worldW * def.rx,
        y: this.worldH * def.ry,
        radius: def.r,
        kind: idx % 2 === 0 ? 'tree' : 'rock',
        seed: idx * 3.7 + 1.2,
        canopyRadius: def.r * 2.1,
      });
    });

    const isLushMap =
      this.currentMap.id === 'savanna' ||
      this.currentMap.id === 'jungle' ||
      this.currentMap.id === 'bamboo' ||
      this.currentMap.id === 'swamp';
    const tuftCount = Math.min(
      isLushMap ? 120 : 95,
      Math.max(54, Math.floor((this.worldW * this.worldH) / (isLushMap ? 17500 : 22500)))
    );
    for (let i = 0; i < tuftCount; i++) {
      this.grassTufts.push({
        x: randRange(44, Math.max(64, this.worldW - 44)),
        y: randRange(90, Math.max(110, this.worldH - 44)),
        scale: randRange(0.78, 1.38),
        angle: randRange(-0.2, 0.2),
        phase: Math.random() * Math.PI * 2,
        bendX: 0,
        bendY: 0,
        bendVx: 0,
        bendVy: 0,
      });
    }

    // Layered ground structure (organic patches, pebbles, subtle micro-grain)
    const patchCount = Math.min(84, Math.max(40, Math.floor((this.worldW * this.worldH) / 28000)));
    for (let i = 0; i < patchCount; i++) {
      const rRoll = Math.random();
      this.groundPatches.push({
        x: randRange(24, Math.max(48, this.worldW - 24)),
        y: randRange(78, Math.max(108, this.worldH - 24)),
        rx: rRoll < 0.55 ? randRange(22, 68) : rRoll < 0.85 ? randRange(2.5, 6.2) : randRange(12, 26),
        ry: rRoll < 0.55 ? randRange(12, 34) : rRoll < 0.85 ? randRange(2.0, 4.8) : randRange(5, 11),
        rot: randRange(0, Math.PI),
        kind: rRoll < 0.55 ? 'patch' : rRoll < 0.85 ? 'pebble' : 'crack',
        alpha: rRoll < 0.55 ? randRange(0.06, 0.14) : randRange(0.14, 0.28),
        shade: Math.random() < 0.5 ? 'dark' : 'light',
      });
    }

    // Lingering / fading snow drifts for Christmas, Winter, Tundra & Mountains
    const seasonTheme = getCurrentSeasonTheme();
    const hasSnowDrifts =
      seasonTheme.id === 'kerst' ||
      seasonTheme.id === 'winter' ||
      this.currentMap.id === 'tundra' ||
      this.currentMap.id === 'mountains';
    if (hasSnowDrifts) {
      const driftCount = this.currentMap.id === 'tundra' ? 30 : seasonTheme.id === 'kerst' ? 24 : 18;
      for (let i = 0; i < driftCount; i++) {
        this.snowDrifts.push({
          x: randRange(36, Math.max(72, this.worldW - 36)),
          y: randRange(88, Math.max(120, this.worldH - 36)),
          rx: randRange(28, 76),
          ry: randRange(14, 38),
          rot: randRange(-0.45, 0.45),
          phase: Math.random() * Math.PI * 2,
          speed: randRange(0.09, 0.19),
        });
      }
    }

    this.cage.x = this.worldW * 0.5;
    this.cage.y = this.worldH * 0.36;
  }

  private seedTitleShowcase(): void {
    this.enemies = [];
    this.hazards = [];
    this.projectiles = [];
    this.slashes = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.cutsceneText = null;
    this.currentMap = getMapForLevel(this.previewStartLevel);
    this.cage = this.createCage(this.previewStartLevel);

    for (let i = 0; i < 4; i++) {
      const pos = this.findSafeSpawn(110);
      this.pickups.push({
        id: this.nextId++,
        kind: i === 0 ? 'banana_bunch' : 'banana',
        value: i === 0 ? 12 : 5,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        radius: i === 0 ? 13 : 10,
        bobPhase: Math.random() * Math.PI * 2,
        life: 99,
      });
    }
  }

  public setPreviewStartLevel(startLevel: number): void {
    this.previewStartLevel = Math.max(1, startLevel);
    if (this.state === 'TITLE_MENU') {
      this.currentMap = getMapForLevel(this.previewStartLevel);
      this.sound.setBiome(this.currentMap.id);
      this.cage = this.createCage(this.previewStartLevel);
      this.seedAmbientMotes();
      this.emitHud();
    }
  }

  public applyProgress(
    nextProgress: PlayerProgress,
    options?: { healOne?: boolean; refreshShield?: boolean; heroSwapped?: boolean }
  ): void {
    const prevMaxHp = this.meerkat.maxHp;
    const prevHero = this.getActiveHero().id;
    this.progress = { ...nextProgress };
    const newHero = this.getActiveHero();
    const newMaxHp = this.getMaxHp();
    const newMaxShield = this.getMaxShield();

    this.meerkat.radius = newHero.radius;
    this.meerkat.maxHp = newMaxHp;
    if (newMaxHp > prevMaxHp) {
      this.meerkat.hp = Math.min(newMaxHp, this.meerkat.hp + (newMaxHp - prevMaxHp));
    }
    if (options?.healOne) {
      this.meerkat.hp = Math.min(newMaxHp, this.meerkat.hp + 1);
    }
    this.meerkat.maxShieldCharges = newMaxShield;
    if (options?.refreshShield || newMaxShield > this.meerkat.shieldCharges) {
      this.meerkat.shieldCharges = newMaxShield;
    }
    this.meerkat.burrowMaxCooldown = this.getBurrowCooldown();

    if (options?.heroSwapped || newHero.id !== prevHero) {
      this.meerkat.swapFlash = 0.45;
      this.meerkat.invulnTimer = Math.max(this.meerkat.invulnTimer, 0.35);
      this.particles.push({
        x: this.meerkat.x,
        y: this.meerkat.y,
        vx: 0,
        vy: 0,
        radius: 10,
        grow: 135,
        alpha: 0.9,
        life: 0.35,
        maxLife: 0.35,
        color: newHero.specialColor,
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      if (this.state === 'PLAYING') {
        this.spawnText(this.meerkat.x, this.meerkat.y - 28, `${newHero.name}!`, newHero.specialColor, 1.15);
      }
    }
    this.emitHud();
  }

  public setState(nextState: GameState): void {
    this.state = nextState;
    if (nextState === 'PAUSED') {
      this.keys.clear();
      this.mouseDown = false;
    }
    this.emitHud();
  }

  public setDifficulty(_difficulty: DifficultyId): void {
    this.difficulty = 'normal';
    this.emitHud();
  }

  public setTouchInput(input: TouchInput): void {
    this.touchInput = input;
  }

  public triggerBurrow(): void {
    if (this.state !== 'PLAYING') return;
    this.trySpecialMove();
  }

  public skipCutscene(): void {
    if (this.state === 'INTRO_CAPTURE') {
      this.finishCaptureCutscene();
    } else if (this.state === 'RESCUE_ANIM') {
      this.finishRescueCutscene();
    }
  }

  public startNewRun(startLevel: number = 1): void {
    this.sound.unlock();
    this.sound.playStart();

    this.isClubArena = false;
    this.clubName = null;
    this.coopPlayers = [];
    this.gameMode = 'story';
    this.showdownOpponent = null;
    this.showdownOpponentName = null;
    this.showdownWinner = null;
    this.worldW = Math.max(1560, Math.round(this.width * 1.48));
    this.worldH = Math.max(1120, Math.round(this.height * 1.48));
    this.buildScenery();

    this.score = 0;
    this.isNewRecord = false;
    this.kills = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitStopTimer = 0;
    this.shakeIntensity = 0;
    this.lastSavedAnimal = null;
    this.justUnlockedMap = null;
    this.justUnlockedHero = null;
    this.levelRewardBananas = 0;
    this.levelRewardSkinPoints = 0;

    this.meerkat = this.createMeerkat();
    this.beginLevelWithCaptureCutscene(startLevel);
  }

  public startClubArenaRun(mapId: MapId, clubName: string): void {
    this.sound.unlock();
    this.sound.playStart();

    const map = getMapById(mapId);
    this.isClubArena = true;
    this.clubName = clubName;
    this.coopPlayers = [];
    this.gameMode = 'club_arena';
    this.showdownOpponent = null;
    this.showdownOpponentName = null;
    this.showdownWinner = null;
    this.worldW = Math.max(2240, Math.round(this.width * 2.0));
    this.worldH = Math.max(1520, Math.round(this.height * 2.0));
    this.currentMap = map;
    this.buildScenery();

    this.score = 0;
    this.isNewRecord = false;
    this.kills = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitStopTimer = 0;
    this.shakeIntensity = 0;
    this.lastSavedAnimal = null;
    this.justUnlockedMap = null;
    this.justUnlockedHero = null;
    this.levelRewardBananas = 0;
    this.levelRewardSkinPoints = 0;

    this.meerkat = this.createMeerkat();
    this.beginLevelWithCaptureCutscene(map.startLevel);
  }

  public startSurvivalRun(startLevel: number = 1): void {
    this.sound.unlock();
    this.sound.playStart();
    this.isClubArena = false;
    this.clubName = null;
    this.coopPlayers = [];
    this.gameMode = 'survival';
    this.isBotShowdown = false;
    this.matchModifier = 'normal';
    this.showdownTimeLimitMinutes = 0;
    this.showdownTimeLeftSeconds = null;
    this.duoPartnerName = null;
    this.duoPartnerState = null;
    this.duoDowned = false;
    this.survivalSeconds = 0;
    this.survivalScoreTick = 0;
    this.showdownOpponent = null;
    this.showdownOpponentName = null;
    this.showdownWinner = null;
    this.currentMap = getMapForLevel(startLevel);
    this.level = startLevel;
    this.worldW = Math.max(1620, Math.round(this.width * 1.52));
    this.worldH = Math.max(1180, Math.round(this.height * 1.52));
    this.buildScenery();

    this.score = 0;
    this.isNewRecord = false;
    this.kills = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitStopTimer = 0;
    this.shakeIntensity = 0;
    this.lastSavedAnimal = null;
    this.justUnlockedMap = null;
    this.justUnlockedHero = null;
    this.levelRewardBananas = 0;
    this.levelRewardSkinPoints = 0;

    this.meerkat = this.createMeerkat();
    this.cage = {
      ...this.cage,
      x: this.worldW * 0.5,
      y: -900,
      unlocked: true,
      cageDropped: false,
    };
    this.enemies = [];
    this.hazards = [];
    this.projectiles = [];
    this.slashes = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.keys.clear();
    this.mouseDown = false;
    this.clearPlayerStatuses();
    this.sound.setBiome(this.currentMap.id);
    this.seedAmbientMotes();
    this.state = 'PLAYING';
    this.startRound(1);
    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  public startDuoSurvivorRun(
    mapId: MapId,
    partnerName: string,
    isHost: boolean,
    modifier: MatchModifier = 'normal'
  ): void {
    this.sound.unlock();
    this.sound.playStart();
    this.isClubArena = false;
    this.clubName = null;
    this.coopPlayers = [];
    this.gameMode = 'duo_survivor';
    this.isBotShowdown = false;
    this.matchModifier = modifier;
    this.showdownTimeLimitMinutes = 0;
    this.showdownTimeLeftSeconds = null;
    this.showdownTargetRounds = 0;
    this.showdownOpponent = null;
    this.showdownOpponentName = null;
    this.showdownWinner = null;
    this.duoPartnerName = partnerName;
    this.duoPartnerState = null;
    this.duoDowned = false;
    this.survivalSeconds = 0;
    this.survivalScoreTick = 0;
    this.currentMap = getMapById(mapId);
    this.level = this.currentMap.startLevel;
    this.worldW = Math.max(1620, Math.round(this.width * 1.52));
    this.worldH = Math.max(1180, Math.round(this.height * 1.52));
    this.buildScenery();

    this.score = 0;
    this.isNewRecord = false;
    this.kills = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitStopTimer = 0;
    this.shakeIntensity = 0;
    this.lastSavedAnimal = null;
    this.justUnlockedMap = null;
    this.justUnlockedHero = null;
    this.levelRewardBananas = 0;
    this.levelRewardSkinPoints = 0;

    this.meerkat = this.createMeerkat();
    if (modifier === 'extra_life') {
      this.meerkat.maxHp += 2;
      this.meerkat.hp = this.meerkat.maxHp;
    }
    this.meerkat.x = this.worldW * 0.5 + (isHost ? -64 : 64);
    this.meerkat.y = this.worldH * 0.5;
    this.cage = {
      ...this.cage,
      x: this.worldW * 0.5,
      y: -900,
      unlocked: true,
      cageDropped: false,
    };
    this.enemies = [];
    this.hazards = [];
    this.projectiles = [];
    this.slashes = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.keys.clear();
    this.mouseDown = false;
    this.clearPlayerStatuses();
    this.sound.setBiome(this.currentMap.id);
    this.seedAmbientMotes();
    this.state = 'PLAYING';
    this.startRound(1);
    this.waveBanner = `Duo Survivor · Samen met ${partnerName}`;
    this.waveBannerTimer = 3.0;
    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  public setDuoPartner(partner: ShowdownPlayerState | null): void {
    this.duoPartnerState = partner;
    if (this.gameMode !== 'duo_survivor') return;
    if (!partner) {
      this.coopPlayers = [];
      return;
    }
    this.coopPlayers = [
      {
        uid: partner.uid,
        displayName: partner.displayName,
        heroId: partner.heroId,
        outfitId: partner.outfitId,
        x: partner.x,
        y: partner.y,
        angle: partner.angle,
        score: partner.kos,
        updatedAtMs: partner.updatedAtMs,
      },
    ];
    if (this.duoDowned && partner.hp <= 0 && this.state === 'PLAYING') {
      this.state = 'GAME_OVER';
      this.sound.playGameOver();
      this.callbacks.onGameOver(this.getHudSnapshot());
    }
  }

  public getLocalDuoState(uid: string): ShowdownPlayerState | null {
    if (this.gameMode !== 'duo_survivor' || this.state !== 'PLAYING') return null;
    return {
      uid,
      displayName: this.progress.displayName || 'Speler',
      heroId: this.getActiveHero().id,
      outfitId: this.progress.equippedOutfit,
      x: this.meerkat.x,
      y: this.meerkat.y,
      angle: this.meerkat.angle,
      hp: Math.max(0, Math.round(this.meerkat.hp)),
      maxHp: this.meerkat.maxHp,
      kos: Math.min(20, this.round),
      attacking: this.meerkat.attackAnimTimer > 0.04,
      updatedAtMs: Date.now(),
    };
  }

  public startShowdownRun(
    mapId: MapId,
    opponentName: string,
    isHost: boolean,
    rules?: Partial<ShowdownRules>
  ): void {
    this.sound.unlock();
    this.sound.playStart();

    const map = getMapById(mapId);
    const timeMins = Math.max(0, Math.min(30, Math.floor(rules?.timeLimitMinutes ?? 0)));
    const targetRounds = Math.max(0, Math.min(15, Math.floor(rules?.targetRounds ?? 3)));
    const modifier: MatchModifier = rules?.modifier ?? 'normal';

    this.isClubArena = false;
    this.clubName = null;
    this.coopPlayers = [];
    this.duoPartnerName = null;
    this.duoPartnerState = null;
    this.duoDowned = false;
    this.gameMode = 'showdown';
    this.isBotShowdown = false;
    this.matchModifier = modifier;
    this.showdownTimeLimitMinutes = timeMins;
    this.showdownTimeLeftSeconds = timeMins > 0 ? timeMins * 60 : null;
    this.showdownTargetRounds = targetRounds;
    this.showdownIsHost = isHost;
    this.showdownOpponentName = opponentName;
    this.showdownOpponent = null;
    this.showdownMyKos = 0;
    this.showdownOppKos = 0;
    this.showdownWinner = null;
    this.showdownHitCooldown = 0;
    this.showdownOppWasZero = false;
    this.showdownRespawnTimer = 0;
    this.currentMap = map;
    this.worldW = 1280;
    this.worldH = 820;
    this.level = map.startLevel;
    this.round = 1;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.hazards = [];
    this.slashes = [];
    this.particles = [];
    this.texts = [];
    this.buildScenery();

    const maxHp = modifier === 'extra_life' ? 150 : 100;
    this.meerkat = this.createMeerkat();
    this.meerkat.maxHp = maxHp;
    this.meerkat.hp = maxHp;
    this.meerkat.x = isHost ? 260 : this.worldW - 260;
    this.meerkat.y = this.worldH * 0.5;
    this.meerkat.angle = isHost ? 0 : Math.PI;
    this.meerkat.invulnTimer = 0.8;

    this.cage = {
      ...this.cage,
      x: this.worldW * 0.5,
      y: -900,
      unlocked: true,
      cageDropped: false,
    };

    this.waveBanner = `Showdown 1v1 · ${opponentName}`;
    this.waveBannerTimer = 2.8;
    this.state = 'PLAYING';
    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  public startBotShowdownRun(
    mapId: MapId,
    playerSkillRating: number,
    rules?: Partial<ShowdownRules>
  ): void {
    this.sound.unlock();
    this.sound.playStart();

    const map = getMapById(mapId);
    const botLoadout = pickRandomBotLoadout();
    const clampedSkill = clamp(playerSkillRating, 0.35, 1.45);
    const timeMins = Math.max(0, Math.min(30, Math.floor(rules?.timeLimitMinutes ?? 2)));
    const targetRounds = Math.max(0, Math.min(15, Math.floor(rules?.targetRounds ?? 3)));
    const modifier: MatchModifier = rules?.modifier ?? 'normal';

    this.isClubArena = false;
    this.clubName = null;
    this.coopPlayers = [];
    this.duoPartnerName = null;
    this.duoPartnerState = null;
    this.duoDowned = false;
    this.gameMode = 'showdown';
    this.isBotShowdown = true;
    this.matchModifier = modifier;
    this.showdownTimeLimitMinutes = timeMins;
    this.showdownTimeLeftSeconds = timeMins > 0 ? timeMins * 60 : null;
    this.showdownTargetRounds = targetRounds;
    this.showdownBotSkill = clampedSkill;
    this.showdownBotAttackCd = 0.9;
    this.showdownBotStrafeTimer = 1.2;
    this.showdownBotStrafeDir = Math.random() < 0.5 ? 1 : -1;
    this.showdownBotRespawnTimer = 0;
    this.showdownBotHitFlash = 0;
    this.showdownIsHost = true;
    this.showdownOpponentName = 'BOT';
    this.showdownMyKos = 0;
    this.showdownOppKos = 0;
    this.showdownWinner = null;
    this.showdownHitCooldown = 0;
    this.showdownOppWasZero = false;
    this.showdownRespawnTimer = 0;
    this.currentMap = map;
    this.worldW = 1280;
    this.worldH = 820;
    this.level = map.startLevel;
    this.round = 1;
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.hazards = [];
    this.slashes = [];
    this.particles = [];
    this.texts = [];
    this.sound.setBiome(map.id);
    this.seedAmbientMotes();
    this.buildScenery();

    const maxHp = modifier === 'extra_life' ? 150 : 100;
    this.meerkat = this.createMeerkat();
    this.meerkat.maxHp = maxHp;
    this.meerkat.hp = maxHp;
    this.meerkat.x = 260;
    this.meerkat.y = this.worldH * 0.5;
    this.meerkat.angle = 0;
    this.meerkat.invulnTimer = 0.8;

    const baseBotMaxHp = Math.round(clamp(70 + clampedSkill * 40, 75, 130));
    const botMaxHp = modifier === 'extra_life' ? baseBotMaxHp + 45 : baseBotMaxHp;
    this.showdownOpponent = {
      uid: 'showdown_bot',
      displayName: 'BOT',
      heroId: botLoadout.heroId,
      outfitId: botLoadout.outfitId,
      x: this.worldW - 260,
      y: this.worldH * 0.5,
      angle: Math.PI,
      hp: botMaxHp,
      maxHp: botMaxHp,
      kos: 0,
      attacking: false,
      updatedAtMs: Date.now(),
    };

    this.cage = {
      ...this.cage,
      x: this.worldW * 0.5,
      y: -900,
      unlocked: true,
      cageDropped: false,
    };

    this.waveBanner = 'Showdown 1v1 · Jij vs BOT';
    this.waveBannerTimer = 2.6;
    this.state = 'PLAYING';
    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  public setShowdownOpponent(opp: ShowdownPlayerState | null): void {
    if (opp && opp.hp <= 0 && !this.showdownOppWasZero && this.gameMode === 'showdown' && !this.showdownWinner) {
      this.showdownOppWasZero = true;
      this.showdownMyKos = Math.min(20, this.showdownMyKos + 1);
      this.sound.playWaveClear();
      this.spawnText(opp.x, opp.y - 36, 'KO! +1 punt', '#FDE047', 1.35);
      if (this.showdownTargetRounds > 0 && this.showdownMyKos >= this.showdownTargetRounds) {
        this.showdownWinner = this.progress.displayName || 'Jij';
        this.waveBanner = `Overwinning! Jij wint 1v1!`;
        this.waveBannerTimer = 5;
      }
      this.emitHud();
    } else if (opp && opp.hp > 0) {
      this.showdownOppWasZero = false;
    }
    this.showdownOpponent = opp;
  }

  public getLocalShowdownState(uid: string): ShowdownPlayerState | null {
    if (this.gameMode !== 'showdown') return null;
    return {
      uid,
      displayName: this.progress.displayName || 'Speler',
      heroId: this.getActiveHero().id,
      outfitId: this.progress.equippedOutfit,
      x: this.meerkat.x,
      y: this.meerkat.y,
      angle: this.meerkat.angle,
      hp: Math.max(0, Math.round(this.meerkat.hp)),
      maxHp: this.meerkat.maxHp,
      kos: this.showdownMyKos,
      attacking: this.meerkat.attackAnimTimer > 0.04,
      updatedAtMs: Date.now(),
    };
  }

  public endShowdownMatch(winnerName: string): void {
    this.showdownWinner = winnerName;
    this.emitHud();
  }

  public setCoopPlayers(players: ClubCoopPlayer[]): void {
    this.coopPlayers = players;
  }

  public getLocalPlayerState(): {
    x: number;
    y: number;
    angle: number;
    score: number;
    heroId: HeroId;
    outfitId: PlayerProgress['equippedOutfit'];
    isClubArena: boolean;
  } | null {
    if (!this.isClubArena || this.state !== 'PLAYING') return null;
    return {
      x: this.meerkat.x,
      y: this.meerkat.y,
      angle: this.meerkat.angle,
      score: this.score,
      heroId: this.getActiveHero().id,
      outfitId: this.progress.equippedOutfit,
      isClubArena: true,
    };
  }

  public startNextLevel(): void {
    this.sound.unlock();
    this.sound.playStart();

    this.meerkat.shieldCharges = this.getMaxShield();
    this.meerkat.maxHp = this.getMaxHp();
    this.meerkat.hp = Math.min(this.meerkat.maxHp, this.meerkat.hp);
    this.meerkat.burrowMaxCooldown = this.getBurrowCooldown();
    this.meerkat.x = this.worldW * 0.5;
    this.meerkat.y = this.worldH * 0.66;
    this.meerkat.vx = 0;
    this.meerkat.vy = 0;
    this.meerkat.invulnTimer = 0.8;

    this.beginLevelWithCaptureCutscene(this.level + 1);
  }

  private beginLevelWithCaptureCutscene(levelNum: number): void {
    const prevMapId = this.currentMap.id;
    this.level = levelNum;
    this.currentMap = getMapForLevel(levelNum);
    this.sound.setBiome(this.currentMap.id);
    if (this.currentMap.id !== prevMapId) {
      this.seedAmbientMotes();
    }

    this.round = 1;
    this.roundPauseTimer = 0;
    this.enemies = [];
    this.hazards = [];
    this.projectiles = [];
    this.slashes = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.keys.clear();
    this.mouseDown = false;
    this.clearPlayerStatuses();
    this.justUnlockedMap = null;
    this.justUnlockedHero = null;

    this.cage = this.createCage(levelNum);
    this.cage.cageDropped = false;
    this.cage.dropY = -280;
    this.cage.dropVel = 0;
    this.cage.barsRemaining = 5;
    this.cage.unlocked = false;
    this.cage.animalRunX = 0;
    this.cage.animalRunY = 0;

    this.cageDropTriggered = false;
    this.cutsceneTimer = 0;
    this.cutsceneText = this.cage.animal.isBossLevel
      ? `Eindbaas-level! ${this.cage.animal.name} wordt gevangen!`
      : `Oh nee! ${this.cage.animal.name} wordt gevangen!`;
    this.waveBanner = null;
    this.state = 'INTRO_CAPTURE';

    const actorOffsets = [
      { x: -240, y: 12 },
      { x: 240, y: 12 },
    ];
    actorOffsets.forEach((off, idx) => {
      this.enemies.push({
        id: this.nextId++,
        kind: 'catcher',
        isMegaBoss: false,
        x: clamp(this.cage.x + off.x, 40, this.worldW - 40),
        y: this.cage.y + off.y,
        vx: 0,
        vy: 0,
        angle: idx === 0 ? 0 : Math.PI,
        radius: 15,
        scale: 1,
        hp: 3,
        maxHp: 3,
        speed: 95,
        actionCooldown: 2,
        volleyCooldown: 4,
        windupTimer: 0,
        windupMax: 0.45,
        stunTimer: 0,
        frozenTimer: 0,
        poisonTimer: 0,
        burnTimer: 0,
        dotTickTimer: 0,
        hitFlash: 0,
        walkPhase: idx * 2,
        hasHat: true,
        shirtColor: '#9C8C62',
        skinColor: SKIN_TONES[idx % SKIN_TONES.length],
        hairColor: HAIR_COLORS[idx % HAIR_COLORS.length],
        hatColor: '#E6D6AF',
        strafeDir: idx === 0 ? 1 : -1,
        knockVx: 0,
        knockVy: 0,
        bananaDrop: 6,
      });
    });

    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  private finishCaptureCutscene(): void {
    this.cage.cageDropped = true;
    this.cage.dropY = 0;
    this.cage.showExclamation = 0;
    this.cutsceneText = null;
    this.enemies = [];
    this.state = 'PLAYING';
    this.startRound(1);
    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  private startRound(roundNum: number): void {
    this.round = roundNum;
    this.roundPauseTimer = 0;
    this.bananaSpawnTimer = 2.6;
    this.meerkat.shieldCharges = this.getMaxShield();

    this.enemies = [];
    this.hazards = [];
    this.projectiles = [];
    this.slashes = [];
    this.clearPlayerStatuses();

    const isSurvMode = this.gameMode === 'survival' || this.gameMode === 'duo_survivor';
    const isBossFight =
      !isSurvMode &&
      this.cage.animal.isBossLevel &&
      roundNum === ROUNDS_PER_ANIMAL;
    if (this.gameMode === 'duo_survivor') {
      this.waveBanner = `Duo Survivor · Golf ${roundNum}`;
      if (this.duoDowned) {
        this.duoDowned = false;
        this.meerkat.hp = Math.max(2, Math.ceil(this.meerkat.maxHp * 0.5));
        this.meerkat.invulnTimer = 1.6;
        this.spawnText(this.meerkat.x, this.meerkat.y - 36, 'Weer op de been!', '#86EFAC', 1.25);
      }
    } else if (this.gameMode === 'survival') {
      this.waveBanner = `Overleving · Golf ${roundNum}`;
    } else if (isBossFight) {
      this.waveBanner = `Eindbaas · ${this.currentMap.bossName}`;
    } else if (roundNum === 1 && (this.level - 1) % 10 === 0 && this.level > 1) {
      this.waveBanner = `Nieuwe map: ${this.currentMap.name}!`;
    } else {
      this.waveBanner = `${this.currentMap.name} · Ronde ${roundNum}/${ROUNDS_PER_ANIMAL}`;
    }
    this.waveBannerTimer = 2.6;

    if (this.progress.chiliStartOwned && roundNum === 1) {
      this.meerkat.frenzyTimer = 3.5;
      this.meerkat.prevFrenzyActive = true;
    }

    // Spawn ambient terrain hazards in Swamp, Volcano, and Crystal biomes
    if (this.currentMap.id === 'swamp') {
      const puddleCount = 3 + Math.min(3, Math.floor(roundNum / 2));
      for (let h = 0; h < puddleCount; h++) {
        const spot = this.findSafeSpawn(135);
        this.spawnHazard(h % 3 === 0 ? 'poison_cloud' : 'mud', spot.x, spot.y, randRange(50, 68), 38);
      }
    } else if (this.currentMap.id === 'volcano') {
      const lavaCount = 3 + Math.min(3, Math.floor(roundNum / 2));
      for (let h = 0; h < lavaCount; h++) {
        const spot = this.findSafeSpawn(140);
        this.spawnHazard('lava', spot.x, spot.y, randRange(42, 58), 38);
      }
    } else if (this.currentMap.id === 'crystal') {
      const crystalPoolCount = 3;
      for (let h = 0; h < crystalPoolCount; h++) {
        const spot = this.findSafeSpawn(150);
        this.spawnHazard(h % 2 === 0 ? 'mud' : 'poison_cloud', spot.x, spot.y, randRange(44, 62), 38);
      }
    }

    const baseCount = 3 + Math.floor(this.level * 0.28) + (roundNum - 1);
    const tourists = isBossFight ? 3 : roundNum === 1 ? Math.max(2, Math.min(6, baseCount - 1)) : Math.max(2, Math.min(6, baseCount - 2));
    const catchers = isBossFight ? 3 : Math.min(6, Math.floor((this.level * 0.26 + roundNum) * 0.72));
    const hunters = this.level >= 2 || roundNum >= 2 ? Math.min(5, Math.floor((this.level * 0.18 + roundNum - 1) * 0.72)) : 0;
    const brutes = (this.level >= 2 && roundNum >= 2) || roundNum === 3 ? Math.min(4, Math.floor((this.level * 0.16 + roundNum - 1) * 0.58)) : 0;

    for (let i = 0; i < tourists; i++) this.spawnHuman('tourist');
    for (let i = 0; i < catchers; i++) this.spawnHuman('catcher');
    for (let i = 0; i < hunters; i++) this.spawnHuman('hunter');
    for (let i = 0; i < brutes; i++) this.spawnHuman('brute');

    if (isBossFight) {
      this.spawnHuman('boss', true);
    } else if (roundNum === ROUNDS_PER_ANIMAL && this.level >= 3 && !this.cage.animal.isBossLevel && this.level % 2 === 1) {
      this.spawnHuman('boss', false);
    }

    this.enemiesTotalInRound = this.enemies.length;

    for (let b = 0; b < 3; b++) {
      this.spawnPickup(b === 0 ? 'banana_bunch' : 'banana', b === 0 ? 12 : 5);
    }
    this.emitHud();
  }

  private beginRescueCutscene(): void {
    this.cage.unlocked = true;
    this.cage.animalRunX = 0;
    this.cage.animalRunY = 0;
    this.cage.celebratePhase = 0;
    this.cutsceneTimer = 0;
    this.lastSavedAnimal = this.cage.animal;

    const reward = Math.round(
      this.cage.animal.rewardBananas * DIFFICULTIES[this.difficulty].scoreMultiplier
    );
    const spReward = getSkinPointsReward(this.level, this.cage.animal.isBossLevel);
    this.levelRewardBananas = reward;
    this.levelRewardSkinPoints = spReward;
    this.progress.bananas += reward;
    this.progress.skinPoints = (this.progress.skinPoints ?? 0) + spReward;

    // Only Story mode advances saved story checkpoint, highestLevel, and map/hero unlocks.
    if (this.gameMode === 'story' && !this.isClubArena) {
      this.progress.lastCheckpointLevel = Math.max(1, this.progress.lastCheckpointLevel ?? 1, this.level);

      const nextLevel = this.level + 1;
      const prevHighest = this.progress.highestLevel;
      if (nextLevel > this.progress.highestLevel) {
        this.progress.highestLevel = nextLevel;
      }

      const thisMap = getMapForLevel(this.level);
      const nextMap = getMapForLevel(nextLevel);
      if (nextMap.id !== thisMap.id && prevHighest < nextMap.startLevel) {
        this.justUnlockedMap = nextMap;
        this.justUnlockedHero = getHeroForMap(nextMap.id);
        this.cutsceneText = `${this.cage.animal.name} gered! Nieuwe map: ${nextMap.name}!`;
      } else {
        this.justUnlockedMap = null;
        this.justUnlockedHero = null;
        this.cutsceneText = this.cage.animal.isBossLevel
          ? `Eindbaas verslagen! ${this.cage.animal.name} is vrij!`
          : `${this.cage.animal.name} is bevrijd!`;
      }
    } else {
      this.justUnlockedMap = null;
      this.justUnlockedHero = null;
      this.cutsceneText = this.cage.animal.isBossLevel
        ? `Arena-baas verslagen! ${this.cage.animal.name} is vrij!`
        : `${this.cage.animal.name} is bevrijd!`;
    }

    this.addScore(reward * 3);

    for (const p of this.pickups) {
      if (p.kind === 'banana' || p.kind === 'banana_bunch') {
        this.progress.bananas += p.value;
      }
    }
    this.pickups = [];

    this.sound.playCageBreak();
    this.shakeIntensity = 9;

    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8 + randRange(-0.18, 0.18);
      const sp = randRange(130, 250);
      this.particles.push({
        x: this.cage.x + (i - 2.5) * 10,
        y: this.cage.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        radius: 18,
        grow: 0,
        alpha: 1,
        life: 1.25,
        maxLife: 1.25,
        color: '#5C3A1E',
        kind: 'wood_bar',
        rotation: 0,
        rotSpeed: randRange(-11, 11),
      });
    }

    this.particles.push({
      x: this.cage.x,
      y: this.cage.y + this.cage.radius * 0.4,
      vx: randRange(-60, 60),
      vy: -220,
      radius: 10,
      grow: 0,
      alpha: 1,
      life: 1.15,
      maxLife: 1.15,
      color: '#E8A327',
      kind: 'lock',
      rotation: 0,
      rotSpeed: 12,
    });

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const sp = randRange(75, 210);
      this.particles.push({
        x: this.cage.x,
        y: this.cage.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        radius: randRange(6, 10),
        grow: 0,
        alpha: 1,
        life: randRange(0.9, 1.5),
        maxLife: 1.5,
        color: i % 2 === 0 ? '#E85A42' : '#FFE066',
        kind: i % 2 === 0 ? 'heart' : 'star',
        rotation: Math.random() * Math.PI,
        rotSpeed: randRange(-7, 7),
      });
    }

    this.spawnText(
      this.cage.x,
      this.cage.y - this.cage.radius - 34,
      `+${reward} bananen!`,
      '#FFE066',
      1.25
    );

    this.state = 'RESCUE_ANIM';
    this.callbacks.onStateChange(this.state, this.getHudSnapshot());
  }

  private finishRescueCutscene(): void {
    this.cutsceneText = null;
    this.state = 'LEVEL_CLEAR';
    this.callbacks.onLevelClear(this.getHudSnapshot());
  }

  public returnToTitle(): void {
    this.state = 'TITLE_MENU';
    this.isClubArena = false;
    this.clubName = null;
    this.coopPlayers = [];
    this.gameMode = 'story';
    this.isBotShowdown = false;
    this.showdownOpponent = null;
    this.showdownOpponentName = null;
    this.showdownWinner = null;
    this.keys.clear();
    this.mouseDown = false;
    this.footprints = [];
    this.reindeerTracks = [];
    this.swingHitIds.clear();
    this.waveBanner = null;
    this.cutsceneText = null;
    const storyLevel = Math.min(130, Math.max(1, this.progress.highestLevel, this.progress.lastCheckpointLevel ?? 1));
    this.level = storyLevel;
    this.currentMap = getMapForLevel(storyLevel);
    this.sound.setBiome(this.currentMap.id);
    this.meerkat = this.createMeerkat();
    this.seedTitleShowcase();
    this.emitHud();
  }

  private spawnHuman(kind: HumanKind, isMegaBoss: boolean = false): void {
    const pos = this.findEdgeSpawn();
    const cfg = DIFFICULTIES[this.difficulty];
    const mapBoost = (this.currentMap.index - 1) * 0.34;
    const sizeGrowth = 1 + Math.min(0.45, ((this.level - 1) % 10) * 0.045 + (this.round - 1) * 0.04);
    const hpGrowth = (1 + (this.level - 1) * 0.25 + mapBoost + (this.round - 1) * 0.28) * cfg.enemyHpScale;
    const speedGrowth = (1 + Math.min(0.46, (this.level - 1) * 0.025 + (this.round - 1) * 0.032)) * cfg.enemySpeedScale;

    const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
    const hairColor = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];

    let baseRadius = 14;
    let baseHp = 2;
    let baseSpeed = 82;
    let shirtColor = TOURIST_SHIRTS[Math.floor(Math.random() * TOURIST_SHIRTS.length)];
    let hatColor = '#F4E5C2';
    let hasHat = true;
    let bananaDrop = 5;
    let bossName: string | undefined;

    if (kind === 'tourist') {
      baseRadius = 14;
      baseHp = 2;
      baseSpeed = randRange(74, 92);
      hasHat = Math.random() < 0.82;
      bananaDrop = 5 + this.level;
    } else if (kind === 'catcher') {
      baseRadius = 15.5;
      baseHp = 3;
      baseSpeed = randRange(92, 108);
      shirtColor = '#9C8C62';
      hatColor = '#E6D6AF';
      bananaDrop = 8 + this.level;
    } else if (kind === 'hunter') {
      baseRadius = 15;
      baseHp = 2.6;
      baseSpeed = randRange(80, 94);
      shirtColor = '#4D5D3B';
      hatColor = '#5E4B32';
      bananaDrop = 10 + this.level;
    } else if (kind === 'brute') {
      baseRadius = 19;
      baseHp = 5.5;
      baseSpeed = 72;
      shirtColor = '#3A4A57';
      hatColor = '#73828C';
      bananaDrop = 16 + this.level;
    } else if (isMegaBoss) {
      baseRadius = 28;
      baseHp = 18;
      baseSpeed = 74;
      shirtColor = '#4A1812';
      hatColor = '#FFD54F';
      bossName = this.currentMap.bossName;
      bananaDrop = 60 + this.level * 5;
    } else {
      baseRadius = 22;
      baseHp = 9;
      baseSpeed = 70;
      shirtColor = '#6B3022';
      hatColor = '#C9422B';
      bossName = this.currentMap.miniBossName;
      bananaDrop = 30 + this.level * 3;
    }

    const hp = Math.max(2, Math.round(baseHp * hpGrowth));

    this.enemies.push({
      id: this.nextId++,
      kind,
      isMegaBoss,
      bossName,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      angle: Math.atan2(this.meerkat.y - pos.y, this.meerkat.x - pos.x),
      radius: Math.round(baseRadius * (isMegaBoss ? 1.05 : sizeGrowth)),
      scale: isMegaBoss ? 1.3 : sizeGrowth,
      hp,
      maxHp: hp,
      speed: baseSpeed * speedGrowth,
      actionCooldown: randRange(1.0, 2.2),
      volleyCooldown: randRange(2.4, 3.6),
      windupTimer: 0,
      windupMax: isMegaBoss ? 0.72 : kind === 'boss' ? 0.85 : kind === 'brute' ? 0.65 : kind === 'hunter' ? 0.72 : 0.45,
      stunTimer: 0,
      frozenTimer: 0,
      poisonTimer: 0,
      burnTimer: 0,
      dotTickTimer: 0,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      hasHat,
      shirtColor,
      skinColor,
      hairColor,
      hatColor,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      knockVx: 0,
      knockVy: 0,
      bananaDrop: Math.round(bananaDrop * cfg.scoreMultiplier),
    });
  }

  private spawnPickup(kind: PickupKind, value: number = 5, pos?: { x: number; y: number }): void {
    const spot = pos ?? this.findSafeSpawn(110);
    this.pickups.push({
      id: this.nextId++,
      kind,
      value,
      x: clamp(spot.x, 48, this.worldW - 48),
      y: clamp(spot.y, 84, this.worldH - 48),
      vx: pos ? randRange(-55, 55) : randRange(-14, 14),
      vy: pos ? randRange(-55, 55) : randRange(-14, 14),
      radius: kind === 'banana_bunch' ? 13 : 11,
      bobPhase: Math.random() * Math.PI * 2,
      life: 26,
    });
  }

  private findEdgeSpawn(): { x: number; y: number } {
    const pad = 48;
    for (let attempt = 0; attempt < 28; attempt++) {
      const side = Math.floor(Math.random() * 4);
      let x = pad;
      let y = 94;
      if (side === 0) {
        x = randRange(pad, this.worldW - pad);
        y = pad + 26;
      } else if (side === 1) {
        x = this.worldW - pad;
        y = randRange(pad + 26, this.worldH - pad);
      } else if (side === 2) {
        x = randRange(pad, this.worldW - pad);
        y = this.worldH - pad;
      } else {
        x = pad;
        y = randRange(pad + 26, this.worldH - pad);
      }
      if (dist(x, y, this.meerkat.x, this.meerkat.y) < 260) continue;
      if (dist(x, y, this.cage.x, this.cage.y) < this.cage.radius + 70) continue;
      if (this.obstacles.some((o) => o.kind !== 'burrow' && dist(x, y, o.x, o.y) < o.radius + 36)) continue;
      return { x, y };
    }
    return { x: pad + 30, y: this.worldH - pad - 30 };
  }

  private findSafeSpawn(minPlayerDist: number): { x: number; y: number } {
    for (let attempt = 0; attempt < 28; attempt++) {
      const x = randRange(70, Math.max(90, this.worldW - 70));
      const y = randRange(96, Math.max(120, this.worldH - 70));
      if (dist(x, y, this.meerkat.x, this.meerkat.y) < minPlayerDist) continue;
      if (dist(x, y, this.cage.x, this.cage.y) < this.cage.radius + 45) continue;
      if (this.obstacles.some((o) => o.kind !== 'burrow' && dist(x, y, o.x, o.y) < o.radius + 36)) continue;
      return { x, y };
    }
    return { x: this.worldW * 0.25, y: this.worldH * 0.55 };
  }

  private handleResize = (): void => {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const nextW = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const nextH = Math.max(320, Math.floor(rect?.height ?? window.innerHeight));
    const prevWorldW = this.worldW;
    const prevWorldH = this.worldH;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = nextW;
    this.height = nextH;
    this.worldW = this.isClubArena
      ? Math.max(2240, Math.round(nextW * 2.0))
      : Math.max(1560, Math.round(nextW * 1.48));
    this.worldH = this.isClubArena
      ? Math.max(1520, Math.round(nextH * 2.0))
      : Math.max(1120, Math.round(nextH * 1.48));
    this.canvas.width = Math.floor(nextW * this.dpr);
    this.canvas.height = Math.floor(nextH * this.dpr);
    this.canvas.style.width = `${nextW}px`;
    this.canvas.style.height = `${nextH}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (prevWorldW > 0 && prevWorldH > 0) {
      this.meerkat.x = clamp((this.meerkat.x / prevWorldW) * this.worldW, 38, this.worldW - 38);
      this.meerkat.y = clamp((this.meerkat.y / prevWorldH) * this.worldH, 76, this.worldH - 38);
    }
    this.buildScenery();
    this.updateCamera(1);
  };

  private updateCamera(smooth: number, focusX?: number, focusY?: number): void {
    const targetX =
      focusX !== undefined
        ? focusX
        : this.state === 'INTRO_CAPTURE' || this.state === 'RESCUE_ANIM' || this.state === 'LEVEL_CLEAR' || this.state === 'TITLE_MENU'
        ? this.cage.x
        : this.meerkat.x;
    const targetY =
      focusY !== undefined
        ? focusY
        : this.state === 'INTRO_CAPTURE' || this.state === 'RESCUE_ANIM' || this.state === 'LEVEL_CLEAR'
        ? this.cage.y + 40
        : this.state === 'TITLE_MENU'
        ? this.worldH * 0.5
        : this.meerkat.y;

    const maxCamX = Math.max(0, this.worldW - this.width);
    const maxCamY = Math.max(0, this.worldH - this.height);
    const desiredX = clamp(targetX - this.width * 0.5, 0, maxCamX);
    const desiredY = clamp(targetY - this.height * 0.5, 0, maxCamY);
    this.camX += (desiredX - this.camX) * smooth;
    this.camY += (desiredY - this.camY) * smooth;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    const code = e.code;
    if (
      this.state !== 'TITLE_MENU' &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
    ) {
      e.preventDefault();
    }
    if ((this.state === 'INTRO_CAPTURE' || this.state === 'RESCUE_ANIM') && (code === 'Space' || code === 'Enter')) {
      this.skipCutscene();
      return;
    }
    this.keys.add(code);
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.trySpecialMove();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    this.mouseActive = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    this.sound.unlock();
    if (this.state === 'INTRO_CAPTURE' || this.state === 'RESCUE_ANIM') {
      this.skipCutscene();
      return;
    }
    if (this.state !== 'PLAYING') return;
    if (e.button === 0) {
      this.mouseDown = true;
      this.mouseActive = true;
    } else if (e.button === 2) {
      this.trySpecialMove();
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private loop = (now: number): void => {
    if (this.destroyed) return;
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = clamp(rawDt, 0, 0.05);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.elapsed += dt;
    this.cage.wobble = Math.max(0, this.cage.wobble - dt * 5);
    this.updateAmbientMotes(dt);

    if (this.state === 'PAUSED') return;

    if (this.state === 'TITLE_MENU') {
      this.updateTitleShowcase(dt);
      this.updateParticles(dt);
      this.updateCamera(Math.min(1, dt * 4));
      return;
    }

    if (this.state === 'INTRO_CAPTURE') {
      this.updateCaptureCutscene(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateCamera(Math.min(1, dt * 5), this.cage.x, this.cage.y);
      return;
    }

    if (this.state === 'RESCUE_ANIM') {
      this.updateRescueCutscene(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateCamera(Math.min(1, dt * 5), this.cage.x + this.cage.animalRunX * 0.4, this.cage.y);
      return;
    }

    if (this.state === 'LEVEL_CLEAR') {
      this.cage.celebratePhase += dt;
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateCamera(Math.min(1, dt * 4), this.cage.x, this.cage.y);
      return;
    }

    if (this.state === 'GAME_OVER') {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18);
      return;
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 24);
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer -= dt;
      if (this.waveBannerTimer <= 0) this.waveBanner = null;
    }

    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboTimer = 0;
      }
    }

    this.updateHazards(dt);
    this.updateMeerkat(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateSlashes(dt);
    this.updateParticles(dt);
    this.updateGrassAndFootprints(dt);
    this.updateFloatingTexts(dt);
    this.updateCamera(Math.min(1, dt * 6));

    this.bananaSpawnTimer -= dt;
    if (this.bananaSpawnTimer <= 0) {
      this.bananaSpawnTimer = randRange(4.8, 7.6);
      const bananaCount = this.pickups.filter((p) => p.kind === 'banana' || p.kind === 'banana_bunch').length;
      if (bananaCount < 6) {
        const isBunch = Math.random() < 0.28;
        this.spawnPickup(isBunch ? 'banana_bunch' : 'banana', isBunch ? 12 : 5);
      } else if (Math.random() < 0.35) {
        const needsHeart = this.meerkat.hp < this.meerkat.maxHp;
        this.spawnPickup(needsHeart ? 'heart' : 'chili', 10);
      }
    }

    if (this.gameMode === 'survival' || this.gameMode === 'duo_survivor') {
      this.survivalSeconds += dt;
      this.survivalScoreTick += dt;
      if (this.survivalScoreTick >= 1) {
        this.survivalScoreTick -= 1;
        this.addScore(10 + Math.floor(this.round * 2));
      }
    }

    if (this.gameMode === 'showdown') {
      // 1v1 Showdown duel update (either real friend OR explicitly labeled adaptive BOT)
      this.showdownHitCooldown = Math.max(0, this.showdownHitCooldown - dt);
      this.showdownBotHitFlash = Math.max(0, this.showdownBotHitFlash - dt);

      if (this.showdownTimeLeftSeconds !== null && !this.showdownWinner) {
        this.showdownTimeLeftSeconds = Math.max(0, this.showdownTimeLeftSeconds - dt);
        if (this.showdownTimeLeftSeconds <= 0) {
          if (this.showdownMyKos > this.showdownOppKos) {
            this.showdownWinner = this.progress.displayName || 'Jij';
          } else if (this.showdownOppKos > this.showdownMyKos) {
            this.showdownWinner = this.isBotShowdown
              ? 'BOT'
              : this.showdownOpponentName || 'Tegenstander';
          } else if (this.showdownOpponent && this.meerkat.hp > this.showdownOpponent.hp) {
            this.showdownWinner = this.progress.displayName || 'Jij';
          } else if (this.showdownOpponent && this.showdownOpponent.hp > this.meerkat.hp) {
            this.showdownWinner = this.isBotShowdown
              ? 'BOT'
              : this.showdownOpponentName || 'Tegenstander';
          } else {
            this.showdownWinner = 'Gelijkspel';
          }
          this.waveBanner =
            this.showdownWinner === 'Gelijkspel'
              ? 'Tijd om! Gelijkspel!'
              : `Tijd om! ${this.showdownWinner} wint!`;
          this.waveBannerTimer = 5;
          this.emitHud();
        }
      }

      if (this.showdownRespawnTimer > 0) {
        this.showdownRespawnTimer -= dt;
        if (this.showdownRespawnTimer <= 0 && !this.showdownWinner) {
          this.meerkat.hp = this.meerkat.maxHp;
          this.meerkat.x = this.showdownIsHost ? 240 : this.worldW - 240;
          this.meerkat.y = this.worldH * 0.5;
          this.meerkat.invulnTimer = 1.0;
          this.emitHud();
        }
      }

      if (this.isBotShowdown && this.showdownOpponent && !this.showdownWinner) {
        const bot = this.showdownOpponent;
        if (this.showdownBotRespawnTimer > 0) {
          this.showdownBotRespawnTimer -= dt;
          bot.attacking = false;
          if (this.showdownBotRespawnTimer <= 0) {
            bot.hp = bot.maxHp;
            bot.x = this.worldW - 240;
            bot.y = randRange(180, this.worldH - 180);
            this.emitHud();
          }
        } else {
          // Adaptive rubber-band: softens slightly if player falls behind, ramps slightly if player dominates
          const koDiff = this.showdownMyKos - this.showdownOppKos;
          const adaptiveSkill = clamp(this.showdownBotSkill + koDiff * 0.12, 0.3, 1.55);
          const dx = this.meerkat.x - bot.x;
          const dy = this.meerkat.y - bot.y;
          const d = Math.hypot(dx, dy) || 1;
          bot.angle = Math.atan2(dy, dx);

          this.showdownBotStrafeTimer -= dt;
          if (this.showdownBotStrafeTimer <= 0) {
            this.showdownBotStrafeTimer = randRange(0.7, 1.6);
            this.showdownBotStrafeDir *= -1;
          }

          const moveSpeed = 120 + adaptiveSkill * 115;
          const desiredRange = 64;
          let mx = 0;
          let my = 0;
          if (d > desiredRange + 16) {
            mx += dx / d;
            my += dy / d;
          } else if (d < desiredRange - 18) {
            mx -= (dx / d) * 0.7;
            my -= (dy / d) * 0.7;
          }
          // Subtle strafing for smarter bots
          const strafeStrength = adaptiveSkill * 0.48;
          mx += (-dy / d) * this.showdownBotStrafeDir * strafeStrength;
          my += (dx / d) * this.showdownBotStrafeDir * strafeStrength;
          const mLen = Math.hypot(mx, my) || 1;
          bot.x = clamp(bot.x + (mx / mLen) * moveSpeed * dt, 48, this.worldW - 48);
          bot.y = clamp(bot.y + (my / mLen) * moveSpeed * dt, 98, this.worldH - 48);

          this.showdownBotAttackCd -= dt;
          bot.attacking = this.showdownBotAttackCd > 0.12 && this.showdownBotAttackCd < 0.28;
          if (d < 92 && this.showdownBotAttackCd <= 0) {
            bot.attacking = true;
            this.showdownBotAttackCd = clamp(1.35 - adaptiveSkill * 0.52, 0.48, 1.35) + randRange(0, 0.28);
            const botDmg = Math.round(clamp(9 + adaptiveSkill * 9, 10, 24));
            if (this.meerkat.invulnTimer <= 0 && this.showdownRespawnTimer <= 0) {
              this.meerkat.hp = Math.max(0, this.meerkat.hp - botDmg);
              this.meerkat.invulnTimer = 0.32;
              this.shakeIntensity = Math.max(this.shakeIntensity, 7);
              this.sound.playPlayerHurt();
              this.spawnText(this.meerkat.x, this.meerkat.y - 32, `-${botDmg}`, '#F87171', 1.1);
              if (this.meerkat.hp <= 0) {
                this.showdownOppKos = Math.min(20, this.showdownOppKos + 1);
                bot.kos = this.showdownOppKos;
                this.spawnText(this.meerkat.x, this.meerkat.y - 44, 'Neer!', '#FCA5A5', 1.3);
                if (this.showdownTargetRounds > 0 && this.showdownOppKos >= this.showdownTargetRounds) {
                  this.showdownWinner = 'BOT';
                  this.waveBanner = 'BOT wint het duel!';
                  this.waveBannerTimer = 5;
                } else {
                  this.showdownRespawnTimer = 1.1;
                }
              }
              this.emitHud();
            }
          }
        }
      } else if (this.showdownRespawnTimer <= 0 && this.showdownOpponent && !this.showdownWinner) {
        const opp = this.showdownOpponent;
        if (opp.attacking && opp.hp > 0 && this.showdownHitCooldown <= 0 && this.meerkat.invulnTimer <= 0) {
          const hitDist = dist(this.meerkat.x, this.meerkat.y, opp.x, opp.y);
          if (hitDist < 104) {
            this.showdownHitCooldown = 0.42;
            const dmg = this.matchModifier === 'power' ? 32 : 20;
            this.meerkat.hp = Math.max(0, this.meerkat.hp - dmg);
            const pushAng = Math.atan2(this.meerkat.y - opp.y, this.meerkat.x - opp.x);
            this.meerkat.vx += Math.cos(pushAng) * 165;
            this.meerkat.vy += Math.sin(pushAng) * 165;
            this.shakeIntensity = Math.max(this.shakeIntensity, 8);
            this.sound.playPlayerHurt();
            for (let s = 0; s < 3; s++) {
              const a = pushAng + randRange(-0.85, 0.85);
              this.particles.push({
                x: this.meerkat.x,
                y: this.meerkat.y,
                vx: Math.cos(a) * randRange(50, 120),
                vy: Math.sin(a) * randRange(50, 120),
                radius: randRange(4, 6),
                grow: 0,
                alpha: 0.95,
                life: 0.3,
                maxLife: 0.3,
                color: '#FFE066',
                kind: 'star',
                rotation: Math.random() * Math.PI,
                rotSpeed: randRange(-8, 8),
              });
            }
            this.spawnText(this.meerkat.x, this.meerkat.y - 32, `-${dmg}`, '#F87171', 1.1);
            if (this.meerkat.hp <= 0) {
              this.showdownOppKos = Math.min(20, this.showdownOppKos + 1);
              this.spawnText(this.meerkat.x, this.meerkat.y - 44, 'Neer!', '#FCA5A5', 1.3);
              if (this.showdownTargetRounds > 0 && this.showdownOppKos >= this.showdownTargetRounds) {
                this.showdownWinner = opp.displayName;
                this.waveBanner = `${opp.displayName} wint het duel!`;
                this.waveBannerTimer = 5;
              } else {
                this.showdownRespawnTimer = 1.2;
              }
            }
            this.emitHud();
          }
        }
      }
    } else if (this.enemies.length === 0) {
      if (
        this.gameMode === 'survival' ||
        this.gameMode === 'duo_survivor' ||
        this.round < ROUNDS_PER_ANIMAL
      ) {
        if (this.roundPauseTimer <= 0) {
          this.roundPauseTimer = 1.65;
          if (this.gameMode !== 'survival' && this.gameMode !== 'duo_survivor') {
            this.cage.wobble = 1.0;
            this.cage.barsRemaining = Math.max(2, 5 - this.round);
          }
          this.sound.playWaveClear();
          const bonusBananas = 12 + this.level * 2;
          this.progress.bananas += bonusBananas;
          if (this.progress.regenLevel > 0 && this.meerkat.hp < this.meerkat.maxHp && this.round % 2 === 0) {
            const healAmt = 1;
            this.meerkat.hp = Math.min(this.meerkat.maxHp, this.meerkat.hp + healAmt);
            this.spawnText(this.meerkat.x, this.meerkat.y - 38, `+${healAmt} leven`, '#84E3B0', 1.0);
          }
          this.spawnPickup('banana_bunch', 10);
          this.spawnText(
            this.meerkat.x,
            this.meerkat.y - 46,
            `Golf ${this.round} klaar! +${bonusBananas} bananen`,
            '#FFE066',
            1.15
          );
          this.emitHud();
        } else {
          this.roundPauseTimer -= dt;
          if (this.roundPauseTimer <= 0) {
            if (this.gameMode === 'survival' || this.gameMode === 'duo_survivor') {
              this.level = Math.min(130, this.level + (this.round % 2 === 0 ? 1 : 0));
            }
            this.startRound(this.round + 1);
          }
        }
      } else {
        this.beginRescueCutscene();
        return;
      }
    }

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.06;
      this.emitHud();
    }
  }

  private updateAmbientMotes(dt: number): void {
    const mapId = this.currentMap.id;
    for (const m of this.motes) {
      if (mapId === 'tundra') {
        m.x += (Math.sin(this.elapsed + m.phase) * 18 - 10) * dt;
        m.y += (m.vy * 1.45) * dt;
      } else if (mapId === 'desert') {
        m.x += (m.vx * 2.2 + 38) * dt;
        m.y += Math.sin(this.elapsed * 2 + m.phase) * 12 * dt;
      } else if (mapId === 'jungle' || mapId === 'swamp') {
        m.x += Math.sin(this.elapsed * 0.9 + m.phase) * 18 * dt;
        m.y += Math.cos(this.elapsed * 0.7 + m.phase) * 13 * dt;
      } else if (mapId === 'volcano') {
        m.x += (Math.sin(this.elapsed * 1.4 + m.phase) * 16 + 8) * dt;
        m.y -= (m.vy * 1.25) * dt;
      } else if (mapId === 'crystal') {
        m.x += Math.sin(this.elapsed * 1.1 + m.phase) * 15 * dt;
        m.y += Math.cos(this.elapsed * 0.8 + m.phase) * 12 * dt;
      } else {
        m.x += (m.vx + 12) * dt;
        m.y += m.vy * 0.4 * dt;
      }
      if (m.x > this.worldW + 12) m.x = -12;
      if (m.x < -12) m.x = this.worldW + 12;
      if (m.y > this.worldH + 12) m.y = -12;
      if (m.y < -12) m.y = this.worldH + 12;
    }
  }

  private updateCaptureCutscene(dt: number): void {
    this.cutsceneTimer += dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 22);

    this.enemies.forEach((e, idx) => {
      const targetX = this.cage.x + (idx === 0 ? -this.cage.radius - 46 : this.cage.radius + 46);
      const dx = targetX - e.x;
      if (Math.abs(dx) > 4) {
        e.x += Math.sign(dx) * Math.min(Math.abs(dx), 175 * dt);
        e.walkPhase += dt * 15;
      }
    });

    if (this.cutsceneTimer >= 0.55 && !this.cage.cageDropped) {
      this.cage.dropVel += 1850 * dt;
      this.cage.dropY += this.cage.dropVel * dt;
      if (this.cage.dropY >= 0) {
        this.cage.dropY = 0;
        if (!this.cageDropTriggered) {
          this.cageDropTriggered = true;
          this.cage.cageDropped = true;
          this.cage.wobble = 1.1;
          this.cage.showExclamation = 1.3;
          this.shakeIntensity = 11;
          this.sound.playCageDrop();
          this.cutsceneText = `Red ${this.cage.animal.name} in 3 rondes!`;

          for (let i = 0; i < 14; i++) {
            const a = Math.PI + randRange(-0.2, 0.2) + (i % 2 === 0 ? 0 : Math.PI);
            const sp = randRange(50, 150);
            this.particles.push({
              x: this.cage.x + randRange(-this.cage.radius * 0.6, this.cage.radius * 0.6),
              y: this.cage.y + 12,
              vx: Math.cos(a) * sp,
              vy: randRange(-30, 15),
              radius: randRange(6, 12),
              grow: 16,
              alpha: 0.78,
              life: 0.5,
              maxLife: 0.5,
              color: this.currentMap.bgInner,
              kind: 'circle',
              rotation: 0,
              rotSpeed: 0,
            });
          }
          this.emitHud();
        }
      }
    }

    if (this.cage.showExclamation > 0) this.cage.showExclamation -= dt;
    if (this.cutsceneTimer >= 2.35) this.finishCaptureCutscene();
  }

  private updateRescueCutscene(dt: number): void {
    this.cutsceneTimer += dt;
    this.cage.celebratePhase += dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18);

    if (this.cutsceneTimer > 0.75) {
      this.cage.animalRunX += 140 * dt;
      this.cage.animalRunY -= 16 * dt;
      if (Math.random() < 0.35) {
        this.particles.push({
          x: this.cage.x + this.cage.animalRunX + randRange(-10, 10),
          y: this.cage.y + this.cage.animalRunY - 12,
          vx: randRange(-25, 25),
          vy: -randRange(30, 60),
          radius: 7,
          grow: 0,
          alpha: 0.95,
          life: 0.75,
          maxLife: 0.75,
          color: Math.random() < 0.6 ? '#E85A42' : '#FFE066',
          kind: Math.random() < 0.6 ? 'heart' : 'star',
          rotation: 0,
          rotSpeed: 3,
        });
      }
    }

    if (this.cutsceneTimer >= 2.45) this.finishRescueCutscene();
  }

  private updateTitleShowcase(dt: number): void {
    const m = this.meerkat;
    const cx = this.worldW * 0.5;
    const cy = this.worldH * 0.58;
    const t = this.elapsed * 0.68;
    const tx = cx + Math.sin(t) * Math.min(180, this.worldW * 0.14);
    const ty = cy + Math.cos(t * 2) * 38;
    const dx = tx - m.x;
    const dy = ty - m.y;
    m.x += dx * Math.min(1, dt * 3);
    m.y += dy * Math.min(1, dt * 3);
    if (Math.hypot(dx, dy) > 1) {
      m.angle = lerpAngle(m.angle, Math.atan2(dy, dx), dt * 6);
      m.walkPhase += dt * 16;
    }
    m.tailWag += dt * 9;
    for (const p of this.pickups) p.bobPhase += dt * 3;
  }

  private clearPlayerStatuses(): void {
    const m = this.meerkat;
    m.poisonTimer = 0;
    m.poisonTickTimer = 0;
    m.dizzyTimer = 0;
    m.burnTimer = 0;
    m.sugarTimer = 0;
    m.exhaustedTimer = 0;
    m.inMud = false;
    m.prevFrenzyActive = m.frenzyTimer > 0;
  }

  private getStatusDurationMult(): number {
    return Math.max(0.4, 1 - this.progress.wardLevel * 0.28);
  }

  private spawnHazard(
    kind: GroundHazard['kind'],
    x: number,
    y: number,
    radius: number,
    life: number
  ): void {
    if (this.hazards.length >= 10) {
      this.hazards.shift();
    }
    this.hazards.push({
      id: this.nextId++,
      kind,
      x: clamp(x, 50, this.worldW - 50),
      y: clamp(y, 100, this.worldH - 50),
      radius,
      life,
      maxLife: life,
    });
  }

  private updateHazards(dt: number): void {
    const m = this.meerkat;
    m.inMud = false;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      if (h.life <= 0) {
        this.hazards.splice(i, 1);
        continue;
      }
      if (m.burrowTimer <= 0 && dist(m.x, m.y, h.x, h.y) < h.radius + m.radius * 0.35) {
        if (h.kind === 'mud') {
          m.inMud = true;
          if (Math.random() < 0.22 && Math.hypot(m.vx, m.vy) > 25) {
            this.particles.push({
              x: m.x + randRange(-8, 8),
              y: m.y + randRange(-6, 6),
              vx: randRange(-35, 35),
              vy: randRange(-35, 35),
              radius: randRange(3, 5.5),
              grow: 4,
              alpha: 0.72,
              life: 0.28,
              maxLife: 0.28,
              color: '#5C4026',
              kind: 'circle',
              rotation: 0,
              rotSpeed: 0,
            });
          }
        } else if (h.kind === 'poison_cloud' && m.poisonTimer < 2.2) {
          m.poisonTimer = Math.max(m.poisonTimer, 4.2 * this.getStatusDurationMult());
          this.spawnText(m.x, m.y - 26, 'Vergiftigd!', '#8EE85C', 0.96);
        } else if (h.kind === 'lava' && m.burnTimer < 1.8) {
          m.burnTimer = Math.max(m.burnTimer, 3.0 * this.getStatusDurationMult());
          this.spawnText(m.x, m.y - 26, 'In brand!', '#FF8A38', 1.0);
          this.damageMeerkat('Brand!');
        }
      }

      // Lava and poison clouds also affect enemies!
      if (h.kind === 'poison_cloud' || h.kind === 'lava') {
        for (const e of this.enemies) {
          if (dist(e.x, e.y, h.x, h.y) < h.radius + e.radius * 0.5) {
            if (h.kind === 'poison_cloud') e.poisonTimer = Math.max(e.poisonTimer, 2.2);
            if (h.kind === 'lava') e.burnTimer = Math.max(e.burnTimer, 2.0);
          }
        }
      }
    }
  }

  private updateMeerkat(dt: number): void {
    const m = this.meerkat;
    const hero = this.getActiveHero();
    if (m.invulnTimer > 0) m.invulnTimer -= dt;
    if (m.attackCooldown > 0) m.attackCooldown -= dt;
    if (m.attackAnimTimer > 0) {
      m.attackAnimTimer -= dt;
      if (m.attackAnimTimer > 0.03) {
        this.checkActiveSwingHits();
      }
    }
    if (m.burrowCooldown > 0) m.burrowCooldown -= dt;
    if (m.frenzyTimer > 0) m.frenzyTimer -= dt;
    if (m.swapFlash > 0) m.swapFlash -= dt;

    // Exhausted side effect right after Razernij ends!
    const frenzyNow = m.frenzyTimer > 0;
    if (m.prevFrenzyActive && !frenzyNow) {
      m.exhaustedTimer = 1.6 * this.getStatusDurationMult();
      this.spawnText(m.x, m.y - 26, 'Uitgeput!', '#B8D4E8', 0.95);
    }
    m.prevFrenzyActive = frenzyNow;

    if (m.sugarTimer > 0) {
      m.sugarTimer -= dt;
      if (Math.random() < 0.35) {
        this.particles.push({
          x: m.x + randRange(-10, 10),
          y: m.y + randRange(-10, 10),
          vx: randRange(-25, 25),
          vy: randRange(-35, -10),
          radius: 3.8,
          grow: 0,
          alpha: 0.9,
          life: 0.32,
          maxLife: 0.32,
          color: '#FFE14D',
          kind: 'star',
          rotation: Math.random() * Math.PI,
          rotSpeed: 6,
        });
      }
    }
    if (m.exhaustedTimer > 0) m.exhaustedTimer -= dt;
    if (m.dizzyTimer > 0) m.dizzyTimer -= dt;

    if (m.poisonTimer > 0) {
      m.poisonTimer -= dt;
      m.poisonTickTimer += dt;
      if (Math.random() < 0.25) {
        this.particles.push({
          x: m.x + randRange(-10, 10),
          y: m.y + randRange(-10, 10),
          vx: randRange(-16, 16),
          vy: -randRange(20, 42),
          radius: randRange(3, 5.5),
          grow: 3,
          alpha: 0.8,
          life: 0.42,
          maxLife: 0.42,
          color: '#8EE85C',
          kind: 'circle',
          rotation: 0,
          rotSpeed: 0,
        });
      }
      if (m.poisonTickTimer >= 4.2) {
        m.poisonTickTimer = 0;
        this.damageMeerkat('Gifschade!');
      }
      if (m.poisonTimer <= 0) m.poisonTickTimer = 0;
    }

    if (m.burnTimer > 0) {
      m.burnTimer -= dt;
      if (Math.random() < 0.36) {
        this.particles.push({
          x: m.x + randRange(-10, 10),
          y: m.y + randRange(-10, 10),
          vx: randRange(-25, 25),
          vy: -randRange(35, 65),
          radius: randRange(3.5, 6),
          grow: -4,
          alpha: 0.85,
          life: 0.3,
          maxLife: 0.3,
          color: Math.random() < 0.5 ? '#FF7A26' : '#FFD54F',
          kind: 'circle',
          rotation: 0,
          rotSpeed: 0,
        });
      }
    }

    let mx = 0;
    let my = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.touchInput.active) {
      mx = this.touchInput.moveX;
      my = this.touchInput.moveY;
    }

    const mLen = Math.hypot(mx, my);
    if (mLen > 0.01) {
      mx /= mLen;
      my /= mLen;
    }

    // ACTIVE SPECIAL MOVE
    if (m.burrowTimer > 0) {
      m.burrowTimer -= dt;
      if (m.specialKind === 'burrow') {
        const digSpeed = 560;
        m.vx = m.burrowDirX * digSpeed;
        m.vy = m.burrowDirY * digSpeed;
        if (Math.random() < 0.9) {
          this.particles.push({
            x: m.x + randRange(-10, 10),
            y: m.y + randRange(-10, 10),
            vx: randRange(-60, 60),
            vy: randRange(-60, 60),
            radius: randRange(6, 12),
            grow: 8,
            alpha: 0.78,
            life: 0.34,
            maxLife: 0.34,
            color: this.currentMap.burrowOuter,
            kind: 'circle',
            rotation: 0,
            rotSpeed: 0,
          });
        }
        m.x = clamp(m.x + m.vx * dt, m.radius + 18, this.worldW - m.radius - 18);
        m.y = clamp(m.y + m.vy * dt, m.radius + 78, this.worldH - m.radius - 18);
        this.resolveObstacleCollision(m);
        if (m.burrowTimer <= 0) this.finishSpecialBurst('burrow');
        return;
      } else if (m.specialKind === 'pounce') {
        // Jaguar high-speed slashing dash through enemies!
        const dashSpeed = 700;
        m.vx = m.burrowDirX * dashSpeed;
        m.vy = m.burrowDirY * dashSpeed;
        m.x = clamp(m.x + m.vx * dt, m.radius + 18, this.worldW - m.radius - 18);
        m.y = clamp(m.y + m.vy * dt, m.radius + 78, this.worldH - m.radius - 18);
        this.resolveObstacleCollision(m);
        const dmg = 2 + getWeaponById(this.progress.equippedWeapon).damage + Math.floor(this.progress.digLevel * 0.75);
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (!m.specialHitIds.has(e.id) && dist(m.x, m.y, e.x, e.y) < m.radius + e.radius + 24) {
            m.specialHitIds.add(e.id);
            this.hitEnemy(i, dmg, m.angle, 240, 0.45);
          }
        }
        if (Math.random() < 0.85) {
          this.particles.push({
            x: m.x,
            y: m.y,
            vx: randRange(-40, 40),
            vy: randRange(-40, 40),
            radius: 10,
            grow: -6,
            alpha: 0.65,
            life: 0.25,
            maxLife: 0.25,
            color: '#4EB57C',
            kind: 'circle',
            rotation: 0,
            rotSpeed: 0,
          });
        }
        return;
      } else if (m.specialKind === 'swoop') {
        // Eagle flies HIGH over obstacles & rocks!
        const flySpeed = 660;
        m.vx = m.burrowDirX * flySpeed;
        m.vy = m.burrowDirY * flySpeed;
        m.x = clamp(m.x + m.vx * dt, m.radius + 18, this.worldW - m.radius - 18);
        m.y = clamp(m.y + m.vy * dt, m.radius + 78, this.worldH - m.radius - 18);
        if (Math.random() < 0.8) {
          this.particles.push({
            x: m.x + randRange(-14, 14),
            y: m.y + randRange(-14, 14),
            vx: -m.burrowDirX * 50,
            vy: -m.burrowDirY * 50,
            radius: 6,
            grow: 6,
            alpha: 0.55,
            life: 0.28,
            maxLife: 0.28,
            color: '#F2E5C6',
            kind: 'circle',
            rotation: 0,
            rotSpeed: 0,
          });
        }
        if (m.burrowTimer <= 0) this.finishSpecialBurst('swoop');
        return;
      } else if (m.specialKind === 'flame_dash') {
        // Komodo fiery lunge leaving lava & scorching enemies!
        const dashSpeed = 640;
        m.vx = m.burrowDirX * dashSpeed;
        m.vy = m.burrowDirY * dashSpeed;
        m.x = clamp(m.x + m.vx * dt, m.radius + 18, this.worldW - m.radius - 18);
        m.y = clamp(m.y + m.vy * dt, m.radius + 78, this.worldH - m.radius - 18);
        this.resolveObstacleCollision(m);
        const dmg = 2.2 + getWeaponById(this.progress.equippedWeapon).damage + Math.floor(this.progress.digLevel * 0.75);
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (!m.specialHitIds.has(e.id) && dist(m.x, m.y, e.x, e.y) < m.radius + e.radius + 26) {
            m.specialHitIds.add(e.id);
            e.burnTimer = Math.max(e.burnTimer, 3.2);
            this.hitEnemy(i, dmg, m.angle, 210, 0.42);
          }
        }
        if (Math.random() < 0.9) {
          this.particles.push({
            x: m.x + randRange(-8, 8),
            y: m.y + randRange(-8, 8),
            vx: -m.burrowDirX * 45 + randRange(-35, 35),
            vy: -m.burrowDirY * 45 + randRange(-35, 35),
            radius: 11,
            grow: 5,
            alpha: 0.78,
            life: 0.3,
            maxLife: 0.3,
            color: Math.random() < 0.5 ? '#F26424' : '#FFD54F',
            kind: 'circle',
            rotation: 0,
            rotSpeed: 0,
          });
        }
        if (m.burrowTimer <= 0) {
          this.spawnHazard('lava', m.x, m.y, 44, 5.0);
        }
        return;
      } else if (
        m.specialKind === 'wave_dash' ||
        m.specialKind === 'bamboo_roll' ||
        m.specialKind === 'shadow_dash' ||
        m.specialKind === 'crystal_dash' ||
        m.specialKind === 'antler_charge'
      ) {
        const dashSpeed =
          m.specialKind === 'crystal_dash'
            ? 740
            : m.specialKind === 'shadow_dash'
            ? 720
            : m.specialKind === 'antler_charge'
            ? 700
            : m.specialKind === 'wave_dash'
            ? 650
            : 600;
        m.vx = m.burrowDirX * dashSpeed;
        m.vy = m.burrowDirY * dashSpeed;
        m.x = clamp(m.x + m.vx * dt, m.radius + 18, this.worldW - m.radius - 18);
        m.y = clamp(m.y + m.vy * dt, m.radius + 78, this.worldH - m.radius - 18);
        this.resolveObstacleCollision(m);
        const dmg =
          (m.specialKind === 'bamboo_roll'
            ? 3.2
            : m.specialKind === 'antler_charge'
            ? 3.6
            : m.specialKind === 'crystal_dash'
            ? 3.0
            : 2.4) +
          getWeaponById(this.progress.equippedWeapon).damage +
          Math.floor(this.progress.digLevel * 0.7);
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (!m.specialHitIds.has(e.id) && dist(m.x, m.y, e.x, e.y) < m.radius + e.radius + (m.specialKind === 'antler_charge' ? 32 : 26)) {
            m.specialHitIds.add(e.id);
            if (m.specialKind === 'crystal_dash') {
              e.frozenTimer = Math.max(e.frozenTimer, e.isMegaBoss ? 0.6 : 1.1);
            }
            this.hitEnemy(
              i,
              dmg,
              m.angle,
              m.specialKind === 'antler_charge' ? 390 : m.specialKind === 'bamboo_roll' ? 300 : 230,
              m.specialKind === 'antler_charge' ? 0.65 : 0.45
            );
          }
        }
        if (m.specialKind === 'antler_charge') {
          this.reindeerTrackTimer -= dt;
          if (this.reindeerTrackTimer <= 0) {
            this.reindeerTrackTimer = 0.055;
            this.footstepSide = this.footstepSide === 1 ? -1 : 1;
            const ang = Math.atan2(m.vy, m.vx);
            this.reindeerTracks.push({
              x: m.x - Math.sin(ang) * this.footstepSide * 7,
              y: m.y + Math.cos(ang) * this.footstepSide * 7,
              angle: ang,
              life: 4.8,
              maxLife: 4.8,
              tickTimer: 0.15,
              side: this.footstepSide,
            });
            if (this.reindeerTracks.length > 48) {
              this.reindeerTracks.splice(0, this.reindeerTracks.length - 48);
            }
          }
        }
        if (Math.random() < 0.85) {
          this.particles.push({
            x: m.x + randRange(-8, 8),
            y: m.y + randRange(-8, 8),
            vx: -m.burrowDirX * 45 + randRange(-30, 30),
            vy: -m.burrowDirY * 45 + randRange(-30, 30),
            radius: m.specialKind === 'wave_dash' ? 12 : 9,
            grow: 5,
            alpha: 0.72,
            life: 0.28,
            maxLife: 0.28,
            color:
              m.specialKind === 'antler_charge'
                ? Math.random() < 0.5
                  ? '#EF4444'
                  : '#FDE047'
                : m.specialKind === 'crystal_dash'
                ? '#7CE8FF'
                : m.specialKind === 'wave_dash'
                ? '#56E0F5'
                : m.specialKind === 'bamboo_roll'
                ? '#8CE070'
                : '#B5C4FF',
            kind: 'circle',
            rotation: 0,
            rotSpeed: 0,
          });
        }
        return;
      }
    }

    const bootsMult = 1 + this.progress.bootsLevel * 0.09;
    const isFrenzy = m.frenzyTimer > 0;
    let statusSpeedMult = 1;
    if (m.poisonTimer > 0) statusSpeedMult *= 0.8;
    if (m.inMud) statusSpeedMult *= 0.65;
    if (m.exhaustedTimer > 0) statusSpeedMult *= 0.78;
    if (m.sugarTimer > 0) statusSpeedMult *= 1.18;
    if (m.burnTimer > 0) statusSpeedMult *= 1.12;

    if (m.dizzyTimer > 0 && mLen > 0.01) {
      const wobble = Math.sin(this.elapsed * 14) * 0.42;
      const cosW = Math.cos(wobble);
      const sinW = Math.sin(wobble);
      const rmx = mx * cosW - my * sinW;
      const rmy = mx * sinW + my * cosW;
      mx = rmx;
      my = rmy;
    }

    const heroUp = getHeroUpgradeBonuses(this.progress, hero.id);
    const modSpeedMult =
      (this.gameMode === 'showdown' || this.gameMode === 'duo_survivor') &&
      this.matchModifier === 'turbo'
        ? 1.32
        : 1;
    const maxSpeed =
      (isFrenzy ? 335 : 275) *
      bootsMult *
      (hero.moveSpeedMult + heroUp.speedBonus) *
      statusSpeedMult *
      modSpeedMult;
    const accel =
      (isFrenzy ? 1750 : 1450) *
      bootsMult *
      (hero.moveSpeedMult + heroUp.speedBonus) *
      statusSpeedMult *
      modSpeedMult;
    const drag = this.currentMap.id === 'tundra' ? 3.2 : 8.5;

    if (mLen > 0.01) {
      m.vx += mx * accel * dt;
      m.vy += my * accel * dt;
      const spd = Math.hypot(m.vx, m.vy);
      if (spd > maxSpeed) {
        m.vx = (m.vx / spd) * maxSpeed;
        m.vy = (m.vy / spd) * maxSpeed;
      }
      m.angle = lerpAngle(m.angle, Math.atan2(m.vy, m.vx), Math.min(1, dt * 15));
      m.walkPhase += dt * (isFrenzy ? 26 : 19);
      m.tailWag += dt * 14;
    } else {
      m.vx *= Math.max(0, 1 - drag * dt);
      m.vy *= Math.max(0, 1 - drag * dt);
      m.tailWag += dt * 6;
    }

    m.x = clamp(m.x + m.vx * dt, m.radius + 18, this.worldW - m.radius - 18);
    m.y = clamp(m.y + m.vy * dt, m.radius + 78, this.worldH - m.radius - 18);
    this.resolveObstacleCollision(m);

    const speed = Math.hypot(m.vx, m.vy);
    m.dustTimer -= dt;
    this.footstepTimer -= dt;
    if (speed > 75 && this.footstepTimer <= 0) {
      this.footstepTimer = isFrenzy ? 0.16 : 0.24;
      this.sound.playFootstep();
      this.footstepSide = this.footstepSide === 1 ? -1 : 1;
      const moveAngle = Math.atan2(m.vy, m.vx);
      const sideOffset = this.footstepSide * 5.8;
      const perpX = -Math.sin(moveAngle) * sideOffset;
      const perpY = Math.cos(moveAngle) * sideOffset;
      const backX = -Math.cos(moveAngle) * 5;
      const backY = -Math.sin(moveAngle) * 5;
      const isSnow = this.currentMap.id === 'tundra';
      const isLush = this.currentMap.id === 'jungle' || this.currentMap.id === 'bamboo' || this.currentMap.id === 'swamp';
      const isDark = this.currentMap.id === 'volcano' || this.currentMap.id === 'nightwood' || this.currentMap.id === 'crystal';
      const fpColor = isSnow
        ? 'rgba(130, 165, 200, 0.38)'
        : isLush
        ? 'rgba(34, 58, 22, 0.32)'
        : isDark
        ? 'rgba(20, 20, 32, 0.38)'
        : this.currentMap.id === 'ocean'
        ? 'rgba(12, 85, 118, 0.28)'
        : 'rgba(92, 58, 24, 0.32)';
      this.footprints.push({
        x: m.x + backX + perpX,
        y: m.y + backY + perpY,
        angle: moveAngle,
        side: this.footstepSide,
        life: 3.4,
        maxLife: 3.4,
        color: fpColor,
        size: isFrenzy ? 5.6 : 4.8,
      });
      if (this.footprints.length > 56) {
        this.footprints.splice(0, this.footprints.length - 56);
      }
      if (hero.id === 'rudolph') {
        this.reindeerTracks.push({
          x: m.x + backX + perpX,
          y: m.y + backY + perpY,
          angle: moveAngle,
          life: 4.4,
          maxLife: 4.4,
          tickTimer: 0.2,
          side: this.footstepSide,
        });
        if (this.reindeerTracks.length > 48) {
          this.reindeerTracks.splice(0, this.reindeerTracks.length - 48);
        }
      }
    }
    if (hero.id === 'rudolph' && speed > 65) {
      this.reindeerBellTimer -= dt;
      if (this.reindeerBellTimer <= 0) {
        this.reindeerBellTimer = 0.78;
        this.sound.playJingleBells(true);
      }
    }
    if (speed > 45 && m.dustTimer <= 0) {
      m.dustTimer = isFrenzy ? 0.055 : 0.095;
      this.particles.push({
        x: m.x - Math.cos(m.angle) * 10 + randRange(-5, 5),
        y: m.y - Math.sin(m.angle) * 10 + randRange(-5, 5),
        vx: -Math.cos(m.angle) * 20,
        vy: -Math.sin(m.angle) * 20,
        radius: isFrenzy ? 6 : 4.5,
        grow: 14,
        alpha: isFrenzy ? 0.45 : 0.3,
        life: 0.34,
        maxLife: 0.34,
        color: isFrenzy ? '#F29F67' : this.currentMap.bgInner,
        kind: 'circle',
        rotation: 0,
        rotSpeed: 0,
      });
    }

    const nearest = this.findNearestEnemy(m.x, m.y);
    if (this.mouseActive && !this.touchInput.active) {
      m.aimAngle = Math.atan2(this.mouseY + this.camY - m.y, this.mouseX + this.camX - m.x);
    } else if (nearest) {
      m.aimAngle = Math.atan2(nearest.y - m.y, nearest.x - m.x);
    } else {
      m.aimAngle = m.angle;
    }

    const wantAttack = this.mouseDown || this.keys.has('Space') || this.touchInput.attacking;
    if (wantAttack && m.attackCooldown <= 0) {
      if (this.keys.has('Space') && !this.mouseDown && nearest && !this.mouseActive) {
        m.aimAngle = Math.atan2(nearest.y - m.y, nearest.x - m.x);
      }
      this.performAttack();
    }
  }

  private trySpecialMove(): void {
    const m = this.meerkat;
    const hero = this.getActiveHero();
    if (m.burrowCooldown > 0 || m.burrowTimer > 0) return;

    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.touchInput.active && Math.hypot(this.touchInput.moveX, this.touchInput.moveY) > 0.1) {
      dx = this.touchInput.moveX;
      dy = this.touchInput.moveY;
    }

    const len = Math.hypot(dx, dy);
    if (len > 0.05) {
      m.burrowDirX = dx / len;
      m.burrowDirY = dy / len;
    } else {
      m.burrowDirX = Math.cos(m.aimAngle);
      m.burrowDirY = Math.sin(m.aimAngle);
    }
    m.angle = Math.atan2(m.burrowDirY, m.burrowDirX);
    m.burrowCooldown = this.getBurrowCooldown();
    m.specialHitIds.clear();

    if (hero.id === 'meerkat') {
      m.specialKind = 'burrow';
      m.burrowTimer = 0.27;
      m.invulnTimer = Math.max(m.invulnTimer, 0.42);
      this.sound.playBurrowDive();
    } else if (hero.id === 'jaguar') {
      m.specialKind = 'pounce';
      m.burrowTimer = 0.22;
      m.invulnTimer = Math.max(m.invulnTimer, 0.35);
      this.sound.playSlash(true);
      this.spawnText(m.x, m.y - 24, 'Sprong!', '#4EB57C', 1.05);
    } else if (hero.id === 'fennec') {
      // Instant Zandwervel vortex knocking back enemies & deleting enemy darts!
      m.invulnTimer = Math.max(m.invulnTimer, 0.38);
      this.sound.playSwoop();
      this.shakeIntensity = Math.max(this.shakeIntensity, 7);
      const r = 135 + this.progress.digLevel * 20;
      const dmg = 2 + this.progress.digLevel + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.5);
      this.projectiles = this.projectiles.filter((p) => p.fromPlayer || dist(m.x, m.y, p.x, p.y) > r);
      this.particles.push({
        x: m.x,
        y: m.y,
        vx: 0,
        vy: 0,
        radius: 18,
        grow: 320,
        alpha: 0.85,
        life: 0.38,
        maxLife: 0.38,
        color: '#F2C14E',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (dist(m.x, m.y, e.x, e.y) < r + e.radius) {
          this.hitEnemy(i, dmg, Math.atan2(e.y - m.y, e.x - m.x), 380, 0.65);
        }
      }
      this.spawnText(m.x, m.y - 26, 'Zandwervel!', '#FFE066', 1.15);
    } else if (hero.id === 'polar_bear') {
      // Instant IJsstamp FREEZING enemies in ice!
      m.invulnTimer = Math.max(m.invulnTimer, 0.35);
      this.sound.playFreeze();
      this.shakeIntensity = Math.max(this.shakeIntensity, 10);
      const r = 140 + this.progress.digLevel * 22;
      const dmg = 3 + this.progress.digLevel + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.6);
      this.particles.push({
        x: m.x,
        y: m.y,
        vx: 0,
        vy: 0,
        radius: 16,
        grow: 320,
        alpha: 0.9,
        life: 0.42,
        maxLife: 0.42,
        color: '#5BC0EB',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (dist(m.x, m.y, e.x, e.y) < r + e.radius) {
          e.frozenTimer = Math.max(e.frozenTimer, e.isMegaBoss ? 1.4 : 2.6);
          this.hitEnemy(i, dmg, Math.atan2(e.y - m.y, e.x - m.x), 180, 0.9);
        }
      }
      this.spawnText(m.x, m.y - 26, 'Bevroren!', '#A8E6FF', 1.15);
    } else if (hero.id === 'eagle') {
      m.specialKind = 'swoop';
      m.burrowTimer = 0.25;
      m.invulnTimer = Math.max(m.invulnTimer, 0.4);
      this.sound.playSwoop();
      this.spawnText(m.x, m.y - 24, 'Duikvlucht!', '#F2D27A', 1.05);
    } else if (hero.id === 'crocodile') {
      // Wide spinning toxic tail whip applying poison & dropping poison cloud!
      m.specialKind = 'tail_whip';
      m.invulnTimer = Math.max(m.invulnTimer, 0.36);
      this.sound.playSlash(true);
      this.shakeIntensity = Math.max(this.shakeIntensity, 9);
      const r = 138 + this.progress.digLevel * 20;
      const dmg = 3 + this.progress.digLevel + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.55);
      this.particles.push({
        x: m.x,
        y: m.y,
        vx: 0,
        vy: 0,
        radius: 18,
        grow: 320,
        alpha: 0.88,
        life: 0.38,
        maxLife: 0.38,
        color: '#7DC456',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      this.spawnHazard('poison_cloud', m.x + m.burrowDirX * 36, m.y + m.burrowDirY * 36, 56, 5.2);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (dist(m.x, m.y, e.x, e.y) < r + e.radius) {
          e.poisonTimer = Math.max(e.poisonTimer, 4.5);
          this.hitEnemy(i, dmg, Math.atan2(e.y - m.y, e.x - m.x), 360, 0.55);
        }
      }
      this.spawnText(m.x, m.y - 26, 'Staartzwiep!', '#9CF067', 1.15);
    } else if (hero.id === 'komodo') {
      // Fiery breath burst + flame dash!
      m.specialKind = 'flame_dash';
      m.burrowTimer = 0.24;
      m.invulnTimer = Math.max(m.invulnTimer, 0.42);
      this.sound.playSwoop();
      const baseAng = Math.atan2(m.burrowDirY, m.burrowDirX);
      const fireDmg = 2 + this.progress.digLevel + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.45);
      [-0.28, 0, 0.28].forEach((offset) => {
        const ang = baseAng + offset;
        this.projectiles.push({
          x: m.x + Math.cos(ang) * 20,
          y: m.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 430,
          vy: Math.sin(ang) * 430,
          radius: 10,
          life: 0.62,
          color: '#FF7A26',
          fromPlayer: true,
          damage: fireDmg,
          kind: 'fire_breath',
        });
      });
      this.spawnText(m.x, m.y - 26, 'Vuuradem!', '#FFA14A', 1.15);
    } else if (hero.id === 'sea_turtle') {
      m.specialKind = 'wave_dash';
      m.burrowTimer = 0.28;
      m.invulnTimer = Math.max(m.invulnTimer, 0.45);
      this.sound.playSwoop();
      const baseAng = Math.atan2(m.burrowDirY, m.burrowDirX);
      const wDmg = 2.5 + this.progress.digLevel + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.45);
      [-0.3, 0, 0.3].forEach((offset) => {
        const ang = baseAng + offset;
        this.projectiles.push({
          x: m.x + Math.cos(ang) * 20,
          y: m.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 440,
          vy: Math.sin(ang) * 440,
          radius: 10,
          life: 0.58,
          color: '#56E0F5',
          fromPlayer: true,
          damage: wDmg,
          kind: 'water_wave',
        });
      });
      this.spawnText(m.x, m.y - 26, 'Schildgolf!', '#A6F9F0', 1.15);
    } else if (hero.id === 'panda') {
      m.specialKind = 'bamboo_roll';
      m.burrowTimer = 0.36;
      m.invulnTimer = Math.max(m.invulnTimer, 0.5);
      this.sound.playSlash(true);
      this.spawnText(m.x, m.y - 26, 'Bamboeroll!', '#B8FF9E', 1.15);
    } else if (hero.id === 'night_wolf') {
      m.specialKind = 'shadow_dash';
      m.burrowTimer = 0.24;
      m.invulnTimer = Math.max(m.invulnTimer, 0.36);
      this.sound.playSwoop();
      const baseAng = Math.atan2(m.burrowDirY, m.burrowDirX);
      const sDmg = 2.2 + Math.floor(this.progress.digLevel * 0.7) + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.4);
      [-0.22, 0.22].forEach((offset) => {
        const ang = baseAng + offset;
        this.projectiles.push({
          x: m.x + Math.cos(ang) * 20,
          y: m.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 540,
          vy: Math.sin(ang) * 540,
          radius: 9,
          life: 0.6,
          color: '#B5C4FF',
          fromPlayer: true,
          damage: sDmg,
          kind: 'moon_shard',
        });
      });
      this.spawnText(m.x, m.y - 26, 'Schaduwsprong!', '#DCE6FF', 1.15);
    } else if (hero.id === 'crystal_lynx') {
      m.specialKind = 'crystal_dash';
      m.burrowTimer = 0.24;
      m.invulnTimer = Math.max(m.invulnTimer, 0.38);
      this.sound.playFreeze();
      const baseAng = Math.atan2(m.burrowDirY, m.burrowDirX);
      const cDmg = 2.4 + Math.floor(this.progress.digLevel * 0.7) + Math.floor(getWeaponById(this.progress.equippedWeapon).damage * 0.42);
      [-0.26, 0.26].forEach((offset) => {
        const ang = baseAng + offset;
        this.projectiles.push({
          x: m.x + Math.cos(ang) * 20,
          y: m.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 560,
          vy: Math.sin(ang) * 560,
          radius: 9,
          life: 0.64,
          color: '#7CE8FF',
          fromPlayer: true,
          damage: cDmg,
          kind: 'crystal_shard',
        });
      });
      this.spawnText(m.x, m.y - 26, 'Kristalsprong!', '#C4F7FF', 1.15);
    } else if (hero.id === 'rudolph') {
      m.specialKind = 'antler_charge';
      m.burrowTimer = 0.28;
      m.invulnTimer = Math.max(m.invulnTimer, 0.45);
      this.reindeerTrackTimer = 0;
      this.sound.playJingleBells(false);
      this.shakeIntensity = Math.max(this.shakeIntensity, 7.5);
      this.particles.push({
        x: m.x,
        y: m.y,
        vx: 0,
        vy: 0,
        radius: 14,
        grow: 230,
        alpha: 0.9,
        life: 0.34,
        maxLife: 0.34,
        color: '#EF4444',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      this.slashes.push({
        x: m.x,
        y: m.y,
        angle: Math.atan2(m.burrowDirY, m.burrowDirX),
        radius: 82,
        arc: Math.PI * 1.15,
        life: 0.22,
        maxLife: 0.22,
        color: '#FDE047',
        isSweep: true,
      });
      this.spawnText(m.x, m.y - 26, 'Hoornmep!', '#FDE047', 1.18);
    }
  }

  private finishSpecialBurst(kind: 'burrow' | 'swoop'): void {
    const m = this.meerkat;
    const weapon = getWeaponById(this.progress.equippedWeapon);
    if (kind === 'burrow') this.sound.playBurrowPop();
    else this.sound.playSwoop();
    this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);

    const blastR = (kind === 'swoop' ? 120 : 98) + this.progress.digLevel * 18;
    const dmg = (kind === 'swoop' ? 3 : 2) + this.progress.digLevel + Math.floor(weapon.damage * 0.45);
    this.particles.push({
      x: m.x,
      y: m.y,
      vx: 0,
      vy: 0,
      radius: 14,
      grow: 260,
      alpha: 0.85,
      life: 0.36,
      maxLife: 0.36,
      color: kind === 'swoop' ? '#F2D27A' : '#F2B84B',
      kind: 'ring',
      rotation: 0,
      rotSpeed: 0,
    });

    let hit = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (dist(m.x, m.y, e.x, e.y) < blastR + e.radius) {
        this.hitEnemy(i, dmg, Math.atan2(e.y - m.y, e.x - m.x), 330, 0.85);
        hit = true;
      }
    }
    if (hit) {
      this.spawnText(m.x, m.y - 26, kind === 'swoop' ? 'Stormklap!' : 'Verrassing!', '#FFE394', 1.12);
    }
  }

  private performAttack(): void {
    const m = this.meerkat;
    const hero = this.getActiveHero();
    const weapon = getWeaponById(this.progress.equippedWeapon);
    const isFrenzy = m.frenzyTimer > 0;
    m.attackComboStep = (m.attackComboStep + 1) % 3;
    const isSweep = m.attackComboStep === 0;
    m.attackSwingDir *= -1;

    const reflexMult = Math.max(0.78, 1 - (this.progress.reflexLevel ?? 0) * 0.055);
    const modCdMult =
      (this.gameMode === 'showdown' || this.gameMode === 'duo_survivor') &&
      this.matchModifier === 'turbo'
        ? 0.78
        : 1;
    m.attackCooldown =
      (isFrenzy ? 0.19 : isSweep ? 0.32 : 0.24) *
      weapon.cooldownMult *
      hero.cooldownMult *
      reflexMult *
      modCdMult;
    m.attackAnimTimer = 0.17;
    m.attackArcAngle = m.aimAngle;
    m.angle = lerpAngle(m.angle, m.aimAngle, 0.72);

    m.vx += Math.cos(m.aimAngle) * (isSweep ? 175 : 110);
    m.vy += Math.sin(m.aimAngle) * (isSweep ? 175 : 110);

    const heroUp = getHeroUpgradeBonuses(this.progress, hero.id);
    const reach = (isSweep ? 72 : 60) + weapon.reachBonus + hero.reachBonus + heroUp.reachBonus + (isFrenzy ? 10 : 0);
    const arcHalf = isSweep ? Math.PI * 0.7 : Math.PI * 0.46;
    const baseDmg = weapon.damage + hero.damageBonus + heroUp.damageBonus + (isSweep ? 0.75 : 0);
    const critChance = (this.progress.critLevel ?? 0) * 0.05;
    const isCrit = critChance > 0 && Math.random() < critChance;
    const modDmgMult =
      (this.gameMode === 'showdown' || this.gameMode === 'duo_survivor') &&
      this.matchModifier === 'power'
        ? 1.65
        : 1;
    const damage = (isFrenzy ? baseDmg + 0.75 : baseDmg) * (isCrit ? 1.45 : 1) * modDmgMult;
    if (isCrit) {
      this.spawnText(m.x + Math.cos(m.aimAngle) * 28, m.y + Math.sin(m.aimAngle) * 28 - 18, 'KRITIEK!', '#FFE14D', 0.92);
    }

    this.slashes.push({
      x: m.x,
      y: m.y,
      angle: m.aimAngle,
      radius: reach,
      arc: arcHalf * 2,
      life: 0.18,
      maxLife: 0.18,
      color: isFrenzy
        ? '#E84A2F'
        : hero.id === 'rudolph'
        ? isSweep
          ? '#FDE047'
          : '#EF4444'
        : hero.id === 'polar_bear'
        ? '#A8E6FF'
        : isSweep
        ? '#F2B84B'
        : weapon.slashColor,
      isSweep,
    });

    // Fennec shoots a Zandgolf projectile & Eagle shoots a Windstoot projectile!
    if (hero.id === 'fennec' || hero.id === 'eagle') {
      this.projectiles.push({
        x: m.x + Math.cos(m.aimAngle) * 18,
        y: m.y + Math.sin(m.aimAngle) * 18,
        vx: Math.cos(m.aimAngle) * (hero.id === 'eagle' ? 520 : 440),
        vy: Math.sin(m.aimAngle) * (hero.id === 'eagle' ? 520 : 440),
        radius: hero.id === 'eagle' ? 9 : 8,
        life: 0.55,
        color: hero.id === 'eagle' ? '#F2E5C6' : '#F2C14E',
        fromPlayer: true,
        damage: Math.max(1, Math.round(damage * 0.65)),
        kind: hero.id === 'eagle' ? 'wind' : 'sand',
      });
    }

    this.sound.playSlash(isSweep || weapon.id === 'gold_sword' || hero.id === 'polar_bear' || hero.id === 'rudolph');
    if (hero.id === 'rudolph') {
      this.sound.playJingleBells(true);
      this.reindeerTracks.push({
        x: m.x + Math.cos(m.aimAngle) * 28,
        y: m.y + Math.sin(m.aimAngle) * 28,
        angle: m.aimAngle,
        life: 4.5,
        maxLife: 4.5,
        tickTimer: 0.2,
        side: 1,
      });
    }

    this.swingHitIds.clear();
    this.swingActiveDamage = damage;
    this.swingActiveReach = reach;
    this.swingActiveArcHalf = arcHalf;
    this.swingActiveIsSweep = isSweep;
    this.swingActiveKnock = hero.id === 'polar_bear' ? 360 : hero.id === 'rudolph' ? 315 : isSweep ? 290 : 185;
    this.swingActiveStun = (isSweep ? 0.34 : 0.18) + (weapon.effect === 'stun' ? 0.45 : 0);
    this.swingActiveAngle = m.aimAngle;
    this.swingActivePoison = weapon.effect === 'poison' || hero.id === 'crocodile';
    this.swingActiveBurn = weapon.effect === 'burn' || hero.id === 'komodo';
    this.swingShowdownHit = false;
    this.swingHitAny = false;

    this.checkActiveSwingHits();

    if (this.swingHitAny && isSweep) {
      this.shakeIntensity = Math.max(this.shakeIntensity, hero.id === 'polar_bear' ? 8 : 6);
    }
  }

  private checkActiveSwingHits(): void {
    const m = this.meerkat;
    const hero = this.getActiveHero();
    const reach = this.swingActiveReach;
    const arcHalf = this.swingActiveArcHalf;
    const damage = this.swingActiveDamage;
    const isSweep = this.swingActiveIsSweep;

    let hitNow = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || this.swingHitIds.has(e.id)) continue;
      const d = dist(m.x, m.y, e.x, e.y);
      if (d <= reach + e.radius) {
        const ang = Math.atan2(e.y - m.y, e.x - m.x);
        if (Math.abs(normalizeAngle(ang - this.swingActiveAngle)) <= arcHalf || d < e.radius + m.radius + 14) {
          this.swingHitIds.add(e.id);
          if (this.swingActivePoison) {
            e.poisonTimer = Math.max(e.poisonTimer, 4.0);
          }
          if (this.swingActiveBurn) {
            e.burnTimer = Math.max(e.burnTimer, 3.5);
          }
          this.hitEnemy(i, damage, ang, this.swingActiveKnock, this.swingActiveStun);
          hitNow = true;
          this.swingHitAny = true;
        }
      }
    }

    // Allow hitting BOT or giving instant hit feedback against live opponent in Showdown 1v1
    if (
      !this.swingShowdownHit &&
      this.gameMode === 'showdown' &&
      this.showdownOpponent &&
      this.showdownOpponent.hp > 0 &&
      !this.showdownWinner &&
      (!this.isBotShowdown || this.showdownBotRespawnTimer <= 0)
    ) {
      const opp = this.showdownOpponent;
      const dOpp = dist(m.x, m.y, opp.x, opp.y);
      if (dOpp <= reach + 28) {
        const ang = Math.atan2(opp.y - m.y, opp.x - m.x);
        if (Math.abs(normalizeAngle(ang - this.swingActiveAngle)) <= arcHalf || dOpp < 54) {
          this.swingShowdownHit = true;
          hitNow = true;
          this.swingHitAny = true;
          this.showdownBotHitFlash = 0.16;
          this.sound.playBonk(this.combo);
          for (let s = 0; s < 4; s++) {
            const a = ang + randRange(-0.85, 0.85);
            this.particles.push({
              x: opp.x,
              y: opp.y,
              vx: Math.cos(a) * randRange(55, 135),
              vy: Math.sin(a) * randRange(55, 135),
              radius: randRange(4.2, 6.2),
              grow: 0,
              alpha: 1,
              life: 0.34,
              maxLife: 0.34,
              color: '#FFE066',
              kind: 'star',
              rotation: Math.random() * Math.PI,
              rotSpeed: randRange(-9, 9),
            });
          }

          if (this.isBotShowdown) {
            const hitDmg = Math.max(12, Math.round(14 + damage * 5));
            opp.hp = Math.max(0, opp.hp - hitDmg);
            opp.x = clamp(opp.x + Math.cos(ang) * 28, 48, this.worldW - 48);
            opp.y = clamp(opp.y + Math.sin(ang) * 28, 98, this.worldH - 48);
            this.spawnText(opp.x, opp.y - 34, `-${hitDmg}`, '#FDE047', 1.15);
            if (opp.hp <= 0) {
              this.showdownMyKos = Math.min(20, this.showdownMyKos + 1);
              this.sound.playWaveClear();
              this.spawnText(opp.x, opp.y - 46, 'KO! +1 punt', '#86EFAC', 1.35);
              if (this.showdownTargetRounds > 0 && this.showdownMyKos >= this.showdownTargetRounds) {
                this.showdownWinner = this.progress.displayName || 'Jij';
                this.waveBanner = 'Overwinning! Jij verslaat de BOT!';
                this.waveBannerTimer = 5;
              } else {
                this.showdownBotRespawnTimer = 1.15;
              }
            }
            this.emitHud();
          } else {
            this.spawnText(opp.x, opp.y - 34, 'Raak!', '#FDE047', 1.12);
            this.shakeIntensity = Math.max(this.shakeIntensity, 5);
          }
        }
      }
    }

    if (hitNow && isSweep) {
      this.shakeIntensity = Math.max(this.shakeIntensity, hero.id === 'polar_bear' ? 8 : 6);
    }
  }

  private updateGrassAndFootprints(dt: number): void {
    const walkers: Array<{ x: number; y: number; vx: number; vy: number; r: number }> = [];
    if (this.state === 'PLAYING' || this.state === 'RESCUE_ANIM') {
      walkers.push({
        x: this.meerkat.x,
        y: this.meerkat.y,
        vx: this.meerkat.vx,
        vy: this.meerkat.vy,
        r: this.meerkat.radius + 18,
      });
    }
    for (const e of this.enemies) {
      walkers.push({ x: e.x, y: e.y, vx: e.vx + e.knockVx, vy: e.vy + e.knockVy, r: e.radius + 14 });
    }
    for (const cp of this.coopPlayers) {
      walkers.push({ x: cp.x, y: cp.y, vx: Math.cos(cp.angle) * 140, vy: Math.sin(cp.angle) * 140, r: 30 });
    }
    if (this.showdownOpponent && this.showdownOpponent.hp > 0) {
      const opp = this.showdownOpponent;
      walkers.push({ x: opp.x, y: opp.y, vx: Math.cos(opp.angle) * 140, vy: Math.sin(opp.angle) * 140, r: 30 });
    }

    const stiffness = 78;
    const damping = 9.0;
    for (const g of this.grassTufts) {
      let bx = g.bendX ?? 0;
      let by = g.bendY ?? 0;
      let bvx = g.bendVx ?? 0;
      let bvy = g.bendVy ?? 0;

      for (const w of walkers) {
        const dx = g.x - w.x;
        const dy = g.y - w.y;
        const dSq = dx * dx + dy * dy;
        const radius = w.r + 12 * g.scale;
        if (dSq < radius * radius) {
          const d = Math.sqrt(dSq) || 0.001;
          const strength = (1 - d / radius) * 1.45;
          const speed = Math.hypot(w.vx, w.vy);
          const pushX = dx / d + (speed > 25 ? (w.vx / speed) * 0.45 : 0);
          const pushY = dy / d + (speed > 25 ? (w.vy / speed) * 0.45 : 0);
          bvx += pushX * strength * 34 * dt;
          bvy += pushY * strength * 34 * dt;
        }
      }

      // Spring-damper back to upright
      bvx += (-bx * stiffness - bvx * damping) * dt;
      bvy += (-by * stiffness - bvy * damping) * dt;
      bx = clamp(bx + bvx * dt, -1.35, 1.35);
      by = clamp(by + bvy * dt, -1.35, 1.35);
      if (Math.abs(bx) < 0.002 && Math.abs(bvx) < 0.005) {
        bx = 0;
        bvx = 0;
      }
      if (Math.abs(by) < 0.002 && Math.abs(bvy) < 0.005) {
        by = 0;
        bvy = 0;
      }
      g.bendX = bx;
      g.bendY = by;
      g.bendVx = bvx;
      g.bendVy = bvy;
    }

    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const fp = this.footprints[i];
      fp.life -= dt;
      if (fp.life <= 0) {
        this.footprints.splice(i, 1);
      }
    }

    for (let i = this.reindeerTracks.length - 1; i >= 0; i--) {
      const tr = this.reindeerTracks[i];
      tr.life -= dt;
      tr.tickTimer -= dt;
      if (tr.life <= 0) {
        this.reindeerTracks.splice(i, 1);
        continue;
      }
      if (tr.tickTimer <= 0) {
        tr.tickTimer = 0.55;
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          if (dist(tr.x, tr.y, e.x, e.y) < e.radius + 18) {
            this.hitEnemy(ei, 1.2, tr.angle, 35, 0.08);
            this.particles.push({
              x: e.x + randRange(-6, 6),
              y: e.y + randRange(-6, 6),
              vx: randRange(-24, 24),
              vy: randRange(-28, -8),
              radius: 3.2,
              grow: -3,
              alpha: 0.85,
              life: 0.25,
              maxLife: 0.25,
              color: '#FDE047',
              kind: 'circle',
              rotation: 0,
              rotSpeed: 0,
            });
            break;
          }
        }
      }
    }
  }

  private drawFootprints(ctx: CanvasRenderingContext2D): void {
    if (this.footprints.length === 0) return;
    ctx.save();
    for (const fp of this.footprints) {
      const alpha = clamp(fp.life / fp.maxLife, 0, 1);
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = fp.color;
      // Heel pad
      ctx.beginPath();
      ctx.ellipse(-fp.size * 0.25, 0, fp.size * 0.58, fp.size * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      // 3 subtle toe prints ahead
      const tr = fp.size * 0.2;
      ctx.beginPath();
      ctx.arc(fp.size * 0.55, -fp.size * 0.32, tr, 0, Math.PI * 2);
      ctx.arc(fp.size * 0.68, 0, tr * 1.05, 0, Math.PI * 2);
      ctx.arc(fp.size * 0.55, fp.size * 0.32, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawReindeerTracks(ctx: CanvasRenderingContext2D): void {
    if (this.reindeerTracks.length === 0) return;
    ctx.save();
    for (const tr of this.reindeerTracks) {
      const alpha = clamp(tr.life / tr.maxLife, 0, 1);
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      // Soft glowing gold-crimson frost halo
      ctx.globalAlpha = alpha * 0.34;
      ctx.fillStyle = tr.side === 1 ? '#FDE047' : '#FCA5A5';
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crisp cloven reindeer hoofprint
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = '#FFF7C2';
      ctx.beginPath();
      ctx.ellipse(2, -2.5, 4.6, 2.1, -0.18, 0, Math.PI * 2);
      ctx.ellipse(2, 2.5, 4.6, 2.1, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private hitEnemy(
    index: number,
    damage: number,
    knockAngle: number,
    knockForce: number,
    stunTime: number
  ): void {
    const e = this.enemies[index];
    if (!e) return;
    e.hp -= damage;
    e.hitFlash = 0.16;
    const resist = e.isMegaBoss ? 0.22 : e.kind === 'boss' ? 0.35 : e.kind === 'brute' ? 0.55 : 1.0;
    e.stunTimer = Math.max(e.stunTimer, stunTime * resist);
    e.windupTimer = 0;
    e.knockVx += Math.cos(knockAngle) * knockForce * resist;
    e.knockVy += Math.sin(knockAngle) * knockForce * resist;

    if (e.hasHat && e.hp <= e.maxHp * 0.65 && e.kind !== 'boss') {
      e.hasHat = false;
      this.particles.push({
        x: e.x,
        y: e.y - 8,
        vx: Math.cos(knockAngle) * randRange(90, 160),
        vy: Math.sin(knockAngle) * randRange(90, 160) - 40,
        radius: 9 * e.scale,
        grow: 0,
        alpha: 0.95,
        life: 0.72,
        maxLife: 0.72,
        color: e.hatColor,
        kind: 'hat',
        rotation: 0,
        rotSpeed: randRange(-12, 12),
      });
    }

    for (let s = 0; s < 3; s++) {
      const a = knockAngle + randRange(-0.9, 0.9);
      const sp = randRange(50, 130);
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        radius: randRange(4.5, 6.5),
        grow: 0,
        alpha: 1,
        life: 0.38,
        maxLife: 0.38,
        color: '#FFE066',
        kind: 'star',
        rotation: Math.random() * Math.PI,
        rotSpeed: randRange(-8, 8),
      });
    }

    if (e.hp <= 0) {
      this.knockoutEnemy(index, knockAngle);
    } else {
      this.sound.playBonk(this.combo);
      this.hitStopTimer = 0.014;
    }
  }

  private knockoutEnemy(index: number, knockAngle: number): void {
    const e = this.enemies[index];
    this.enemies.splice(index, 1);
    this.kills += 1;
    this.bumpCombo();

    const isBig = e.kind === 'boss' || e.kind === 'brute';
    const basePts = e.isMegaBoss
      ? 950
      : e.kind === 'boss'
      ? 480
      : e.kind === 'brute'
      ? 240
      : e.kind === 'hunter'
      ? 180
      : e.kind === 'catcher'
      ? 150
      : 100;
    const pts = Math.round(basePts * this.combo * DIFFICULTIES[this.difficulty].scoreMultiplier);
    this.addScore(pts);

    this.sound.playKnockout(e.kind === 'boss');
    this.hitStopTimer = e.isMegaBoss ? 0.08 : e.kind === 'boss' ? 0.055 : 0.025;
    this.shakeIntensity = Math.max(this.shakeIntensity, e.isMegaBoss ? 14 : isBig ? 10 : 5.5);

    this.spawnText(
      e.x,
      e.y - 16,
      e.isMegaBoss ? `Eindbaas KO! +${pts}` : e.kind === 'boss' ? `Kapitein KO! +${pts}` : `+${pts}`,
      isBig ? '#FFE394' : '#FFF8EB',
      e.isMegaBoss ? 1.35 : isBig ? 1.2 : 1.0
    );

    if (e.isMegaBoss) {
      for (let b = 0; b < 4; b++) {
        this.spawnPickup('banana_bunch', Math.round(e.bananaDrop * 0.25), {
          x: e.x + randRange(-26, 26),
          y: e.y + randRange(-22, 22),
        });
      }
      this.spawnPickup('heart', 10, { x: e.x - 18, y: e.y });
      this.spawnPickup('chili', 10, { x: e.x + 18, y: e.y });
    } else if (e.kind === 'boss') {
      this.spawnPickup('banana_bunch', Math.round(e.bananaDrop * 0.5), { x: e.x - 14, y: e.y });
      this.spawnPickup('banana_bunch', Math.round(e.bananaDrop * 0.5), { x: e.x + 14, y: e.y });
    } else if (e.kind === 'brute') {
      this.spawnPickup('banana_bunch', e.bananaDrop, { x: e.x, y: e.y });
    } else {
      this.spawnPickup('banana', e.bananaDrop, { x: e.x, y: e.y });
    }

    if (!e.isMegaBoss && (e.kind === 'boss' || Math.random() < 0.16)) {
      this.spawnPickup(
        this.meerkat.hp < this.meerkat.maxHp && Math.random() < 0.45 ? 'heart' : 'chili',
        10,
        { x: e.x, y: e.y }
      );
    }

    for (let i = 0; i < (isBig ? 16 : 9); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = randRange(35, isBig ? 175 : 110);
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        radius: randRange(6, isBig ? 13 : 9),
        grow: 12,
        alpha: 0.85,
        life: randRange(0.32, 0.6),
        maxLife: 0.6,
        color: i % 3 === 0 ? '#E8C594' : '#FBF4E4',
        kind: 'circle',
        rotation: 0,
        rotSpeed: 0,
      });
    }

    if (e.hasHat) {
      this.particles.push({
        x: e.x,
        y: e.y - 6,
        vx: Math.cos(knockAngle) * 150,
        vy: Math.sin(knockAngle) * 150 - 30,
        radius: 9 * e.scale,
        grow: 0,
        alpha: 0.95,
        life: 0.75,
        maxLife: 0.75,
        color: e.hatColor,
        kind: 'hat',
        rotation: 0,
        rotSpeed: 10,
      });
    }
  }

  private findNearestEnemy(x: number, y: number): HumanEnemy | null {
    let best: HumanEnemy | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = dist(x, y, e.x, e.y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private resolveObstacleCollision(entity: { x: number; y: number; radius: number }): void {
    for (const o of this.obstacles) {
      if (o.kind === 'burrow') continue;
      const dx = entity.x - o.x;
      const dy = entity.y - o.y;
      const d = Math.hypot(dx, dy);
      const minD = o.radius + entity.radius;
      if (d < minD && d > 0.001) {
        entity.x = o.x + (dx / d) * minD;
        entity.y = o.y + (dy / d) * minD;
      }
    }

    if (!this.cage.unlocked) {
      const cdx = entity.x - this.cage.x;
      const cdy = entity.y - this.cage.y;
      const cd = Math.hypot(cdx, cdy);
      const cMin = this.cage.radius + entity.radius;
      if (cd < cMin && cd > 0.001) {
        entity.x = this.cage.x + (cdx / cd) * cMin;
        entity.y = this.cage.y + (cdy / cd) * cMin;
      }
    }
  }

  private updateEnemies(dt: number): void {
    const cfg = DIFFICULTIES[this.difficulty];
    const m = this.meerkat;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.stunTimer > 0) e.stunTimer -= dt;

      // Enemy poison & burn DoT ticking
      if (e.poisonTimer > 0 || e.burnTimer > 0) {
        e.dotTickTimer += dt;
        if (e.poisonTimer > 0) e.poisonTimer -= dt;
        if (e.burnTimer > 0) e.burnTimer -= dt;
        if (Math.random() < 0.18) {
          this.particles.push({
            x: e.x + randRange(-e.radius * 0.7, e.radius * 0.7),
            y: e.y + randRange(-e.radius * 0.7, e.radius * 0.7),
            vx: randRange(-14, 14),
            vy: -randRange(18, 40),
            radius: 3.5,
            grow: 0,
            alpha: 0.78,
            life: 0.32,
            maxLife: 0.32,
            color: e.burnTimer > 0 ? '#FF7A26' : '#8EE85C',
            kind: 'circle',
            rotation: 0,
            rotSpeed: 0,
          });
        }
        if (e.dotTickTimer >= 0.8) {
          e.dotTickTimer = 0;
          const dotDmg = (e.poisonTimer > 0 ? 0.75 : 0) + (e.burnTimer > 0 ? 1.0 : 0);
          e.hp -= dotDmg;
          e.hitFlash = 0.08;
          if (e.hp <= 0) {
            this.knockoutEnemy(i, Math.atan2(e.y - m.y, e.x - m.x));
            continue;
          }
        }
      }

      if (e.frozenTimer > 0) {
        e.frozenTimer -= dt;
        e.knockVx *= Math.max(0, 1 - dt * 10);
        e.knockVy *= Math.max(0, 1 - dt * 10);
        continue;
      }

      e.x += e.knockVx * dt;
      e.y += e.knockVy * dt;
      e.knockVx *= Math.max(0, 1 - dt * 8.5);
      e.knockVy *= Math.max(0, 1 - dt * 8.5);

      const dx = m.x - e.x;
      const dy = m.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const angleToPlayer = Math.atan2(dy, dx);

      if (e.stunTimer <= 0) {
        // Mega-boss also fires a spread dart volley periodically!
        if (e.isMegaBoss) {
          e.volleyCooldown -= dt * cfg.enemyAttackScale;
          if (e.volleyCooldown <= 0 && d > 110) {
            e.volleyCooldown = randRange(2.8, 3.8);
            this.sound.playDart();
            const mapId = this.currentMap.id;
            const dartKind =
              mapId === 'volcano'
                ? 'fire_dart'
                : mapId === 'swamp' || mapId === 'jungle'
                ? 'poison_dart'
                : 'dart';
            const dartColor =
              dartKind === 'fire_dart'
                ? '#FF7A26'
                : dartKind === 'poison_dart'
                ? '#8EE85C'
                : mapId === 'crystal'
                ? '#7CE8FF'
                : '#FFD54F';
            const spread = this.level >= 30 ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.28, 0, 0.28];
            spread.forEach((offset) => {
              const ang = angleToPlayer + offset;
              this.projectiles.push({
                x: e.x + Math.cos(ang) * 24,
                y: e.y + Math.sin(ang) * 24,
                vx: Math.cos(ang) * 320,
                vy: Math.sin(ang) * 320,
                radius: 6,
                life: 2.5,
                color: dartColor,
                kind: dartKind,
              });
            });
          }
        }

        if (e.windupTimer > 0) {
          e.windupTimer -= dt;
          if (e.kind === 'hunter') e.angle = lerpAngle(e.angle, angleToPlayer, dt * 6);
          if (e.windupTimer <= 0) this.executeEnemyAttack(e);
        } else {
          let tx = 0;
          let ty = 0;
          if (e.kind === 'hunter') {
            if (d > 270) {
              tx += dx / d;
              ty += dy / d;
            } else if (d < 165) {
              tx -= dx / d;
              ty -= dy / d;
            }
            tx += (-dy / d) * e.strafeDir * 0.65;
            ty += (dx / d) * e.strafeDir * 0.65;
          } else if (e.kind === 'tourist') {
            tx += (dx / d) * 0.78 + (-dy / d) * e.strafeDir * 0.45;
            ty += (dy / d) * 0.78 + (dx / d) * e.strafeDir * 0.45;
          } else {
            tx += dx / d;
            ty += dy / d;
          }

          for (const other of this.enemies) {
            if (other.id === e.id) continue;
            const odx = e.x - other.x;
            const ody = e.y - other.y;
            const od = Math.hypot(odx, ody);
            if (od < e.radius + other.radius + 10 && od > 0.01) {
              tx += (odx / od) * 1.1;
              ty += (ody / od) * 1.1;
            }
          }

          for (const o of this.obstacles) {
            if (o.kind === 'burrow') continue;
            const odx = e.x - o.x;
            const ody = e.y - o.y;
            const od = Math.hypot(odx, ody);
            if (od < o.radius + e.radius + 32 && od > 0.01) {
              tx += (odx / od) * 1.8;
              ty += (ody / od) * 1.8;
            }
          }

          const tLen = Math.hypot(tx, ty) || 1;
          e.vx = (tx / tLen) * e.speed;
          e.vy = (ty / tLen) * e.speed;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          e.angle = lerpAngle(e.angle, Math.atan2(e.vy, e.vx), Math.min(1, dt * 8));
          e.walkPhase += dt * (e.kind === 'boss' ? 8 : 12);

          e.actionCooldown -= dt * cfg.enemyAttackScale;
          if (e.actionCooldown <= 0 && m.burrowTimer <= 0) {
            if (e.kind === 'catcher' && d < 66 + e.radius * 0.4) {
              e.angle = angleToPlayer;
              e.windupTimer = e.windupMax;
              e.actionCooldown = randRange(1.5, 2.2);
            } else if (e.kind === 'hunter' && d < 420) {
              e.angle = angleToPlayer;
              e.windupTimer = e.windupMax;
              e.actionCooldown = randRange(2.1, 2.9);
            } else if ((e.kind === 'brute' || e.kind === 'boss') && d < 92 + e.radius * 0.5) {
              e.angle = angleToPlayer;
              e.windupTimer = e.windupMax;
              e.actionCooldown = randRange(1.8, 2.5);
            } else if (e.kind === 'tourist' && d < e.radius + m.radius + 5) {
              this.damageMeerkat();
              e.actionCooldown = 1.4;
            }
          }
        }
      }

      e.x = clamp(e.x, e.radius + 16, this.worldW - e.radius - 16);
      e.y = clamp(e.y, e.radius + 78, this.worldH - e.radius - 16);
      this.resolveObstacleCollision(e);
    }
  }

  private executeEnemyAttack(e: HumanEnemy): void {
    const m = this.meerkat;
    const mapId = this.currentMap.id;
    if (e.kind === 'hunter') {
      this.sound.playDart();
      const dartKind =
        mapId === 'volcano'
          ? 'fire_dart'
          : mapId === 'swamp' || mapId === 'jungle'
          ? 'poison_dart'
          : 'dart';
      this.projectiles.push({
        x: e.x + Math.cos(e.angle) * 18,
        y: e.y + Math.sin(e.angle) * 18,
        vx: Math.cos(e.angle) * 335,
        vy: Math.sin(e.angle) * 335,
        radius: 5.5,
        life: 2.2,
        color: dartKind === 'fire_dart' ? '#FF7A26' : dartKind === 'poison_dart' ? '#8EE85C' : '#E85A42',
        kind: dartKind,
      });
    } else if (e.kind === 'catcher') {
      const hitDist = 66 + e.radius * 0.4;
      this.particles.push({
        x: e.x + Math.cos(e.angle) * 28,
        y: e.y + Math.sin(e.angle) * 28,
        vx: 0,
        vy: 0,
        radius: 16,
        grow: 65,
        alpha: 0.65,
        life: 0.2,
        maxLife: 0.2,
        color: '#F2E5C6',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      if (dist(e.x, e.y, m.x, m.y) < hitDist + m.radius) {
        const ang = Math.atan2(m.y - e.y, m.x - e.x);
        if (Math.abs(normalizeAngle(ang - e.angle)) < 1.05) this.damageMeerkat();
      }
    } else {
      const slamR = e.isMegaBoss ? 116 : e.kind === 'boss' ? 96 : 74;
      this.shakeIntensity = Math.max(this.shakeIntensity, e.isMegaBoss ? 11 : e.kind === 'boss' ? 9 : 6);
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        radius: 18,
        grow: slamR * 2.5,
        alpha: 0.78,
        life: 0.34,
        maxLife: 0.34,
        color: e.isMegaBoss ? '#FFD54F' : '#D9462F',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      if (mapId === 'volcano' && (e.kind === 'boss' || e.isMegaBoss)) {
        this.spawnHazard('lava', e.x, e.y, 46, 5.5);
      } else if (e.kind === 'brute' || mapId === 'swamp') {
        this.spawnHazard('mud', e.x, e.y, 50, 7.5);
      }
      if (dist(e.x, e.y, m.x, m.y) < slamR + m.radius) {
        if (e.isMegaBoss) {
          m.dizzyTimer = Math.max(m.dizzyTimer, 2.2 * this.getStatusDurationMult());
          this.spawnText(m.x, m.y - 34, 'Duizelig!', '#FFE066', 1.0);
        }
        this.damageMeerkat();
      }
    }
  }

  private damageMeerkat(label?: string): void {
    const m = this.meerkat;
    if (m.invulnTimer > 0 || m.burrowTimer > 0) return;

    if (m.shieldCharges > 0) {
      m.shieldCharges -= 1;
      m.invulnTimer = 0.95;
      this.shakeIntensity = Math.max(this.shakeIntensity, 6);
      this.sound.playShieldBlock();
      this.spawnText(m.x, m.y - 26, label ? `Schild blokt ${label}` : 'Schild blok!', '#7AD9CC', 1.05);
      const shieldDef = getShieldById(this.progress.equippedShield);
      this.particles.push({
        x: m.x,
        y: m.y,
        vx: 0,
        vy: 0,
        radius: 20,
        grow: 120,
        alpha: 0.85,
        life: 0.34,
        maxLife: 0.34,
        color: shieldDef.color !== 'transparent' ? shieldDef.color : '#6BD3C2',
        kind: 'ring',
        rotation: 0,
        rotSpeed: 0,
      });
      this.emitHud();
      return;
    }

    m.hp -= 1;
    m.invulnTimer = 1.15;
    this.combo = 1;
    this.comboTimer = 0;
    this.shakeIntensity = Math.max(this.shakeIntensity, 10);
    this.hitStopTimer = 0.045;
    this.sound.playPlayerHurt();

    if (m.hp <= 0) {
      if (
        this.gameMode === 'duo_survivor' &&
        this.duoPartnerState &&
        this.duoPartnerState.hp > 0
      ) {
        this.duoDowned = true;
        m.hp = 0;
        this.spawnText(m.x, m.y - 36, 'Neer! Wacht op volgende golf…', '#FCA5A5', 1.2);
        this.emitHud();
      } else {
        this.state = 'GAME_OVER';
        this.sound.playGameOver();
        this.callbacks.onGameOver(this.getHudSnapshot());
      }
    } else {
      this.emitHud();
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      let remove = p.life <= 0 || p.x < -16 || p.x > this.worldW + 16 || p.y < -16 || p.y > this.worldH + 16;
      if (!remove && !p.fromPlayer) {
        for (const o of this.obstacles) {
          if (o.kind === 'burrow') continue;
          if (dist(p.x, p.y, o.x, o.y) < o.radius) {
            remove = true;
            break;
          }
        }
      }

      if (!remove) {
        if (p.fromPlayer) {
          for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
            const e = this.enemies[ei];
            if (dist(p.x, p.y, e.x, e.y) < e.radius + p.radius + 2) {
              if (p.kind === 'fire_breath') {
                e.burnTimer = Math.max(e.burnTimer, 3.6);
              }
              this.hitEnemy(ei, p.damage ?? 2, Math.atan2(p.vy, p.vx), 160, 0.16);
              remove = true;
              break;
            }
          }
        } else if (this.meerkat.burrowTimer <= 0) {
          if (dist(p.x, p.y, this.meerkat.x, this.meerkat.y) < this.meerkat.radius + p.radius - 1) {
            if (p.kind === 'poison_dart') {
              this.meerkat.poisonTimer = Math.max(this.meerkat.poisonTimer, 4.4 * this.getStatusDurationMult());
              this.spawnText(this.meerkat.x, this.meerkat.y - 34, 'Vergiftigd!', '#8EE85C', 0.95);
            } else if (p.kind === 'fire_dart') {
              this.meerkat.burnTimer = Math.max(this.meerkat.burnTimer, 3.2 * this.getStatusDurationMult());
              this.spawnText(this.meerkat.x, this.meerkat.y - 34, 'In brand!', '#FF8A38', 0.95);
            }
            this.damageMeerkat();
            remove = true;
          }
        }
      }

      if (remove) this.projectiles.splice(i, 1);
    }
  }

  private updatePickups(dt: number): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.bobPhase += dt * 3.4;
      p.life -= dt;
      p.x = clamp(p.x + p.vx * dt, 36, this.worldW - 36);
      p.y = clamp(p.y + p.vy * dt, 86, this.worldH - 36);
      p.vx *= Math.max(0, 1 - dt * 3.5);
      p.vy *= Math.max(0, 1 - dt * 3.5);
      this.resolveObstacleCollision(p);

      if (p.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      const d = dist(p.x, p.y, this.meerkat.x, this.meerkat.y);
      const magnetRadius = 98 + this.progress.magnetLevel * 65;
      if ((p.kind === 'banana' || p.kind === 'banana_bunch') && d < magnetRadius) {
        p.x += ((this.meerkat.x - p.x) / (d || 1)) * 310 * dt;
        p.y += ((this.meerkat.y - p.y) / (d || 1)) * 310 * dt;
      }

      if (d < p.radius + this.meerkat.radius + 10) {
        this.pickups.splice(i, 1);
        if (p.kind === 'banana' || p.kind === 'banana_bunch') {
          this.progress.bananas += p.value;
          this.sound.playCoin();
          if (p.kind === 'banana_bunch') {
            this.meerkat.sugarTimer = Math.max(this.meerkat.sugarTimer, 2.6);
            this.spawnText(p.x, p.y - 16, `+${p.value} bananen · Suikerkick!`, '#FFE14D', 1.05);
          } else {
            this.spawnText(
              p.x,
              p.y - 14,
              `+${p.value} ${p.value === 1 ? 'banaan' : 'bananen'}`,
              '#FFE066',
              0.9
            );
          }
        } else if (p.kind === 'chili') {
          this.meerkat.frenzyTimer = 5.0;
          this.meerkat.prevFrenzyActive = true;
          this.meerkat.exhaustedTimer = 0;
          this.sound.playPickup('chili');
          this.spawnText(p.x, p.y - 18, 'Razernij!', '#FF7A52', 1.15);
        } else {
          this.meerkat.hp = Math.min(this.meerkat.maxHp, this.meerkat.hp + 1);
          this.sound.playPickup('heart');
          this.spawnText(p.x, p.y - 16, '+1 Leven', '#84E3B0', 1.08);
        }
        this.emitHud();
      }
    }
  }

  private updateSlashes(dt: number): void {
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.kind === 'wood_bar' || pt.kind === 'lock') pt.vy += 480 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind !== 'wood_bar' && pt.kind !== 'lock') {
        pt.vx *= Math.max(0, 1 - dt * 2.8);
        pt.vy *= Math.max(0, 1 - dt * 2.8);
      }
      pt.radius += pt.grow * dt;
      pt.rotation += pt.rotSpeed * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.max(0, 1 - dt * 2.2);
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  private bumpCombo(): void {
    this.combo = Math.min(6, this.combo + 1);
    this.comboTimer = this.comboDuration;
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.progress.highScore) {
      this.progress.highScore = this.score;
      this.isNewRecord = true;
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, scale: number = 1): void {
    this.texts.push({ x, y, vy: -40, text, color, life: 1.0, maxLife: 1.0, scale });
  }

  private buildActiveStatuses(): ActiveStatus[] {
    const m = this.meerkat;
    const out: ActiveStatus[] = [];
    if (m.poisonTimer > 0) {
      out.push({ id: 'poison', label: 'Gif', seconds: Math.ceil(m.poisonTimer), positive: false });
    }
    if (m.burnTimer > 0) {
      out.push({ id: 'burn', label: 'Brand', seconds: Math.ceil(m.burnTimer), positive: false });
    }
    if (m.dizzyTimer > 0) {
      out.push({ id: 'dizzy', label: 'Duizelig', seconds: Math.ceil(m.dizzyTimer), positive: false });
    }
    if (m.inMud) {
      out.push({ id: 'mud', label: 'Modder', seconds: 0, positive: false });
    }
    if (m.exhaustedTimer > 0) {
      out.push({ id: 'exhausted', label: 'Uitgeput', seconds: Math.ceil(m.exhaustedTimer), positive: false });
    }
    if (this.currentMap.id === 'tundra' && this.state === 'PLAYING') {
      out.push({ id: 'ice', label: 'Glad ijs', seconds: 0, positive: false });
    }
    if (m.sugarTimer > 0) {
      out.push({ id: 'sugar', label: 'Suikerkick', seconds: Math.ceil(m.sugarTimer), positive: true });
    }
    return out;
  }

  private getHudSnapshot(): HudSnapshot {
    const hero = this.getActiveHero();
    const activeBoss = this.enemies.find((e) => e.isMegaBoss || e.kind === 'boss') ?? null;
    return {
      score: this.score,
      highScore: this.progress.highScore,
      isNewRecord: this.isNewRecord,
      bananas: this.progress.bananas,
      skinPoints: this.progress.skinPoints ?? 0,
      level: this.level,
      mapId: this.currentMap.id,
      mapIndex: this.currentMap.index,
      mapName: this.currentMap.name,
      round: this.round,
      totalRounds: ROUNDS_PER_ANIMAL,
      animalName: this.cage.animal.name,
      animalKind: this.cage.animal.kind,
      isBossLevel: this.cage.animal.isBossLevel,
      bossName: activeBoss ? activeBoss.bossName ?? this.currentMap.bossName : null,
      bossHp: activeBoss ? Math.max(0, activeBoss.hp) : 0,
      bossMaxHp: activeBoss ? activeBoss.maxHp : 0,
      heroId: hero.id,
      heroName: hero.name,
      heroSpecialName: hero.specialName,
      unlockedHeroes: getUnlockedHeroes(this.progress.highestLevel, this.progress.ownedSpecialHeroes),
      waveBanner: this.waveBanner,
      hp: Math.max(0, this.meerkat.hp),
      maxHp: this.meerkat.maxHp,
      shieldCharges: this.meerkat.shieldCharges,
      maxShieldCharges: this.meerkat.maxShieldCharges,
      frenzyTimer: this.meerkat.frenzyTimer,
      activeStatuses: this.buildActiveStatuses(),
      combo: this.combo,
      comboTimerRatio: this.combo > 1 ? clamp(this.comboTimer / this.comboDuration, 0, 1) : 0,
      burrowReadyRatio: clamp(1 - this.meerkat.burrowCooldown / this.meerkat.burrowMaxCooldown, 0, 1),
      kills: this.kills,
      enemiesRemaining: this.enemies.length,
      enemiesTotal: this.enemiesTotalInRound,
      difficulty: 'normal',
      equippedWeapon: this.progress.equippedWeapon,
      equippedShield: this.progress.equippedShield,
      equippedOutfit: getCompatibleOutfitForHero(this.progress.equippedOutfit, hero.id),
      levelRewardBananas: this.levelRewardBananas,
      levelRewardSkinPoints: this.levelRewardSkinPoints,
      lastSavedAnimal: this.lastSavedAnimal,
      justUnlockedMap: this.justUnlockedMap,
      justUnlockedHero: this.justUnlockedHero,
      cutsceneText: this.cutsceneText,
      isClubArena: this.isClubArena,
      clubName: this.clubName,
      gameMode: this.gameMode,
      showdownOpponentName: this.showdownOpponentName,
      showdownMyKos: this.showdownMyKos,
      showdownOppKos: this.showdownOppKos,
      showdownOppHp: this.showdownOpponent?.hp ?? 100,
      showdownOppMaxHp: this.showdownOpponent?.maxHp ?? 100,
      showdownWinner: this.showdownWinner,
      isBotShowdown: this.isBotShowdown,
      showdownBotSkill: this.showdownBotSkill,
      showdownTimeLeftSeconds:
        this.showdownTimeLeftSeconds !== null ? Math.ceil(this.showdownTimeLeftSeconds) : null,
      showdownTargetRounds: this.showdownTargetRounds,
      showdownModifier: this.matchModifier,
      duoPartnerName: this.duoPartnerName,
      duoPartnerHp: this.duoPartnerState?.hp ?? 0,
      duoPartnerMaxHp: this.duoPartnerState?.maxHp ?? 0,
      duoPartnerDown: Boolean(this.duoPartnerState && this.duoPartnerState.hp <= 0),
      survivalSeconds: Math.floor(this.survivalSeconds),
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  // ==================== RENDERING ====================

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeIntensity > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity
      );
    }

    // World camera transform
    ctx.save();
    ctx.translate(-this.camX, -this.camY);

    this.drawBiomeGround(ctx);
    this.drawFootprints(ctx);
    this.drawReindeerTracks(ctx);
    this.drawHazards(ctx);
    this.drawBurrows(ctx);
    this.drawRescueCage(ctx);
    this.drawPickups(ctx);
    this.drawSlashes(ctx);
    this.drawEnemies(ctx);
    this.drawCoopPlayers(ctx);
    if (this.state !== 'GAME_OVER') {
      this.drawPlayer(ctx);
    }
    this.drawProjectiles(ctx);
    this.drawObstacles(ctx);
    this.drawAmbientMotes(ctx);
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    // Subtle arena border line so larger world edges feel tangible
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 68, this.worldW - 20, this.worldH - 78);

    ctx.restore();

    if (this.state === 'PLAYING') {
      this.drawMinimap(ctx);
      if (this.mouseActive && !this.touchInput.active) {
        this.drawAimIndicator(ctx);
      }
    }

    ctx.restore();
  }

  private drawBiomeGround(ctx: CanvasRenderingContext2D): void {
    const map = this.currentMap;
    const grad = ctx.createRadialGradient(
      this.worldW * 0.48,
      this.worldH * 0.48,
      Math.min(this.worldW, this.worldH) * 0.08,
      this.worldW * 0.5,
      this.worldH * 0.5,
      Math.max(this.worldW, this.worldH) * 0.78
    );
    grad.addColorStop(0, map.bgInner);
    grad.addColorStop(0.6, map.bgMid);
    grad.addColorStop(1, map.bgOuter);
    ctx.fillStyle = grad;
    ctx.fillRect(-120, -120, this.worldW + 240, this.worldH + 240);

    ctx.save();
    ctx.strokeStyle = map.stripeColor;
    ctx.lineWidth = map.id === 'desert' ? 4 : 2;
    ctx.lineCap = 'round';
    for (let y = 86; y < this.worldH; y += map.id === 'desert' ? 76 : 86) {
      ctx.beginPath();
      for (let x = -20; x <= this.worldW + 20; x += 48) {
        const wy = y + Math.sin(x * 0.012 + y * 0.03) * (map.id === 'desert' ? 14 : 10);
        if (x === -20) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Rich ground structure: organic dirt/stone patches, pebbles & micro-cracks
    if (this.groundPatches.length > 0) {
      ctx.save();
      for (const p of this.groundPatches) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        if (p.kind === 'patch') {
          ctx.fillStyle = p.shade === 'dark' ? '#1c1208' : '#fff5e0';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'pebble') {
          ctx.fillStyle = p.shade === 'dark' ? '#2c221a' : '#d6cab8';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha * 0.45;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(-p.rx * 0.25, -p.ry * 0.28, p.rx * 0.35, p.ry * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = p.shade === 'dark' ? '#1e140c' : '#efe3cc';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-p.rx * 0.5, 0);
          ctx.quadraticCurveTo(0, p.ry * 0.45, p.rx * 0.5, -p.ry * 0.2);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Lingering & gently disappearing snow patches during Christmas/Winter/Tundra/Mountains
    if (this.snowDrifts.length > 0) {
      ctx.save();
      for (const sd of this.snowDrifts) {
        const wave = Math.sin(this.elapsed * sd.speed + sd.phase);
        // Lingers near full opacity on the ground, then melts/disappears and comes back gently
        const snowAlpha = clamp((wave + 0.38) * 0.92, 0, 0.78);
        if (snowAlpha <= 0.02) continue;
        ctx.save();
        ctx.translate(sd.x, sd.y);
        ctx.rotate(sd.rot);
        ctx.globalAlpha = snowAlpha * 0.32;
        ctx.fillStyle = '#bcd7ec';
        ctx.beginPath();
        ctx.ellipse(2, 3, sd.rx * 1.03, sd.ry * 1.04, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = snowAlpha;
        ctx.fillStyle = '#f1f7fc';
        ctx.beginPath();
        ctx.ellipse(0, 0, sd.rx, sd.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = snowAlpha * 0.85;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-sd.rx * 0.14, -sd.ry * 0.18, sd.rx * 0.62, sd.ry * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    for (const g of this.grassTufts) {
      const sway = Math.sin(this.elapsed * 2 + g.phase) * 0.08;
      const bx = g.bendX ?? 0;
      const by = g.bendY ?? 0;
      const bendRot = bx * 0.55;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(g.scale, g.scale);
      ctx.rotate(g.angle + sway + bendRot * 0.25);

      if (map.id === 'tundra') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(bx * 2.5, by * 1.6, 8, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (map.id === 'desert') {
        ctx.fillStyle = 'rgba(130, 86, 38, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.arc(6, 3, 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (map.id === 'jungle') {
        ctx.strokeStyle = map.sceneryAccent;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        [-6, 0, 6].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.quadraticCurveTo(ox * 1.4 + bx * 6, -4 + by * 3.5, ox * 1.9 + bx * 12, -10 + by * 7.5);
          ctx.stroke();
        });
      } else if (map.id === 'swamp') {
        ctx.fillStyle = '#4B7D3B';
        ctx.beginPath();
        ctx.arc(bx * 3, by * 2, 8, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(bx * 3, by * 2);
        ctx.closePath();
        ctx.fill();
      } else if (map.id === 'volcano') {
        ctx.strokeStyle = 'rgba(242, 100, 36, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, 2);
        ctx.lineTo(-1, -3);
        ctx.lineTo(7, 3);
        ctx.stroke();
      } else if (map.id === 'ocean') {
        ctx.strokeStyle = 'rgba(180, 248, 255, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bx * 3, by * 2, 6, 0.2, Math.PI - 0.2);
        ctx.stroke();
      } else if (map.id === 'bamboo') {
        ctx.fillStyle = '#4A7D3B';
        ctx.beginPath();
        ctx.ellipse(-3 + bx * 5, by * 3.5, 6, 2.2, -0.5 + bendRot * 0.4, 0, Math.PI * 2);
        ctx.ellipse(4 + bx * 5, 2 + by * 3.5, 5, 2.0, 0.4 + bendRot * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (map.id === 'nightwood') {
        ctx.fillStyle = 'rgba(180, 200, 255, 0.42)';
        ctx.beginPath();
        ctx.arc(bx * 3, by * 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (map.id === 'crystal') {
        ctx.fillStyle = 'rgba(124, 232, 255, 0.45)';
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(4.5, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-4.5, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = map.sceneryAccent;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        [-5, 0, 5].forEach((ox, idx) => {
          ctx.beginPath();
          ctx.moveTo(ox * 0.5, 4);
          ctx.quadraticCurveTo(ox * 1.1 + bx * 6, -3 + by * 3.5, ox * 1.6 + bx * 11, (idx === 1 ? -11 : -8) + by * 7);
          ctx.stroke();
        });
      }
      ctx.restore();
    }
  }

  private drawHazards(ctx: CanvasRenderingContext2D): void {
    for (const h of this.hazards) {
      const fade = clamp(h.life / Math.min(1.5, h.maxLife), 0, 1);
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalAlpha = fade;
      if (h.kind === 'mud') {
        ctx.fillStyle = 'rgba(74, 48, 26, 0.72)';
        ctx.strokeStyle = 'rgba(42, 26, 12, 0.6)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.radius, h.radius * 0.78, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(110, 78, 46, 0.45)';
        const pulse = Math.sin(this.elapsed * 4 + h.id) * 3;
        ctx.beginPath();
        ctx.arc(-h.radius * 0.25, -h.radius * 0.1, 6 + pulse * 0.3, 0, Math.PI * 2);
        ctx.arc(h.radius * 0.28, h.radius * 0.16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'lava') {
        ctx.fillStyle = 'rgba(242, 86, 24, 0.78)';
        ctx.strokeStyle = 'rgba(255, 198, 70, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.radius, h.radius * 0.78, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 224, 102, 0.65)';
        const glow = 0.55 + Math.sin(this.elapsed * 5 + h.id) * 0.12;
        ctx.beginPath();
        ctx.ellipse(0, 0, h.radius * glow, h.radius * 0.44 * glow, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(122, 214, 72, 0.36)';
        ctx.strokeStyle = 'rgba(164, 240, 108, 0.52)';
        ctx.lineWidth = 2;
        const wob = Math.sin(this.elapsed * 3.5 + h.id) * 4;
        ctx.beginPath();
        ctx.arc(-wob * 0.4, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(195, 255, 140, 0.32)';
        ctx.beginPath();
        ctx.arc(wob * 0.6, -6, h.radius * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawAmbientMotes(ctx: CanvasRenderingContext2D): void {
    const mapId = this.currentMap.id;
    ctx.save();
    for (const m of this.motes) {
      ctx.globalAlpha = m.alpha;
      if (mapId === 'tundra') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (mapId === 'jungle' || mapId === 'swamp') {
        ctx.fillStyle = mapId === 'swamp' ? '#9FE870' : m.phase > Math.PI ? '#B8FF9E' : '#FFE880';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 0.78, 0, Math.PI * 2);
        ctx.fill();
      } else if (mapId === 'volcano') {
        ctx.fillStyle = m.phase > Math.PI ? '#FF7A26' : '#FFD54F';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (mapId === 'desert') {
        ctx.fillStyle = '#FFE4A8';
        ctx.fillRect(m.x, m.y, m.size * 2.2, 1.5);
      } else if (mapId === 'crystal') {
        ctx.fillStyle = m.phase > Math.PI ? '#7CE8FF' : '#E0B8FF';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y - m.size);
        ctx.lineTo(m.x + m.size * 0.7, m.y);
        ctx.lineTo(m.x, m.y + m.size);
        ctx.lineTo(m.x - m.size * 0.7, m.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFF3D4';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawRescueCage(ctx: CanvasRenderingContext2D): void {
    if (
      this.gameMode === 'survival' ||
      this.gameMode === 'duo_survivor' ||
      this.gameMode === 'showdown'
    )
      return;
    const c = this.cage;
    ctx.save();
    ctx.translate(c.x, c.y);

    ctx.fillStyle = c.unlocked
      ? 'rgba(132, 227, 176, 0.28)'
      : c.animal.isBossLevel
      ? 'rgba(201, 66, 43, 0.22)'
      : 'rgba(42, 24, 10, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 6, c.radius + 14, c.radius + 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.dropY < -4) {
      const ratio = clamp(1 + c.dropY / 280, 0.25, 1);
      ctx.fillStyle = `rgba(34, 18, 8, ${0.42 * ratio})`;
      ctx.beginPath();
      ctx.ellipse(0, 8, c.radius * ratio, c.radius * 0.58 * ratio, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (c.cageDropped || c.unlocked) {
      ctx.fillStyle = '#8A5B34';
      ctx.strokeStyle = '#4A2E16';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 8, c.radius, c.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(c.animalRunX, -4 + c.animalRunY);
    const drawScale = c.animal.scale * 0.88;
    ctx.scale(drawScale, drawScale);
    drawRescueAnimal(ctx, c.animal.kind, this.elapsed, c.unlocked || !c.cageDropped);
    ctx.restore();

    if (c.showExclamation > 0) {
      ctx.save();
      ctx.translate(0, -c.radius - 28);
      ctx.fillStyle = '#C9422B';
      ctx.font = '800 32px "Fraunces", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }

    if (!c.unlocked) {
      const wobX = c.wobble > 0 ? Math.sin(this.elapsed * 42) * c.wobble * 5 : 0;
      ctx.save();
      ctx.translate(wobX, c.dropY);

      ctx.strokeStyle = c.animal.isBossLevel ? '#332A24' : '#4E3119';
      ctx.lineWidth = 3.2;
      const bars = c.barsRemaining;
      for (let i = 0; i < bars; i++) {
        const bx = bars === 1 ? 0 : -c.radius * 0.72 + (i / (bars - 1)) * (c.radius * 1.44);
        ctx.beginPath();
        ctx.moveTo(bx, -c.radius * 0.74);
        ctx.lineTo(bx, c.radius * 0.56);
        ctx.stroke();
      }
      ctx.strokeStyle = c.animal.isBossLevel ? '#E8A327' : '#5C3A1E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -c.radius * 0.74, c.radius * 0.96, c.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#E8A327';
      ctx.strokeStyle = '#5C3A06';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-7, c.radius * 0.38, 14, 12, 3);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    if (this.state === 'PLAYING') {
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const label = c.animal.isBossLevel ? `★ ${c.animal.name}` : c.animal.name;
      ctx.fillStyle = 'rgba(28, 16, 8, 0.8)';
      ctx.fillText(label, 1, c.radius * 0.78 + 7);
      ctx.fillStyle = c.animal.isBossLevel ? '#FFE14D' : '#FFF8EB';
      ctx.fillText(label, 0, c.radius * 0.78 + 6);

      for (let r = 1; r <= ROUNDS_PER_ANIMAL; r++) {
        const px = (r - 2) * 14;
        const py = c.radius * 0.78 + 27;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        if (r < this.round) ctx.fillStyle = '#84E3B0';
        else if (r === this.round) ctx.fillStyle = '#F2B84B';
        else ctx.fillStyle = 'rgba(255, 248, 235, 0.28)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 22, 10, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawBurrows(ctx: CanvasRenderingContext2D): void {
    const map = this.currentMap;
    for (const o of this.obstacles) {
      if (o.kind !== 'burrow') continue;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.fillStyle = map.burrowOuter;
      ctx.beginPath();
      ctx.ellipse(0, 2, o.radius + 18, o.radius + 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = map.burrowRim;
      ctx.beginPath();
      ctx.ellipse(0, 0, o.radius + 8, o.radius + 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2A1D14';
      ctx.beginPath();
      ctx.ellipse(0, 1, o.radius * 0.58, o.radius * 0.36, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#140D08';
      ctx.beginPath();
      ctx.ellipse(0, 2, o.radius * 0.4, o.radius * 0.24, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawObstacles(ctx: CanvasRenderingContext2D): void {
    const mapId = this.currentMap.id;
    for (const o of this.obstacles) {
      if (o.kind === 'burrow') continue;
      ctx.save();
      ctx.translate(o.x, o.y);

      if (o.kind === 'rock') {
        ctx.fillStyle = 'rgba(26, 18, 12, 0.26)';
        ctx.beginPath();
        ctx.ellipse(5, 7, o.radius, o.radius * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle =
          mapId === 'tundra'
            ? '#8FC2DB'
            : mapId === 'mountains'
            ? '#646B70'
            : mapId === 'jungle'
            ? '#5E6E5E'
            : mapId === 'swamp'
            ? '#546148'
            : mapId === 'volcano'
            ? '#2E2220'
            : mapId === 'crystal'
            ? '#325175'
            : '#9D623C';
        ctx.strokeStyle =
          mapId === 'tundra'
            ? '#497E99'
            : mapId === 'mountains'
            ? '#3B4044'
            : mapId === 'volcano'
            ? '#D95A24'
            : mapId === 'crystal'
            ? '#7CE8FF'
            : '#4D3220';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = o.radius * (0.86 + Math.sin(i * 2.4 + o.seed) * 0.14);
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = mapId === 'tundra' ? 'rgba(255,255,255,0.55)' : 'rgba(255,230,200,0.25)';
        ctx.beginPath();
        ctx.ellipse(-o.radius * 0.22, -o.radius * 0.22, o.radius * 0.45, o.radius * 0.3, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const cr = o.canopyRadius ?? o.radius * 2;
        if (mapId === 'desert') {
          // Prickly desert saguaro cactus!
          ctx.fillStyle = 'rgba(54, 34, 14, 0.22)';
          ctx.beginPath();
          ctx.ellipse(8, 12, o.radius * 1.1, o.radius * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4B7D46';
          ctx.strokeStyle = '#2B4A28';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, o.radius * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(-o.radius * 0.62, -6, 9, 14, -0.4, 0, Math.PI * 2);
          ctx.ellipse(o.radius * 0.6, 6, 8, 12, 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (mapId === 'tundra' || mapId === 'mountains') {
          // Snowy conifer pine
          ctx.fillStyle = 'rgba(26, 38, 46, 0.22)';
          ctx.beginPath();
          ctx.ellipse(10, 14, cr * 0.85, cr * 0.68, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mapId === 'tundra' ? '#2F5E5B' : '#2D4F3B';
          ctx.beginPath();
          ctx.arc(0, 0, cr * 0.68, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mapId === 'tundra' ? '#EEF7FC' : '#4E7559';
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2 + o.seed;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * cr * 0.34, Math.sin(a) * cr * 0.34, cr * 0.32, cr * 0.22, a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = mapId === 'tundra' ? '#FFFFFF' : '#7AA384';
          ctx.beginPath();
          ctx.arc(0, 0, cr * 0.28, 0, Math.PI * 2);
          ctx.fill();
        } else if (mapId === 'volcano') {
          // Charred obsidian spire with glowing crack
          ctx.fillStyle = 'rgba(18, 8, 6, 0.35)';
          ctx.beginPath();
          ctx.ellipse(8, 12, o.radius * 1.15, o.radius * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2B201E';
          ctx.strokeStyle = '#140E0D';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + o.seed;
            const r = o.radius * (i % 2 === 0 ? 1.15 : 0.72);
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#F26424';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-6, -8);
          ctx.lineTo(2, 0);
          ctx.lineTo(-2, 10);
          ctx.stroke();
        } else if (mapId === 'crystal') {
          // Glowing crystalline cluster spire
          const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, o.radius * 1.9);
          halo.addColorStop(0, 'rgba(124, 232, 255, 0.28)');
          halo.addColorStop(1, 'rgba(124, 232, 255, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, o.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(12, 18, 34, 0.35)';
          ctx.beginPath();
          ctx.ellipse(6, 10, o.radius * 1.05, o.radius * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          for (let c = 0; c < 4; c++) {
            ctx.save();
            ctx.rotate(o.seed + c * 1.55);
            const cg = ctx.createLinearGradient(-8, -o.radius, 8, o.radius);
            cg.addColorStop(0, '#E8FBFF');
            cg.addColorStop(0.45, '#59D6F5');
            cg.addColorStop(1, '#2D598C');
            ctx.fillStyle = cg;
            ctx.strokeStyle = '#182C4A';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, -o.radius * (c % 2 === 0 ? 1.18 : 0.9));
            ctx.lineTo(o.radius * 0.44, -2);
            ctx.lineTo(o.radius * 0.16, o.radius * 0.55);
            ctx.lineTo(-o.radius * 0.36, o.radius * 0.4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else {
          // Savanna acacia, jungle palm, or mossy swamp cypress canopy
          ctx.fillStyle = 'rgba(26, 30, 14, 0.24)';
          ctx.beginPath();
          ctx.ellipse(12, 16, cr * 0.92, cr * 0.72, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mapId === 'swamp' ? '#423626' : '#5B3A23';
          ctx.beginPath();
          ctx.arc(0, 0, o.radius * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mapId === 'jungle' ? '#1E5E30' : mapId === 'swamp' ? '#364F29' : '#4F6A34';
          ctx.beginPath();
          ctx.ellipse(0, -4, cr * 0.88, cr * 0.68, -0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = mapId === 'jungle' ? '#36874A' : mapId === 'swamp' ? '#56753B' : '#6B8842';
          ctx.beginPath();
          ctx.ellipse(-10, -8, cr * 0.56, cr * 0.44, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle =
            mapId === 'jungle'
              ? 'rgba(130, 224, 128, 0.42)'
              : mapId === 'swamp'
              ? 'rgba(155, 212, 110, 0.32)'
              : 'rgba(182, 206, 114, 0.42)';
          ctx.beginPath();
          ctx.ellipse(-16, -12, cr * 0.32, cr * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  private drawSingleBanana(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, sc: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#FFE14D';
    ctx.strokeStyle = '#8F620A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-2, 10, 11, 2);
    ctx.quadraticCurveTo(0, 3, -7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5C3A16';
    ctx.fillRect(-11, -7, 3, 3.5);
    ctx.restore();
  }

  private drawPickups(ctx: CanvasRenderingContext2D): void {
    for (const p of this.pickups) {
      const bob = Math.sin(p.bobPhase) * 2.5;
      ctx.save();
      ctx.translate(p.x, p.y + bob);

      if (p.kind === 'banana') {
        ctx.fillStyle = 'rgba(42, 24, 10, 0.25)';
        ctx.beginPath();
        ctx.ellipse(1, 6, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        this.drawSingleBanana(ctx, 0, 0, -0.25 + Math.sin(p.bobPhase * 0.7) * 0.12, 1.08);
      } else if (p.kind === 'banana_bunch') {
        ctx.strokeStyle = 'rgba(255, 225, 77, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 16 + Math.sin(p.bobPhase * 1.4) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(42, 24, 10, 0.28)';
        ctx.beginPath();
        ctx.ellipse(1, 8, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        this.drawSingleBanana(ctx, -4, 1, -0.5, 0.95);
        this.drawSingleBanana(ctx, 4, 1, 0.15, 0.95);
        this.drawSingleBanana(ctx, 0, -3, -0.15, 1.0);
      } else if (p.kind === 'chili') {
        ctx.rotate(-0.4);
        ctx.fillStyle = '#D93B2B';
        ctx.beginPath();
        ctx.ellipse(0, 1, 10, 5.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4B7D3B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-9, -3);
        ctx.lineTo(-14, -7);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#D9462F';
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.bezierCurveTo(-12, 0, -11, -10, -4, -9);
        ctx.bezierCurveTo(-1, -9, 0, -5, 0, -5);
        ctx.bezierCurveTo(0, -5, 1, -9, 4, -9);
        ctx.bezierCurveTo(11, -10, 12, 0, 0, 8);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D): void {
    for (const s of this.slashes) {
      const t = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = t * 0.92;
      ctx.strokeStyle = s.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = (s.isSweep ? 16 : 11) * t;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.94 + (1 - t) * 0.08), -s.arc * 0.5, s.arc * 0.5);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3 * t;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.88, -s.arc * 0.36, s.arc * 0.36);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const m = this.meerkat;
    const hero = this.getActiveHero();
    const weapon = getWeaponById(this.progress.equippedWeapon);
    const shield = getShieldById(this.progress.equippedShield);

    ctx.save();
    ctx.translate(m.x, m.y);

    if (m.burrowTimer > 0 && m.specialKind === 'burrow') {
      ctx.rotate(Math.atan2(m.burrowDirY, m.burrowDirX));
      ctx.fillStyle = '#6E4222';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B87F46';
      ctx.beginPath();
      ctx.ellipse(-4, 0, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8C594';
      ctx.beginPath();
      ctx.arc(10, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (m.burrowTimer > 0 && m.specialKind === 'swoop') {
      ctx.scale(1.32, 1.32);
    }

    if (m.invulnTimer > 0 && Math.floor(m.invulnTimer * 14) % 2 === 0 && m.swapFlash <= 0) {
      ctx.globalAlpha = 0.5;
    }

    if (m.shieldCharges > 0) {
      ctx.strokeStyle = shield.color;
      ctx.globalAlpha *= 0.85;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius + 9 + Math.sin(this.elapsed * 5) * 1.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (m.frenzyTimer > 0) {
      ctx.strokeStyle = 'rgba(232, 74, 47, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius + 13 + Math.sin(this.elapsed * 14) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(m.angle);
    drawHeroTopDown(
      ctx,
      hero.id,
      getCompatibleOutfitForHero(this.progress.equippedOutfit, this.getActiveHero().id),
      weapon,
      shield,
      m.shieldCharges > 0,
      m.walkPhase,
      m.tailWag,
      m.attackAnimTimer,
      m.attackSwingDir
    );

    ctx.restore();

    // Unrotated status effect visuals above hero
    if (m.dizzyTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const a = this.elapsed * 5.2 + (i / 3) * Math.PI * 2;
        ctx.save();
        ctx.translate(m.x + Math.cos(a) * 16, m.y - m.radius - 10 + Math.sin(a) * 6);
        ctx.fillStyle = '#FFE14D';
        this.traceStar(ctx, 0, 0, 5, 4.5, 2.2);
        ctx.fill();
        ctx.restore();
      }
    }
    if (m.exhaustedTimer > 0) {
      ctx.save();
      ctx.translate(m.x + 14, m.y - m.radius - 4 + Math.sin(this.elapsed * 9) * 3);
      ctx.fillStyle = '#9BD8F5';
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (m.poisonTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(142, 232, 92, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (m.burnTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 122, 38, 0.8)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D): void {
    for (const e of this.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);

      const isBig = e.kind === 'boss' || e.kind === 'brute';

      if (e.windupTimer > 0) {
        const progress = 1 - e.windupTimer / e.windupMax;
        if (e.kind === 'hunter') {
          ctx.save();
          ctx.rotate(e.angle);
          ctx.strokeStyle = `rgba(217, 70, 47, ${0.3 + progress * 0.6})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(360, 0);
          ctx.stroke();
          ctx.restore();
        } else if (isBig) {
          const sr = e.isMegaBoss ? 116 : e.kind === 'boss' ? 96 : 74;
          ctx.strokeStyle = e.isMegaBoss
            ? `rgba(255, 213, 79, ${0.4 + progress * 0.5})`
            : `rgba(217, 70, 47, ${0.35 + progress * 0.5})`;
          ctx.fillStyle = e.isMegaBoss
            ? `rgba(255, 190, 50, ${0.08 + progress * 0.16})`
            : `rgba(217, 70, 47, ${0.08 + progress * 0.16})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (e.kind === 'catcher') {
          ctx.save();
          ctx.rotate(e.angle);
          ctx.strokeStyle = `rgba(232, 163, 39, ${0.4 + progress * 0.5})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 62 + e.radius * 0.4, -0.85, 0.85);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (e.hp < e.maxHp && !e.isMegaBoss) {
        const bw = isBig ? 46 : 28;
        const bh = isBig ? 5 : 4;
        const ratio = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(30, 16, 10, 0.62)';
        ctx.fillRect(-bw / 2, -e.radius - 14, bw, bh);
        ctx.fillStyle = '#E85A42';
        ctx.fillRect(-bw / 2, -e.radius - 14, bw * ratio, bh);
      }

      ctx.rotate(e.angle);
      const swing = Math.sin(e.walkPhase) * 4.5;
      const stride = Math.cos(e.walkPhase) * 3.5;

      // Grounded radial contact shadow
      const shGrad = ctx.createRadialGradient(2, 4, e.radius * 0.15, 2, 4, e.radius * 1.28);
      shGrad.addColorStop(0, 'rgba(18, 11, 5, 0.44)');
      shGrad.addColorStop(1, 'rgba(18, 11, 5, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(2, 5, e.radius * 1.05, e.radius * 1.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stepping dark leather boots beneath torso
      ctx.fillStyle = '#2B201A';
      ctx.beginPath();
      ctx.ellipse(2 + stride, -e.radius * 0.46, isBig ? 6.5 : 4.8, isBig ? 4.4 : 3.2, 0.1, 0, Math.PI * 2);
      ctx.ellipse(2 - stride, e.radius * 0.46, isBig ? 6.5 : 4.8, isBig ? 4.4 : 3.2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Mega-boss royal cape with cloth folds & gold trim
      if (e.isMegaBoss) {
        const capeG = ctx.createLinearGradient(4, 0, -e.radius * 1.6, 0);
        capeG.addColorStop(0, '#B82828');
        capeG.addColorStop(1, '#5E0E0E');
        ctx.fillStyle = capeG;
        ctx.strokeStyle = '#FFD54F';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(4, -e.radius * 0.88);
        ctx.quadraticCurveTo(-e.radius * 0.9, -e.radius * 1.22, -e.radius * 1.52, -e.radius * 1.06);
        ctx.quadraticCurveTo(-e.radius * 1.28, 0, -e.radius * 1.48, e.radius * 1.08);
        ctx.quadraticCurveTo(-e.radius * 0.9, e.radius * 1.2, 4, e.radius * 0.88);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1.4;
        [-0.38, 0.38].forEach((f) => {
          ctx.beginPath();
          ctx.moveTo(-2, e.radius * f);
          ctx.lineTo(-e.radius * 1.28, e.radius * f * 1.45);
          ctx.stroke();
        });
      }

      // Detailed weapons & props
      if (e.kind === 'catcher') {
        ctx.strokeStyle = '#5C3B1E';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(4, 10);
        ctx.lineTo(29, 12);
        ctx.stroke();
        ctx.strokeStyle = '#D9D2C5';
        ctx.lineWidth = 2.2;
        ctx.fillStyle = 'rgba(255,255,255,0.26)';
        ctx.beginPath();
        ctx.arc(33, 12, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Net webbing lines
        ctx.strokeStyle = 'rgba(80, 62, 45, 0.38)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(26, 7);
        ctx.lineTo(40, 17);
        ctx.moveTo(26, 17);
        ctx.lineTo(40, 7);
        ctx.stroke();
      } else if (e.kind === 'hunter') {
        const woodG = ctx.createLinearGradient(5, 4, 22, 10);
        woodG.addColorStop(0, '#5E3D23');
        woodG.addColorStop(1, '#2D1D11');
        ctx.fillStyle = woodG;
        ctx.fillRect(4, 4.5, 19, 5);
        ctx.fillStyle = '#242A30';
        ctx.fillRect(19, 5.2, 10, 3.6);
        ctx.fillStyle = '#738291';
        ctx.fillRect(20, 5.8, 8, 1);
      } else if (e.kind === 'brute') {
        ctx.fillStyle = '#4E3B2C';
        ctx.fillRect(5, 10.5, 22, 5.5);
        const steelG = ctx.createLinearGradient(19, 4, 29, 24);
        steelG.addColorStop(0, '#CFD9E0');
        steelG.addColorStop(0.5, '#7E8D99');
        steelG.addColorStop(1, '#3B454E');
        ctx.fillStyle = steelG;
        ctx.strokeStyle = '#1E252B';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(20, 4, 8, 19, 2);
        ctx.fill();
        ctx.stroke();
      } else if (e.kind === 'boss') {
        ctx.fillStyle = '#4F311B';
        ctx.fillRect(6, 13, 30, 6);
        const headG = ctx.createLinearGradient(28, 4, 44, 30);
        if (e.isMegaBoss) {
          headG.addColorStop(0, '#FFF1A8');
          headG.addColorStop(0.55, '#EAB308');
          headG.addColorStop(1, '#784A04');
        } else {
          headG.addColorStop(0, '#A8744B');
          headG.addColorStop(1, '#4C3019');
        }
        ctx.fillStyle = headG;
        ctx.strokeStyle = '#2A180B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(28, 5, 14, 24, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Articulated sleeves & realistic hands
      const handR = isBig ? 6.2 : 4.3;
      const sleeveLen = e.radius * 0.72;
      ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.shirtColor;
      ctx.strokeStyle = 'rgba(26, 16, 10, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(2 + swing * 0.55, -sleeveLen, isBig ? 8 : 5.8, isBig ? 5.5 : 4.2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(2 - swing * 0.55, sleeveLen, isBig ? 8 : 5.8, isBig ? 5.5 : 4.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.skinColor;
      ctx.beginPath();
      ctx.arc(5 + swing, -e.radius * 0.88, handR, 0, Math.PI * 2);
      ctx.arc(5 - swing, e.radius * 0.88, handR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shaded torso/shoulders with shirt gradient & collar
      const shirtG = ctx.createRadialGradient(-4, -3, 2, -2, 0, e.radius * 1.05);
      shirtG.addColorStop(0, e.hitFlash > 0 ? '#FFFFFF' : e.shirtColor);
      shirtG.addColorStop(1, e.hitFlash > 0 ? '#FFFFFF' : 'rgba(24, 16, 12, 0.88)');
      ctx.fillStyle = shirtG;
      ctx.strokeStyle = '#2A1B12';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(-2, 0, e.radius * 0.66, e.radius * 0.98, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Shoulder seam / vest highlight
      if (e.hitFlash <= 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.ellipse(-3, -e.radius * 0.42, e.radius * 0.34, e.radius * 0.26, 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Backpack / belt strap for catchers & hunters
        if (e.kind === 'catcher' || e.kind === 'hunter') {
          ctx.fillStyle = '#4A3320';
          ctx.strokeStyle = '#24160B';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(-e.radius * 0.72, -e.radius * 0.56, e.radius * 0.42, e.radius * 1.12, 4);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Ears & shaded head
      const headR = e.radius * 0.58;
      if (e.hitFlash <= 0) {
        ctx.fillStyle = e.skinColor;
        ctx.beginPath();
        ctx.arc(1.5, -headR * 0.95, headR * 0.26, 0, Math.PI * 2);
        ctx.arc(1.5, headR * 0.95, headR * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
      const skinG = ctx.createRadialGradient(4.5, -2.5, 1.5, 2, 0, headR * 1.1);
      skinG.addColorStop(0, e.hitFlash > 0 ? '#FFFFFF' : e.skinColor);
      skinG.addColorStop(1, e.hitFlash > 0 ? '#FFFFFF' : 'rgba(62, 34, 18, 0.85)');
      ctx.fillStyle = skinG;
      ctx.strokeStyle = '#2A1B12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(2.2, 0, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes, nose tip & expression facing forward
      if (e.hitFlash <= 0) {
        ctx.fillStyle = '#1E1410';
        ctx.beginPath();
        ctx.arc(2.2 + headR * 0.52, -headR * 0.34, Math.max(1.4, headR * 0.13), 0, Math.PI * 2);
        ctx.arc(2.2 + headR * 0.52, headR * 0.34, Math.max(1.4, headR * 0.13), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(2.2 + headR * 0.72, 0, Math.max(1.8, headR * 0.17), 0, Math.PI * 2);
        ctx.fill();
        if (e.kind === 'hunter') {
          // Tactical sunglasses
          ctx.fillStyle = '#19222B';
          ctx.fillRect(2.2 + headR * 0.42, -headR * 0.56, 3.4, headR * 0.46);
          ctx.fillRect(2.2 + headR * 0.42, headR * 0.1, 3.4, headR * 0.46);
        }
      }

      if (e.hasHat && e.hitFlash <= 0) {
        if (e.isMegaBoss) {
          const crownG = ctx.createRadialGradient(4, -3, 1, 2, 0, headR * 1.1);
          crownG.addColorStop(0, '#FFF1A8');
          crownG.addColorStop(0.55, '#F5B800');
          crownG.addColorStop(1, '#8C5806');
          ctx.fillStyle = crownG;
          ctx.strokeStyle = '#613B04';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(2, 0, headR * 0.96, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#C9422B';
          ctx.beginPath();
          ctx.arc(2, 0, headR * 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.kind === 'boss') {
          const capG = ctx.createLinearGradient(-4, -headR, 6, headR);
          capG.addColorStop(0, '#E0553F');
          capG.addColorStop(1, '#8F1E10');
          ctx.fillStyle = capG;
          ctx.beginPath();
          ctx.arc(0.5, 0, headR * 1.02, Math.PI * 0.48, Math.PI * 1.52);
          ctx.fill();
          ctx.fillStyle = '#2B1E18';
          ctx.beginPath();
          ctx.roundRect(headR * 0.72, -headR * 0.58, 6, headR * 1.16, 2);
          ctx.fill();
        } else if (e.kind === 'brute') {
          const helmG = ctx.createRadialGradient(4, -3, 1, 1, 0, headR * 1.15);
          helmG.addColorStop(0, '#9FB0BD');
          helmG.addColorStop(1, '#3B4852');
          ctx.fillStyle = helmG;
          ctx.strokeStyle = '#1E252B';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(1, 0, headR * 1.02, Math.PI * 0.36, Math.PI * 1.64);
          ctx.fill();
          ctx.stroke();
        } else {
          // Safari / sun hat with rim highlight & ribbon band
          const hatG = ctx.createRadialGradient(0, -3, 2, 1, 0, e.radius * 0.92);
          hatG.addColorStop(0, '#FFFFFF');
          hatG.addColorStop(0.28, e.hatColor);
          hatG.addColorStop(1, 'rgba(62, 42, 24, 0.92)');
          ctx.fillStyle = hatG;
          ctx.strokeStyle = '#3B2C1D';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(1.5, 0, e.radius * 0.84, e.radius * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = e.kind === 'hunter' ? '#2E261C' : '#B83A26';
          ctx.beginPath();
          ctx.ellipse(1.5, 0, e.radius * 0.48, e.radius * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = e.hatColor;
          ctx.beginPath();
          ctx.ellipse(1.5, 0, e.radius * 0.38, e.radius * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.hitFlash <= 0) {
        ctx.fillStyle = e.hairColor;
        ctx.beginPath();
        ctx.arc(-0.5, 0, headR * 0.88, Math.PI * 0.45, Math.PI * 1.55);
        ctx.fill();
      }

      // Ice block overlay when frozen by IJsbeer!
      if (e.frozenTimer > 0) {
        ctx.fillStyle = 'rgba(130, 220, 255, 0.52)';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-e.radius * 0.9, -e.radius * 0.9, e.radius * 1.8, e.radius * 1.8, 5);
        ctx.fill();
        ctx.stroke();
      } else if (e.burnTimer > 0) {
        ctx.strokeStyle = 'rgba(255, 122, 38, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.poisonTimer > 0) {
        ctx.strokeStyle = 'rgba(142, 232, 92, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      if (p.kind === 'sand' || p.kind === 'wind') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-3, 0, p.radius + 3, -0.9, 0.9);
        ctx.stroke();
      } else if (p.kind === 'fire_breath') {
        ctx.fillStyle = 'rgba(255, 122, 38, 0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(2, 0, p.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'water_wave') {
        ctx.strokeStyle = '#56E0F5';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-4, 0, p.radius + 4, -1.0, 1.0);
        ctx.stroke();
        ctx.strokeStyle = '#D9FCFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-1, 0, p.radius + 2, -0.7, 0.7);
        ctx.stroke();
      } else if (p.kind === 'moon_shard' || p.kind === 'crystal_shard') {
        ctx.fillStyle = p.kind === 'crystal_shard' ? '#7CE8FF' : '#B5C4FF';
        ctx.strokeStyle = p.kind === 'crystal_shard' ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-6, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle =
          p.kind === 'poison_dart'
            ? 'rgba(142, 232, 92, 0.42)'
            : p.kind === 'fire_dart'
            ? 'rgba(255, 122, 38, 0.48)'
            : 'rgba(232, 90, 66, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2B1E14';
        ctx.fillRect(-8, -2.5, 14, 5);
        ctx.fillStyle = p.color;
        ctx.fillRect(-11, -3.5, 5, 7);
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.particles) {
      const t = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = pt.alpha * t;

      if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3 * t + 1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'wood_bar') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-2.5, -pt.radius, 5, pt.radius * 2);
      } else if (pt.kind === 'lock') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#5C3A06';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-7, -6, 14, 12, 3);
        ctx.fill();
        ctx.stroke();
      } else if (pt.kind === 'star') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        this.traceStar(ctx, 0, 0, 5, pt.radius, pt.radius * 0.45);
        ctx.fill();
      } else if (pt.kind === 'heart') {
        ctx.translate(pt.x, pt.y);
        const sc = pt.radius / 8;
        ctx.scale(sc, sc);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-9, 0, -9, -8, -3, -7);
        ctx.bezierCurveTo(0, -7, 0, -3, 0, -3);
        ctx.bezierCurveTo(0, -3, 0, -7, 3, -7);
        ctx.bezierCurveTo(9, -8, 9, 0, 0, 6);
        ctx.fill();
      } else if (pt.kind === 'hat') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#3B2820';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.radius * 1.15, pt.radius * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private traceStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number
  ): void {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.font = `700 ${Math.round(14 * t.scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(42, 22, 10, 0.72)';
      ctx.fillText(t.text, t.x + 1, t.y + 1.5);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  private drawMinimap(ctx: CanvasRenderingContext2D): void {
    const mw = this.width < 640 ? 96 : 122;
    const mh = Math.round(mw * (this.worldH / this.worldW));
    const mx = this.width - mw - 14;
    const my = this.width < 640 ? 64 : this.height - mh - 18;
    const sx = mw / this.worldW;
    const sy = mh / this.worldH;

    ctx.save();
    ctx.translate(mx, my);
    ctx.fillStyle = 'rgba(24, 15, 9, 0.62)';
    ctx.strokeStyle = 'rgba(242, 184, 75, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, mw, mh, 10);
    ctx.fill();
    ctx.stroke();

    // Viewport frame
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      clamp(this.camX * sx, 0, mw),
      clamp(this.camY * sy, 0, mh),
      Math.min(mw, this.width * sx),
      Math.min(mh, this.height * sy)
    );

    // Cage marker
    ctx.fillStyle = this.cage.unlocked ? '#84E3B0' : '#FFE066';
    ctx.beginPath();
    ctx.arc(this.cage.x * sx, this.cage.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Enemy dots
    for (const e of this.enemies) {
      ctx.fillStyle = e.isMegaBoss ? '#FFD54F' : e.kind === 'boss' ? '#FF8A38' : '#E85A42';
      ctx.beginPath();
      ctx.arc(e.x * sx, e.y * sy, e.isMegaBoss ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Co-op clubmate dots (real synced players only)
    for (const mate of this.coopPlayers) {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(mate.x * sx, mate.y * sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player dot
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(this.meerkat.x * sx, this.meerkat.y * sy, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawCoopPlayers(ctx: CanvasRenderingContext2D): void {
    const bareWeapon = getWeaponById('claws');
    const noShield = getShieldById('none');

    // Render real remote 1v1 Showdown opponent (never a fake AI bot)
    if (this.gameMode === 'showdown' && this.showdownOpponent && this.showdownOpponent.hp > 0) {
      const opp = this.showdownOpponent;
      ctx.save();
      ctx.translate(opp.x, opp.y);

      ctx.strokeStyle = this.showdownBotHitFlash > 0
        ? '#FEF08A'
        : opp.attacking
        ? '#FB923C'
        : 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = opp.attacking || this.showdownBotHitFlash > 0 ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, opp.attacking ? 34 : 24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.rotate(opp.angle);
      drawHeroTopDown(
        ctx,
        opp.heroId,
        opp.outfitId,
        bareWeapon,
        noShield,
        false,
        this.elapsed * 9,
        this.elapsed * 5,
        opp.attacking ? 0.14 : 0,
        1
      );
      ctx.restore();

      // HP bar + name tag
      ctx.fillStyle = 'rgba(15, 10, 8, 0.82)';
      ctx.fillRect(-26, -42, 52, 6);
      const hpRatio = Math.max(0, Math.min(1, opp.hp / Math.max(1, opp.maxHp)));
      ctx.fillStyle = this.isBotShowdown ? '#F97316' : '#EF4444';
      ctx.fillRect(-25, -41, 50 * hpRatio, 4);

      if (this.isBotShowdown) {
        ctx.fillStyle = 'rgba(234, 88, 12, 0.9)';
        ctx.beginPath();
        ctx.roundRect(-22, -62, 44, 17, 5);
        ctx.fill();
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('BOT', 0, -49.5);
      } else {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FECACA';
        ctx.fillText(opp.displayName, 0, -48);
      }
      ctx.restore();
      return;
    }

    if ((!this.isClubArena && this.gameMode !== 'duo_survivor') || this.coopPlayers.length === 0)
      return;
    for (const mate of this.coopPlayers) {
      ctx.save();
      ctx.translate(mate.x, mate.y);

      // Soft emerald (Duo Survivor) or cyan (Club) co-op ring beneath teammate
      ctx.strokeStyle =
        this.gameMode === 'duo_survivor'
          ? 'rgba(52, 211, 153, 0.88)'
          : 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.rotate(mate.angle);
      drawHeroTopDown(
        ctx,
        mate.heroId,
        mate.outfitId,
        bareWeapon,
        noShield,
        false,
        this.elapsed * 8,
        this.elapsed * 5,
        0,
        1
      );
      ctx.restore();

      // Name label above teammate
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      const w = Math.max(46, ctx.measureText(mate.displayName).width + 12);
      ctx.beginPath();
      ctx.roundRect(-w / 2, -40, w, 17, 6);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillText(mate.displayName, 0, -28);
      ctx.restore();
    }
  }

  private drawAimIndicator(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.mouseX, this.mouseY);
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#C9422B';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
