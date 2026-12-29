import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Home,
  Lock,
  Shield,
  Sparkles,
  Sword,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  getHeroUpgradeLevel,
  getMapById,
  getUnlockedHeroes,
  isNewYear2027Expired,
  HERO_UPGRADES,
  HEROES,
  isOutfitCompatible,
} from '../game/catalog';
import { HeroId, HeroUpgradeStat, PlayerProgress } from '../game/types';
import { HeroAvatar } from './HeroAvatar';

interface HeroUpgradesPanelProps {
  open: boolean;
  progress: PlayerProgress;
  selectedHeroId: HeroId;
  onSelectHero: (heroId: HeroId) => void;
  onBuyUpgrade: (heroId: HeroId, upgradeId: string) => void;
  onClose: () => void;
  onGoLobby?: () => void;
}

const STAT_META: Record<HeroUpgradeStat, { label: string; icon: React.ReactNode; color: string }> = {
  damage: { label: 'Aanval', icon: <Sword size={14} />, color: 'text-orange-300' },
  speed: { label: 'Snelheid', icon: <Wind size={14} />, color: 'text-emerald-300' },
  reach: { label: 'Bereik', icon: <Shield size={14} />, color: 'text-sky-300' },
  special: { label: 'Speciaal', icon: <Zap size={14} />, color: 'text-amber-300' },
};

