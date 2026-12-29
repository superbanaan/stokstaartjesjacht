export type GameState =
  | 'TITLE_MENU'
  | 'INTRO_CAPTURE'
  | 'PLAYING'
  | 'PAUSED'
  | 'RESCUE_ANIM'
  | 'LEVEL_CLEAR'
  | 'GAME_OVER';

export type DifficultyId = 'normal';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  description: string;
  enemySpeedScale: number;
  enemyAttackScale: number;
  enemyHpScale: number;
  scoreMultiplier: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'Normaal',
    description: 'Uitdagend avontuur met 3 levens, 3 rondes per dier en eindbazen',
    enemySpeedScale: 1.22,
    enemyAttackScale: 1.28,
    enemyHpScale: 1.52,
    scoreMultiplier: 1.0,
  },
};

export type GameMode = 'story' | 'survival' | 'duo_survivor' | 'club_arena' | 'showdown';

export type MatchModifier = 'normal' | 'turbo' | 'power' | 'extra_life';

export interface ShowdownRules {
  /** 0 = Uit (geen tijdslimiet), anders 1..30 minuten */
  timeLimitMinutes: number;
  /** 0 = Uit (geen rondelimiet), anders 1..15 rondes/KO's */
  targetRounds: number;
  modifier: MatchModifier;
  mapId: MapId;
}

export const DEFAULT_SHOWDOWN_RULES: ShowdownRules = {
  timeLimitMinutes: 2,
  targetRounds: 3,
  modifier: 'normal',
  mapId: 'savanna',
};

export type MapId =
  | 'savanna'
  | 'jungle'
  | 'desert'
  | 'tundra'
  | 'mountains'
  | 'swamp'
  | 'volcano'
  | 'ocean'
  | 'bamboo'
  | 'nightwood'
  | 'crystal'
  | 'sky_ruins'
  | 'shadow_citadel';

export interface MapDef {
  id: MapId;
  index: number; // 1..7
  name: string;
  subtitle: string;
  startLevel: number;
  endLevel: number;
  heroId: HeroId;
  miniBossName: string;
  bossName: string;
  bgInner: string;
  bgMid: string;
  bgOuter: string;
  accentColor: string;
  sceneryAccent: string;
  stripeColor: string;
  burrowOuter: string;
  burrowRim: string;
}

export type HeroId =
  | 'meerkat'
  | 'jaguar'
  | 'fennec'
  | 'polar_bear'
  | 'eagle'
  | 'crocodile'
  | 'komodo'
  | 'sea_turtle'
  | 'panda'
  | 'night_wolf'
  | 'crystal_lynx'
  | 'sky_griffin'
  | 'eclipse_panther'
  | 'rudolph';

export interface HeroDef {
  id: HeroId;
  name: string;
  mapId: MapId;
  unlockLevel: number;
  eventOnly?: 'new_year_2027';
  basicName: string;
  specialName: string;
  specialDesc: string;
  moveSpeedMult: number;
  damageBonus: number;
  reachBonus: number;
  cooldownMult: number;
  specialCooldown: number;
  accentColor: string;
  specialColor: string;
  radius: number;
}

