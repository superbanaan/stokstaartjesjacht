import React from 'react';
import { ArrowUpCircle, Check, Home, Lock, Shield, Sparkles, Sword, Wind, X, Zap } from 'lucide-react';
import {
  getHeroUpgradeLevel,
  getUnlockedHeroes,
  HERO_UPGRADES,
  HEROES,
} from '../game/catalog';
import { HeroId, HeroUpgradeStat, PlayerProgress } from '../game/types';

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
  damage: { label: 'Aanval', icon: <Sword size={15} />, color: 'text-orange-300' },
  speed: { label: 'Snelheid', icon: <Wind size={15} />, color: 'text-emerald-300' },
  reach: { label: 'Bereik', icon: <Shield size={15} />, color: 'text-sky-300' },
  special: { label: 'Speciaal', icon: <Zap size={15} />, color: 'text-amber-300' },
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
  if (!open) return null;

  const unlockedSet = new Set(getUnlockedHeroes(progress.highestLevel));
  const activeHero = HEROES.find((h) => h.id === selectedHeroId) ?? HEROES[0];
  const unlocked = unlockedSet.has(activeHero.id);
  const upgrades = HERO_UPGRADES[activeHero.id] ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="flex w-full max-w-4xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#2a1d13] px-5 py-4">
          <div>
            <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
              <Sparkles size={20} className="text-amber-400" />
              Helden &amp; Eigen Upgrades
            </h2>
            <p className="text-xs text-amber-100/70">
              Elk dier heeft 3 eigen upgrades die je krachtiger maken in gevechten
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block rounded-xl border border-amber-300/30 bg-[#150e09] px-3 py-1.5 text-sm font-black text-amber-300">
              {progress.bananas.toLocaleString('nl-NL')} bananen
            </div>
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-[#3a2617] px-3 py-2 text-xs font-black text-amber-100 hover:bg-[#4b311e] cursor-pointer"
              aria-label="Naar lobby"
            >
              <Home size={14} /> Lobby
            </button>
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

        <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
          {/* Hero list */}
          <div className="md:w-64 shrink-0 overflow-x-auto md:overflow-y-auto border-b md:border-b-0 md:border-r border-amber-200/15 bg-[#17100b] p-3 flex md:flex-col gap-2">
            {HEROES.map((hero) => {
              const isOpen = unlockedSet.has(hero.id);
              const isSelected = hero.id === activeHero.id;
              const isEquipped = progress.equippedHero === hero.id;
              const totalUp = (HERO_UPGRADES[hero.id] ?? []).reduce(
                (acc, u) => acc + getHeroUpgradeLevel(progress, hero.id, u.id),
                0
              );
              return (
                <button
                  key={hero.id}
                  type="button"
                  onClick={() => onSelectHero(hero.id)}
                  className={`flex shrink-0 md:w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/20'
                      : isOpen
                        ? 'border-white/10 bg-[#261a11] hover:border-amber-300/40'
                        : 'border-white/5 bg-[#150e09] opacity-55'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                      style={{ backgroundColor: hero.accentColor }}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-white">{hero.name}</div>
                      <div className="text-[10px] font-bold text-amber-200/70">
                        {isOpen ? `${totalUp}/9 upgrades` : `Level ${hero.unlockLevel}`}
                      </div>
                    </div>
                  </div>
                  {!isOpen ? (
                    <Lock size={13} className="shrink-0 text-amber-100/50" />
                  ) : isEquipped ? (
                    <Check size={14} className="shrink-0 text-emerald-400" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Selected hero details + 3 unique upgrades */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-[#261a11] p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: activeHero.accentColor }}
                  />
                  <h3 className="text-2xl font-black tracking-tight">{activeHero.name}</h3>
                  {!unlocked && (
                    <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                      Vrij bij level {activeHero.unlockLevel}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-amber-100/80">
                  <span className="font-bold text-amber-300">{activeHero.specialName}:</span>{' '}
                  {activeHero.specialDesc}
                </p>
              </div>
              {unlocked && progress.equippedHero !== activeHero.id && (
                <button
                  type="button"
                  onClick={() => onSelectHero(activeHero.id)}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-[#231407] hover:bg-amber-400 cursor-pointer"
                >
                  Kies als held
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3">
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
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-[#2a1d13] p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={meta.color}>{meta.icon}</span>
                        <span className="text-base font-black text-white">{up.name}</span>
                        <span className="rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-amber-100/75">{up.description}</p>
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {Array.from({ length: maxLvl }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-2 w-10 rounded-full transition ${
                              idx < lvl ? 'bg-amber-400' : 'bg-white/15'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-[11px] font-bold text-amber-200/80">
                          {lvl}/{maxLvl}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(activeHero.id, up.id)}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black transition cursor-pointer ${
                        isMax
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                          : canAfford
                            ? 'bg-amber-500 text-[#231407] hover:bg-amber-400'
                            : 'bg-white/10 text-amber-100/50 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? (
                        <>
                          <Check size={14} /> Max. bereikt
                        </>
                      ) : !unlocked ? (
                        <>
                          <Lock size={14} /> Vergrendeld
                        </>
                      ) : (
                        <>
                          <ArrowUpCircle size={14} /> {price.toLocaleString('nl-NL')} bananen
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
