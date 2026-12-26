import React, { useState } from 'react';
import {
  ChevronUp,
  Hand,
  MapPin,
  Music,
  Newspaper,
  Play,
  Settings2,
  Shirt,
  ShoppingBag,
  Sparkles,
  Sword,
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
import { AvatarIconId, HeroId, MapId, OutfitId, PlayerProgress } from '../game/types';
import { ClubDoc } from '../firebase/social';
import { Hero3DCanvas, HeroEmote } from './Hero3DCanvas';
import { ProfileIcon } from './ProfileIcon';

interface TitleOverlayProps {
  progress: PlayerProgress;
  selectedStartLevel: number;
  equippedHero: HeroId;
  equippedOutfit: OutfitId;
  activeClub: ClubDoc | null;
  muted: boolean;
  isTouchDevice: boolean;
  onSelectStartLevel: (level: number) => void;
  onCycleHero: () => void;
  onStart: () => void;
  onOpenHeroes: () => void;
  onOpenNews: () => void;
  onOpenClubs: () => void;
  onOpenFriends: () => void;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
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
};

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  progress,
  selectedStartLevel,
  equippedHero,
  equippedOutfit,
  activeClub,
  muted,
  onSelectStartLevel,
  onCycleHero,
  onStart,
  onOpenHeroes,
  onOpenNews,
  onOpenClubs,
  onOpenFriends,
  onOpenProfile,
  onOpenShop,
  onOpenLeaderboard,
  onOpenAudio,
  onToggleMute,
}) => {
  const [emote, setEmote] = useState<HeroEmote>('wave');
  const [biomeDrawerOpen, setBiomeDrawerOpen] = useState(false);
  // Showcase the iconic grey hoodie with orange accents right away when wearing default outfit!
  const [previewHoodie, setPreviewHoodie] = useState(
    equippedHero === 'meerkat' && equippedOutfit === 'default'
  );

  const selectedMap = getMapForLevel(selectedStartLevel);
  const heroDef = getHeroById(equippedHero);
  const displayName = progress.displayName || 'Stokstaart';
  const titleDef = getProfileTitleById(progress.profileTitle);
  const iconId = (progress.profileIcon || 'meerkat') as AvatarIconId;

  const shownOutfit: OutfitId =
    previewHoodie && equippedOutfit === 'default' ? 'grey_hoodie' : equippedOutfit;

  const triggerEmote = (next: HeroEmote) => {
    setEmote('idle');
    requestAnimationFrame(() => setEmote(next));
  };

  const navButtons = [
    { label: 'Helden', icon: <Sparkles size={17} />, onClick: onOpenHeroes, accent: 'text-amber-300' },
    { label: 'Nieuws', icon: <Newspaper size={17} />, onClick: onOpenNews, accent: 'text-orange-300' },
    { label: 'Clubs', icon: <Users size={17} />, onClick: onOpenClubs, accent: 'text-emerald-300' },
    { label: 'Vrienden', icon: <UserPlus size={17} />, onClick: onOpenFriends, accent: 'text-sky-300' },
    { label: 'Winkel', icon: <ShoppingBag size={17} />, onClick: onOpenShop, accent: 'text-yellow-300' },
    { label: 'Ranglijst', icon: <Trophy size={17} />, onClick: onOpenLeaderboard, accent: 'text-amber-200' },
  ];

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden text-[#fff6e5]"
      style={{ background: BIOME_BG[selectedMap.id] ?? BIOME_BG.savanna }}
    >
      {/* Top minimal hub header */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 pt-3">
        {/* Game Branding + Account Badge */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="shrink-0">
            <h1 className="font-display text-xl sm:text-2xl font-black tracking-tight text-amber-300 leading-none drop-shadow">
              Dierenwacht
            </h1>
            <div className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-amber-100/70">
              Stokstaart &amp; Vrienden
            </div>
          </div>

          <div className="h-7 w-px bg-amber-200/20 hidden sm:block" />

          {/* Account Showcase Badge (Icon + Name + Unlockable Title below) */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 rounded-2xl border border-amber-300/30 bg-[#1e150e]/92 px-2.5 py-1.5 text-left hover:border-amber-300/70 transition cursor-pointer shadow-lg min-w-0"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#120c07] border border-amber-300/30">
              <ProfileIcon iconId={iconId} size={19} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs sm:text-sm font-black text-white leading-tight max-w-[110px] sm:max-w-[150px]">
                {displayName}
              </div>
              <div className="truncate text-[10px] font-bold text-amber-300 leading-tight max-w-[110px] sm:max-w-[150px]">
                {titleDef.label}
              </div>
            </div>
          </button>
        </div>

        {/* Currencies + Audio */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="rounded-xl border border-amber-300/25 bg-[#1e150e]/92 px-2.5 py-1.5 text-xs font-black text-amber-300 shadow">
            {progress.bananas.toLocaleString('nl-NL')} <span className="hidden sm:inline text-amber-100/80 font-bold">bananen</span>
            <span className="sm:hidden">🍌</span>
          </div>
          <div className="rounded-xl border border-sky-300/25 bg-[#1e150e]/92 px-2.5 py-1.5 text-xs font-black text-sky-300 shadow">
            {progress.skinPoints ?? 0} <span className="hidden sm:inline text-sky-100/80 font-bold">skinpt</span>
            <span className="sm:hidden">✦</span>
          </div>
          <button
            type="button"
            onClick={onOpenAudio}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-[#1e150e]/92 text-amber-100 hover:bg-[#2f2116] cursor-pointer"
            aria-label="Geluid instellen"
          >
            <Settings2 size={15} />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-[#1e150e]/92 text-amber-100 hover:bg-[#2f2116] cursor-pointer"
            aria-label={muted ? 'Geluid aan' : 'Geluid uit'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </header>

      {/* Center Unobstructed 3D Hero Stage */}
      <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center">
        {/* Subtle hero label above stage */}
        <div className="pointer-events-none absolute top-2 inset-x-0 flex flex-col items-center z-10 px-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black tracking-wide text-amber-100 drop-shadow">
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

        {/* Interactive Three.js 3D Character */}
        <Hero3DCanvas
          heroId={equippedHero}
          outfitId={shownOutfit}
          mapId={selectedMap.id}
          emote={emote}
          onEmoteDone={() => setEmote('idle')}
          className="w-full h-full max-w-2xl"
        />

        {/* Compact Emote & Outfit Controls directly under feet */}
        <div className="relative z-20 -mt-3 sm:-mt-5 mb-2 flex flex-wrap items-center justify-center gap-1.5 px-3">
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

          {HEROES.filter((h) => h.unlockLevel <= progress.highestLevel).length > 1 && (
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

      {/* Bottom Unified Dock */}
      <footer
        className="relative z-30 flex flex-col items-center gap-2 px-3 sm:px-5 pb-3"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {/* Expandable biome picker */}
        {biomeDrawerOpen && (
          <div className="w-full max-w-3xl overflow-x-auto rounded-2xl border border-amber-300/30 bg-[#1a120b]/96 p-2 shadow-2xl">
            <div className="flex gap-2">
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
                      setBiomeDrawerOpen(false);
                    }}
                    className={`shrink-0 rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/25'
                        : unlocked
                          ? 'border-white/10 bg-[#2a1d13] hover:border-amber-300/50'
                          : 'border-white/5 bg-[#150e09] opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-xs font-black text-white">{m.name}</div>
                    <div className="text-[10px] font-bold text-amber-200/75">
                      {unlocked ? `Lvl ${m.startLevel}–${m.endLevel}` : `Vrij bij ${m.startLevel}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Dock Row */}
        <div className="flex w-full max-w-4xl flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 rounded-3xl border border-amber-300/25 bg-[#1a120b]/95 p-2 shadow-2xl">
          {/* Nav Hub Tabs */}
          <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 flex-1">
            {navButtons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.onClick}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-2xl bg-[#271b12] px-2.5 py-2 text-[11px] sm:text-xs font-extrabold text-amber-50 hover:bg-[#362519] border border-white/5 hover:border-amber-300/35 transition cursor-pointer"
              >
                <span className={btn.accent}>{btn.icon}</span>
                <span>{btn.label}</span>
              </button>
            ))}
          </div>

          {/* Biome button + Primary Play button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBiomeDrawerOpen((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-amber-300/25 bg-[#271b12] px-3 py-2.5 text-xs font-extrabold text-amber-200 hover:bg-[#362519] cursor-pointer"
              title="Kies gebied"
            >
              <MapPin size={15} />
              <span className="max-w-[90px] truncate">{selectedMap.name}</span>
              <ChevronUp
                size={14}
                className={`transition-transform ${biomeDrawerOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={onStart}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#E8711A] via-[#C44D12] to-[#7A320E] px-6 py-2.5 text-sm sm:text-base font-black text-white shadow-lg shadow-[#3d1806]/65 hover:from-[#F2822E] hover:via-[#D45A1B] hover:to-[#8C3B12] active:scale-[0.98] transition cursor-pointer"
            >
              <Play size={18} fill="currentColor" />
              Spelen
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