export type AnimalKind =
  // Savanne (1-10)
  | 'meerkat_family'
  | 'aardvark'
  | 'warthog'
  | 'impala'
  | 'hyena'
  | 'zebra'
  | 'wildebeest'
  | 'giraffe'
  | 'rhino'
  | 'elephant'
  // Jungle (11-20)
  | 'toucan'
  | 'sloth'
  | 'capuchin'
  | 'ocelot'
  | 'tapir'
  | 'anteater'
  | 'chimpanzee'
  | 'jaguar_cub'
  | 'gorilla'
  | 'tiger'
  // Woestijn (21-30)
  | 'fennec_kit'
  | 'jerboa'
  | 'desert_lizard'
  | 'caracal'
  | 'kudu'
  | 'gazelle'
  | 'oryx'
  | 'ostrich'
  | 'dromedary'
  | 'camel'
  // Toendra (31-40)
  | 'arctic_hare'
  | 'snowy_owl'
  | 'arctic_fox'
  | 'penguin'
  | 'seal'
  | 'wolverine'
  | 'reindeer'
  | 'musk_ox'
  | 'walrus'
  | 'polar_bear_cub'
  // Bergen (41-50)
  | 'marmot'
  | 'red_panda'
  | 'mountain_goat'
  | 'ibex'
  | 'snow_leopard'
  | 'lynx'
  | 'mountain_wolf'
  | 'moose'
  | 'brown_bear'
  | 'grizzly'
  // Moeras (51-60)
  | 'tree_frog'
  | 'flamingo'
  | 'otter'
  | 'beaver'
  | 'shoebill'
  | 'capybara'
  | 'swamp_deer'
  | 'alligator'
  | 'water_buffalo'
  | 'hippo'
  // Vulkaan (61-70)
  | 'gecko'
  | 'fire_salamander'
  | 'armadillo'
  | 'pangolin'
  | 'honey_badger'
  | 'wild_boar'
  | 'magma_ram'
  | 'black_panther'
  | 'komodo_dragon'
  | 'lava_rhino'
  // Koraalkust (71-80)
  | 'crab'
  | 'clownfish'
  | 'puffin'
  | 'sea_otter'
  | 'sea_turtle_calf'
  | 'dolphin'
  | 'narwhal'
  | 'orca_calf'
  | 'manatee'
  | 'manta_ray'
  // Bamboebos (81-90)
  | 'tanuki'
  | 'red_fox'
  | 'crane'
  | 'macaque'
  | 'wild_sika'
  | 'serow'
  | 'clouded_leopard'
  | 'golden_takins'
  | 'snow_crane'
  | 'giant_panda'
  // Nachtwoud (91-100)
  | 'sugar_glider'
  | 'bat_pup'
  | 'raccoon'
  | 'badger'
  | 'barn_owl'
  | 'civet'
  | 'night_stag'
  | 'black_bear'
  | 'dire_wolf'
  | 'moon_elk'
  // Kristalgrot (101-110)
  | 'cave_salamander'
  | 'crystal_frog'
  | 'rock_hyrax'
  | 'ermine'
  | 'cave_owl'
  | 'cave_fox'
  | 'snow_marten'
  | 'crystal_lynx_cub'
  | 'cave_bear'
  | 'crystal_stag'
  // Wolkenruïnes (111-120)
  | 'cloud_finch'
  | 'wind_hare'
  | 'sky_fox'
  | 'storm_owl'
  | 'cloud_ram'
  | 'thunder_eagle'
  | 'sky_stag'
  | 'wing_lion'
  | 'sky_griffin_cub'
  | 'zephyr_dragon'
  // Schaduwburcht (121-130)
  | 'dusk_bat'
  | 'shade_fox'
  | 'obsidian_cat'
  | 'raven_guard'
  | 'gloom_boar'
  | 'eclipse_wolf'
  | 'void_stag'
  | 'shadow_bear'
  | 'eclipse_panther_cub'
  | 'citadel_wyrm';

export interface AnimalDef {
  level: number;
  mapId: MapId;
  kind: AnimalKind;
  name: string;
  pluralTitle: string;
  rewardBananas: number;
  cageRadius: number;
  scale: number;
  isBossLevel: boolean;
}

export type WeaponId =
  | 'claws'
  | 'wood_sword'
  | 'copper_sword'
  | 'iron_axe'
  | 'steel_sword'
  | 'emerald_spear'
  | 'gold_sword'
  | 'obsidian_blade'
  | 'volcano_blade'
  | 'coral_trident'
  | 'bamboo_katana'
  | 'moon_greatsword'
  | 'thunder_halberd'
  | 'eclipse_blade';

export type ShieldId =
  | 'none'
  | 'wood_shield'
  | 'iron_shield'
  | 'gold_shield'
  | 'obsidian_shield'
  | 'coral_shield'
  | 'moon_aegis'
  | 'sky_bulwark'
  | 'eclipse_ward';

export type OutfitId =
  | 'default'
  | 'grey_hoodie'
  | 'red_cape'
  | 'safari'
  | 'ninja'
  | 'swamp_cloak'
  | 'volcano_armor'
  | 'pirate'
  | 'arctic_coat'
  | 'samurai'
  | 'royal'
  | 'cloud_robe'
  | 'cyber_hoodie'
  // Exclusive Skinpunten skins
  | 'golden_fur'
  | 'shadow_aura'
  | 'neon_glow'
  | 'emerald_spirit'
  | 'lava_king'
  | 'star_king'
  // Hero-specific exclusive skins
  | 'street_hoodie'
  | 'jungle_crown'
  | 'frost_viking'
  | 'sky_armor'
  | 'reef_pirate'
  | 'magma_scales'
  | 'bamboo_monk'
  | 'eclipse_cloak';

export type WeaponEffect = 'none' | 'poison' | 'stun' | 'burn' | 'lifesteal_spark';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  description: string;
  price: number;
  damage: number;
  reachBonus: number;
  cooldownMult: number;
  effect: WeaponEffect;
  bladeColor: string;
  hiltColor: string;
  slashColor: string;
  length: number;
}

export interface ShieldDef {
  id: ShieldId;
  name: string;
  description: string;
  price: number;
  charges: number;
  color: string;
  rimColor: string;
}

