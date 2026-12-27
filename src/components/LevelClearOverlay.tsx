import { Home, ShoppingBag, Trophy } from 'lucide-react';
import { getAnimalForLevel, getMapForLevel } from '../game/catalog';
import { HeroId, HudSnapshot } from '../game/types';
import { BananaIcon } from './BananaIcon';
import { AnimalAvatar, HeroAvatar } from './HeroAvatar';

interface LevelClearOverlayProps {
  hud: HudSnapshot;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onNextLevel: () => void;
  onSwitchHero: (id: HeroId) => void;
  onTitle: () => void;
}

export function LevelClearOverlay({
  hud,
  onOpenShop,
  onOpenLeaderboard,
  onNextLevel,
  onSwitchHero,
  onTitle,
}: LevelClearOverlayProps) {
  const savedAnimal = hud.lastSavedAnimal;
  const savedName = savedAnimal?.name ?? hud.animalName;
  const nextAnimal = getAnimalForLevel(hud.level + 1);
  const nextMap = getMapForLevel(hud.level + 1);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#211309]/65 backdrop-blur-[3px] px-6">
      <div className="w-full max-w-sm rounded-xl bg-[#3A2314]/95 border border-[#FFE14D]/40 p-6 text-center shadow-2xl animate-rise">
        <div className="text-xs font-medium text-[#FFE14D]">
          {hud.isBossLevel ? 'Eindbaas verslagen · Alle 3 rondes' : 'Alle 3 rondes gewonnen'}
        </div>

        <div className="mt-3 flex justify-center">
          <AnimalAvatar kind={savedAnimal?.kind ?? hud.animalKind} size={74} />
        </div>

        <h2 className="mt-2 font-display text-3xl font-bold text-[#FFF8EB]">
          {savedName} gered!
        </h2>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
          <div className="inline-flex items-center gap-1.5 font-mono-num text-lg font-bold text-[#FFE14D]">
            <BananaIcon className="w-6 h-6" />
            <span>+{hud.levelRewardBananas} bananen</span>
          </div>
          {hud.levelRewardSkinPoints > 0 && (
            <div className="inline-flex items-center gap-1.5 font-mono-num text-base font-bold text-[#8BE8FF]">
              <span>+{hud.levelRewardSkinPoints} skinpt</span>
            </div>
          )}
        </div>

        {/* Highlight newly unlocked Map & Playable Hero! */}
        {hud.justUnlockedMap && hud.justUnlockedHero && (
          <div className="mt-4 p-3 rounded-lg bg-[#2B190C] border border-[#4EB5A9]/60 flex items-center gap-3 text-left">
            <HeroAvatar heroId={hud.justUnlockedHero.id} size={46} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#84E3B0]">
                Nieuwe map: {hud.justUnlockedMap.name}
              </div>
              <div className="text-xs text-[#FFF8EB]/85 leading-snug">
                Nieuw dier: <strong>{hud.justUnlockedHero.name}</strong> ({hud.justUnlockedHero.specialName})
              </div>
              <button
                type="button"
                onClick={() => onSwitchHero(hud.justUnlockedHero!.id)}
                className="mt-1.5 px-3 py-1 rounded bg-[#4EB5A9]/25 hover:bg-[#4EB5A9]/40 text-[#E6FFF9] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Speel als {hud.justUnlockedHero.name}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 pt-3.5 border-t border-[#FFF8EB]/12 text-xs text-[#FFF8EB]/78">
          Volgend doel: <strong className="text-[#FFF8EB] font-semibold">{nextAnimal.name}</strong>
          <span className="mx-1.5 text-[#FFF8EB]/35">·</span>
          <span>{nextMap.name}</span>
          <span className="mx-1.5 text-[#FFF8EB]/35">·</span>
          <span>Lvl {hud.level + 1}</span>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onNextLevel}
            className="w-full py-3 px-6 rounded-lg bg-[#C9422B] hover:bg-[#B23621] active:scale-[0.98] text-[#FFF8EB] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
          >
            Red {nextAnimal.name}
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="w-full py-2.5 px-6 rounded-lg bg-[#FFF8EB]/12 hover:bg-[#FFF8EB]/20 text-[#FFF8EB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4 text-[#FFE14D]" />
            <span>Winkel ({hud.bananas.toLocaleString('nl-NL')} bananen)</span>
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full py-2 px-6 rounded-lg text-[#FFE14D]/90 hover:text-[#FFE14D] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Ranglijst</span>
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 px-6 rounded-lg bg-[#FFF8EB]/8 hover:bg-[#FFF8EB]/16 border border-[#FFF8EB]/15 text-[#FFF8EB]/90 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Naar Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
}