export const HeroUpgradesPanel: React.FC<HeroUpgradesPanelProps> = ({
  open,
  progress,
  selectedHeroId,
  onSelectHero,
  onBuyUpgrade,
  onClose,
  onGoLobby,
}) => {
  const [viewedHeroId, setViewedHeroId] = useState<HeroId>(selectedHeroId);
  const rosterRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (open) setViewedHeroId(selectedHeroId);
  }, [open, selectedHeroId]);

  const activeIdx = Math.max(
    0,
    HEROES.findIndex((h) => h.id === viewedHeroId)
  );

  // Scroll active card gently into view inside horizontal roster
  useEffect(() => {
    if (!open) return;
    const el = cardRefs.current[viewedHeroId];
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [open, viewedHeroId]);

  // Keyboard ArrowLeft / ArrowRight navigation like Brawl Stars
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx = (activeIdx - 1 + HEROES.length) % HEROES.length;
        setViewedHeroId(HEROES[nextIdx].id);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextIdx = (activeIdx + 1) % HEROES.length;
        setViewedHeroId(HEROES[nextIdx].id);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, activeIdx, onClose]);

  if (!open) return null;

  const unlockedSet = new Set(getUnlockedHeroes(progress.highestLevel, progress.ownedSpecialHeroes));
  const activeHero = HEROES[activeIdx] ?? HEROES[0];
  const unlocked = unlockedSet.has(activeHero.id);
  const isEquipped = progress.equippedHero === activeHero.id;
  const upgrades = HERO_UPGRADES[activeHero.id] ?? [];
  const mapDef = getMapById(activeHero.mapId);
  const previewOutfit =
    unlocked && isOutfitCompatible(progress.equippedOutfit, activeHero.id)
      ? progress.equippedOutfit
      : 'default';

  const goPrev = () => {
    const prevIdx = (activeIdx - 1 + HEROES.length) % HEROES.length;
    setViewedHeroId(HEROES[prevIdx].id);
  };

  const goNext = () => {
    const nextIdx = (activeIdx + 1) % HEROES.length;
    setViewedHeroId(HEROES[nextIdx].id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0905]/85 p-2.5 sm:p-4">
      <div className="flex w-full max-w-4xl max-h-[92dvh] flex-col overflow-hidden rounded-3xl border-[3px] border-[#0e0804] border-b-[6px] bg-[#1e140c] text-[#fff6e5] shadow-2xl">
        {/* Bold Brawl Stars-style Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#0e0804] bg-gradient-to-r from-[#d95b14] via-[#b5450f] to-[#5e2309] px-4 sm:px-5 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-[#4a1c06] text-amber-300 shadow">
              <Sparkles size={19} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight leading-none text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]">
                Helden ({unlockedSet.size}/{HEROES.length})
              </h2>
              <p className="mt-0.5 text-[11px] font-bold text-amber-100/90 truncate">
                Gebruik de pijltjes of tik hieronder om rond te kijken
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 rounded-xl border-2 border-[#0e0804] bg-[#1c120a] px-3 py-1.5 text-xs font-black text-amber-300">
              <span>🍌</span>
              <span className="font-mono-num">{progress.bananas.toLocaleString('nl-NL')}</span>
            </div>
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-[#2e1c10] px-3 py-1.5 text-xs font-black text-amber-100 hover:bg-[#3f2717] cursor-pointer whitespace-nowrap"
              aria-label="Naar lobby"
            >
              <Home size={14} /> Lobby
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-[#2a190e] text-amber-100 hover:bg-[#3c2414] cursor-pointer"
              aria-label="Sluiten"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Main Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* BRAWL STARS SPOTLIGHT CAROUSEL WITH BIG LEFT / RIGHT ARROWS */}
          <div className="relative flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Vorige held"
              className="flex h-12 w-10 sm:h-14 sm:w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0e0804] border-b-[4px] bg-[#362316] text-amber-200 hover:bg-[#4a301e] active:translate-y-0.5 transition cursor-pointer shadow-lg"
            >
              <ChevronLeft size={26} strokeWidth={3} />
            </button>

            <div
              className="relative flex-1 overflow-hidden rounded-2xl border-2 border-[#0e0804] border-b-[5px] p-4 sm:p-5 shadow-xl"
              style={{
                background: unlocked
                  ? `radial-gradient(ellipse at 18% 50%, ${activeHero.accentColor}44 0%, #261910 68%)`
                  : 'linear-gradient(125deg, #211711 0%, #150e0a 100%)',
              }}
            >
              <div className="flex flex-col sm:flex-row items-center gap-4">
                {/* Large crisp hero avatar preview */}
                <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center rounded-3xl border-[3px] border-[#0e0804] bg-[#140c07] shadow-inner overflow-hidden">
                  <HeroAvatar
                    heroId={activeHero.id}
                    outfit={previewOutfit}
                    size={86}
                    blurred={!unlocked}
                  />
                  {!unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                      <Lock size={28} className="text-amber-100 drop-shadow-lg" />
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 rounded-md border border-[#0e0804] bg-[#1d130b] px-1.5 py-0.5 text-[10px] font-black text-amber-300 leading-none">
                    {activeIdx + 1}/{HEROES.length}
                  </span>
                </div>

                {/* Hero Info + Equip Action */}
                <div className="flex-1 min-w-0 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white leading-none drop-shadow">
                      {unlocked ? activeHero.name : 'Geheime held'}
                    </h3>
                    {!unlocked && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 bg-[#1a110a] px-2 py-0.5 text-[11px] font-black text-amber-300">
                        <Lock size={11} />{' '}
                        {activeHero.eventOnly === 'new_year_2027'
                          ? 'Alleen 1 jan 2027'
                          : `Level ${activeHero.unlockLevel}`}
                      </span>
                    )}
                    {unlocked && isEquipped && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/25 px-2.5 py-0.5 text-[11px] font-black text-emerald-300">
                        <Check size={12} strokeWidth={3} /> Actieve held
                      </span>
                    )}
                  </div>

                  {unlocked ? (
                    <div className="mt-2 space-y-1">
                      <div className="text-xs font-extrabold text-amber-300">
                        {activeHero.basicName} · <span className="text-orange-300">{activeHero.specialName}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-amber-100/85 leading-snug max-w-xl">
                        {activeHero.specialDesc}
                      </p>
                      <div className="text-[11px] font-bold text-amber-200/65">
                        Thuismap: {mapDef.name}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs sm:text-sm font-bold text-amber-200/75">
                      {activeHero.eventOnly === 'new_year_2027' ? (
                        isNewYear2027Expired() ? (
                          'Deze unieke Nieuwjaarsheld is niet meer verkrijgbaar (was alleen op 1 januari 2027).'
                        ) : (
                          <>
                            Speel op <span className="text-red-300">1 januari 2027</span> (dit ene Nieuwjaar) om Roedolf voor altijd vrij te spelen! Daarna nooit meer.
                          </>
                        )
                      ) : (
                        <>
                          Speel door naar <span className="text-amber-300">level {activeHero.unlockLevel}</span> ({mapDef.name}) om deze held vrij te spelen!
                        </>
                      )}
                    </p>
                  )}
                </div>

                {/* Big Select Button */}
                <div className="shrink-0 w-full sm:w-auto">
                  {unlocked ? (
                    isEquipped ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-400/60 bg-emerald-500/20 px-4 py-2.5 text-xs font-black uppercase text-emerald-200 whitespace-nowrap">
                        <Check size={15} strokeWidth={3} /> Gekozen
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectHero(activeHero.id)}
                        className="w-full sm:w-auto rounded-xl border-2 border-[#0e0804] border-b-[4px] border-b-[#692708] bg-gradient-to-b from-[#F48422] to-[#B8450E] px-5 py-2.5 text-xs font-black uppercase tracking-wide text-white shadow hover:brightness-110 active:translate-y-0.5 transition cursor-pointer whitespace-nowrap"
                      >
                        Kies held
                      </button>
                    )
                  ) : (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-white/10 bg-[#140d08] px-4 py-2.5 text-xs font-black text-amber-200/60 whitespace-nowrap">
                      <Lock size={14} /> Vergrendeld
                    </div>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Volgende held"
              className="flex h-12 w-10 sm:h-14 sm:w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0e0804] border-b-[4px] bg-[#362316] text-amber-200 hover:bg-[#4a301e] active:translate-y-0.5 transition cursor-pointer shadow-lg"
            >
              <ChevronRight size={26} strokeWidth={3} />
            </button>
          </div>

          {/* BRAWL STARS HORIZONTAL SWIPEABLE / CLICKABLE HERO ROSTER */}
          <div>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Alle helden ({HEROES.length})
              </span>
              <span className="text-[10px] font-bold text-amber-200/65">
                Swipe of klik op een kaart
              </span>
            </div>
            <div
              ref={rosterRef}
              className="flex gap-2.5 overflow-x-auto pb-2 px-0.5 snap-x snap-mandatory touch-pan-x"
            >
              {HEROES.map((hero, idx) => {
                const isOpen = unlockedSet.has(hero.id);
                const isSelected = hero.id === activeHero.id;
                const equippedHere = progress.equippedHero === hero.id;
                const totalUp = (HERO_UPGRADES[hero.id] ?? []).reduce(
                  (acc, u) => acc + getHeroUpgradeLevel(progress, hero.id, u.id),
                  0
                );
                const cardOutfit =
                  isOpen && isOutfitCompatible(progress.equippedOutfit, hero.id)
                    ? progress.equippedOutfit
                    : 'default';

                return (
                  <button
                    key={hero.id}
                    ref={(el) => {
                      cardRefs.current[hero.id] = el;
                    }}
                    type="button"
                    onClick={() => {
                      setViewedHeroId(hero.id);
                      if (isOpen) onSelectHero(hero.id);
                    }}
                    className={`relative snap-center flex w-[92px] sm:w-[100px] shrink-0 flex-col items-center gap-1 rounded-2xl border-2 border-b-[4px] p-2 transition cursor-pointer ${
                      isSelected
                        ? 'border-amber-300 bg-[#3a2614] scale-[1.03] shadow-lg'
                        : isOpen
                          ? 'border-[#0e0804] bg-[#261a11] hover:border-amber-300/60'
                          : 'border-[#0e0804] bg-[#160f0a] opacity-65 hover:opacity-90'
                    }`}
                  >
                    {/* Equipped checkmark */}
                    {equippedHere && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0e0804] bg-emerald-500 text-[#062413] shadow">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                    {/* Number badge */}
                    <span className="absolute top-1 left-1.5 text-[9px] font-black text-amber-200/60">
                      {idx + 1}
                    </span>

                    <div
                      className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-black/40 overflow-hidden"
                      style={{
                        backgroundColor: isOpen ? `${hero.accentColor}30` : '#110a06',
                      }}
                    >
                      <HeroAvatar
                        heroId={hero.id}
                        outfit={cardOutfit}
                        size={44}
                        blurred={!isOpen}
                      />
                      {!isOpen && (
                        <Lock size={15} className="absolute text-amber-100 drop-shadow" />
                      )}
                    </div>

                    <div className="w-full truncate text-center text-[11px] font-black text-white leading-tight">
                      {isOpen ? hero.name : '???'}
                    </div>
                    <div className="text-[9px] font-bold text-amber-200/80 leading-none">
                      {isOpen
                        ? `${totalUp}/9 upg`
                        : hero.eventOnly === 'new_year_2027'
                        ? '1 jan 2027'
                        : `Lvl ${hero.unlockLevel}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 UNIQUE UPGRADES FOR SELECTED HERO */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                Eigen upgrades van {unlocked ? activeHero.name : 'deze held'}
              </span>
              <span className="sm:hidden text-xs font-black text-amber-300">
                🍌 {progress.bananas.toLocaleString('nl-NL')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {upgrades.map((up) => {
                const lvl = getHeroUpgradeLevel(progress, activeHero.id, up.id);
                const maxLvl = up.prices.length;
                const isMax = lvl >= maxLvl;
                const price = isMax ? 0 : up.prices[lvl];
                const canAfford = unlocked && !isMax && progress.bananas >= price;
                const meta = STAT_META[up.stat];

                return (
                  <div
                    key={up.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#0e0804] border-b-[4px] bg-[#2a1d13] p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-black ${meta.color}`}>
                          {meta.icon} {meta.label}
                        </span>
                        <span className="text-[11px] font-black text-amber-200">
                          {lvl}/{maxLvl}
                        </span>
                      </div>
                      <div className="mt-2 text-sm font-black text-white leading-tight">
                        {up.name}
                      </div>
                      <p className="mt-1 text-[11px] text-amber-100/75 leading-snug">
                        {up.description}
                      </p>
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {Array.from({ length: maxLvl }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-2 flex-1 rounded-full transition ${
                              idx < lvl ? 'bg-amber-400' : 'bg-white/15'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(activeHero.id, up.id)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#0e0804] px-3 py-2 text-xs font-black transition cursor-pointer ${
                        isMax
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300 cursor-default'
                          : canAfford
                            ? 'bg-gradient-to-b from-amber-400 to-amber-500 border-b-[3px] border-b-amber-800 text-[#231407] hover:brightness-110 active:translate-y-0.5'
                            : 'bg-white/10 text-amber-100/45 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? (
                        <>
                          <Check size={14} strokeWidth={3} /> Maximaal
                        </>
                      ) : !unlocked ? (
                        <>
                          <Lock size={13} /> Vergrendeld
                        </>
                      ) : (
                        <>
                          <ArrowUpCircle size={14} /> {price.toLocaleString('nl-NL')} 🍌
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