export interface OutfitDef {
  id: OutfitId;
  name: string;
  description: string;
  price: number;
  skinPointsPrice?: number;
  loginExclusive?: boolean;
  badge?: string;
  allowedHeroes?: HeroId[];
}

export type HeroUpgradeStat = 'damage' | 'speed' | 'special' | 'reach';

export interface HeroUpgradeDef {
  id: string;
  name: string;
  description: string;
  stat: HeroUpgradeStat;
  prices: number[];
  bonusPerLevel: number;
}

export type AvatarIconId =
  | 'hoodie_meerkat'
  | 'meerkat'
  | 'crown'
  | 'shield'
  | 'flame'
  | 'crystal'
  | 'paw'
  | 'sword'
  | 'moon'
  | 'banana'
  | 'bolt'
  | 'compass'
  | 'star'
  | 'phoenix'
  | 'dragon'
  | 'trident'
  | 'trophy'
  | 'diamond'
  // Animal hero portraits
  | 'jaguar_badge'
  | 'fennec_badge'
  | 'polar_badge'
  | 'eagle_badge'
  | 'croc_badge'
  | 'komodo_badge'
  | 'turtle_badge'
  | 'panda_badge'
  | 'wolf_badge'
  | 'lynx_badge'
  | 'griffin_badge'
  | 'panther_badge'
  // Epic emblems
  | 'viking_helm'
  | 'samurai_helm'
  | 'golden_mask'
  | 'ice_crown'
  | 'meteor'
  | 'galaxy_orb';

export interface ProfileIconDef {
  id: AvatarIconId;
  label: string;
  color: string;
  unlockHint: string;
  requirement: (progress: PlayerProgress) => boolean;
}

export interface ProfileTitleDef {
  id: string;
  label: string;
  description: string;
  requirement: (progress: PlayerProgress) => boolean;
}

export interface ClubCoopPlayer {
  uid: string;
  displayName: string;
  heroId: HeroId;
  outfitId: OutfitId;
  x: number;
  y: number;
  angle: number;
  score: number;
  updatedAtMs: number;
}

export interface ShowdownPlayerState {
  uid: string;
  displayName: string;
  heroId: HeroId;
  outfitId: OutfitId;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  kos: number;
  attacking: boolean;
  updatedAtMs: number;
}

export interface PlayerProgress {
  bananas: number;
  skinPoints: number;
  highScore: number;
  highestLevel: number;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  ownedShields: ShieldId[];
  equippedShield: ShieldId;
  ownedOutfits: OutfitId[];
  equippedOutfit: OutfitId;
  equippedHero: HeroId;
  ownedSpecialHeroes?: HeroId[];
  extraLivesBought: number;
  bootsLevel: number;
  digLevel: number;
  magnetLevel: number;
  wardLevel: number;
  critLevel: number;
  reflexLevel: number;
  regenLevel: number;
  chiliStartOwned: boolean;
  heroUpgrades?: Partial<Record<HeroId, Record<string, number>>>;
  profileIcon?: AvatarIconId;
  profileTitle?: string;
  displayName?: string;
  nameChosen?: boolean;
  lastCheckpointLevel?: number;
  bestSurvivalSeconds?: number;
}

export type SfxStyle = 'classic' | 'punchy' | 'soft';

export interface AudioSettings {
  muted: boolean;
  sfxVolume: number; // 0..1
  ambientVolume: number; // 0..1
  ambientEnabled: boolean;
  uiSounds: boolean;
  combatSounds: boolean;
  footstepSounds: boolean;
  sfxStyle: SfxStyle;
}

export interface ActiveStatus {
  id: 'poison' | 'dizzy' | 'burn' | 'sugar' | 'exhausted' | 'mud' | 'ice';
  label: string;
  seconds: number;
  positive: boolean;
}

export interface HudSnapshot {
  score: number;
  highScore: number;
  isNewRecord: boolean;
  bananas: number;
  skinPoints: number;
  level: number;
  mapId: MapId;
  mapIndex: number;
  mapName: string;
  round: number;
  totalRounds: number;
  animalName: string;
  animalKind: AnimalKind;
  isBossLevel: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  heroId: HeroId;
  heroName: string;
  heroSpecialName: string;
  unlockedHeroes: HeroId[];
  waveBanner: string | null;
  hp: number;
  maxHp: number;
  shieldCharges: number;
  maxShieldCharges: number;
  frenzyTimer: number;
  activeStatuses: ActiveStatus[];
  combo: number;
  comboTimerRatio: number;
  burrowReadyRatio: number;
  kills: number;
  enemiesRemaining: number;
  enemiesTotal: number;
  difficulty: DifficultyId;
  equippedWeapon: WeaponId;
  equippedShield: ShieldId;
  equippedOutfit: OutfitId;
  levelRewardBananas: number;
  levelRewardSkinPoints: number;
  lastSavedAnimal: AnimalDef | null;
  justUnlockedMap: MapDef | null;
  justUnlockedHero: HeroDef | null;
  cutsceneText: string | null;
  isClubArena?: boolean;
  clubName?: string | null;
  gameMode?: GameMode;
  showdownOpponentName?: string | null;
  showdownMyKos?: number;
  showdownOppKos?: number;
  showdownOppHp?: number;
  showdownOppMaxHp?: number;
  showdownWinner?: string | null;
  isBotShowdown?: boolean;
  showdownBotSkill?: number;
  showdownTimeLeftSeconds?: number | null;
  showdownTargetRounds?: number;
  showdownModifier?: MatchModifier;
  duoPartnerName?: string | null;
  duoPartnerHp?: number;
  duoPartnerMaxHp?: number;
  duoPartnerDown?: boolean;
  survivalSeconds?: number;
}

export interface Obstacle {
  x: number;
  y: number;
  radius: number;
  kind: 'rock' | 'tree' | 'burrow';
  seed: number;
  canopyRadius?: number;
}

export interface GroundHazard {
  id: number;
  kind: 'mud' | 'lava' | 'poison_cloud';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface GrassTuft {
  x: number;
  y: number;
  scale: number;
  angle: number;
  phase: number;
  bendX?: number;
  bendY?: number;
  bendVx?: number;
  bendVy?: number;
}

export interface FootprintDecal {
  x: number;
  y: number;
  angle: number;
  side: -1 | 1;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export interface RescueCage {
  x: number;
  y: number;
  radius: number;
  animal: AnimalDef;
  unlocked: boolean;
  cageDropped: boolean;
  dropY: number;
  dropVel: number;
  wobble: number;
  celebratePhase: number;
  animalRunX: number;
  animalRunY: number;
  showExclamation: number;
  barsRemaining: number;
}

export interface Meerkat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  aimAngle: number;
  radius: number;
  hp: number;
  maxHp: number;
  shieldCharges: number;
  maxShieldCharges: number;
  invulnTimer: number;
  attackCooldown: number;
  attackAnimTimer: number;
  attackSwingDir: number;
  attackArcAngle: number;
  attackComboStep: number;
  burrowCooldown: number;
  burrowMaxCooldown: number;
  burrowTimer: number;
  specialKind:
    | 'burrow'
    | 'pounce'
    | 'whirl'
    | 'frost_slam'
    | 'swoop'
    | 'tail_whip'
    | 'flame_dash'
    | 'wave_dash'
    | 'bamboo_roll'
    | 'shadow_dash'
    | 'crystal_dash'
    | 'antler_charge';
  specialHitIds: Set<number>;
  burrowDirX: number;
  burrowDirY: number;
  frenzyTimer: number;
  prevFrenzyActive: boolean;
  poisonTimer: number;
  poisonTickTimer: number;
  dizzyTimer: number;
  burnTimer: number;
  sugarTimer: number;
  exhaustedTimer: number;
  inMud: boolean;
  walkPhase: number;
  tailWag: number;
  dustTimer: number;
  standAlert: number;
  swapFlash: number;
}

export type HumanKind = 'tourist' | 'catcher' | 'hunter' | 'brute' | 'boss';

export interface HumanEnemy {
  id: number;
  kind: HumanKind;
  isMegaBoss: boolean;
  bossName?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  scale: number;
  hp: number;
  maxHp: number;
  speed: number;
  actionCooldown: number;
  volleyCooldown: number;
  windupTimer: number;
  windupMax: number;
  stunTimer: number;
  frozenTimer: number;
  poisonTimer: number;
  burnTimer: number;
  dotTickTimer: number;
  hitFlash: number;
  walkPhase: number;
  hasHat: boolean;
  shirtColor: string;
  skinColor: string;
  hairColor: string;
  hatColor: string;
  strafeDir: number;
  knockVx: number;
  knockVy: number;
  bananaDrop: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  color: string;
  fromPlayer?: boolean;
  damage?: number;
  kind?: 'dart' | 'sand' | 'wind' | 'poison_dart' | 'fire_dart' | 'fire_breath' | 'water_wave' | 'moon_shard' | 'crystal_shard';
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  radius: number;
  arc: number;
  life: number;
  maxLife: number;
  color: string;
  isSweep: boolean;
}

export type PickupKind = 'banana' | 'banana_bunch' | 'chili' | 'heart';

export interface Pickup {
  id: number;
  kind: PickupKind;
  value: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bobPhase: number;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'circle' | 'ring' | 'star' | 'hat' | 'heart' | 'wood_bar' | 'lock';
  rotation: number;
  rotSpeed: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface TouchInput {
  moveX: number;
  moveY: number;
  active: boolean;
  attacking: boolean;
}
