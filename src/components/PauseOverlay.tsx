import { Home, ShoppingBag, SlidersHorizontal, Smartphone, Trophy } from 'lucide-react';
import { getHeroById } from '../game/catalog';
import { HeroId, OutfitId } from '../game/types';
import { HeroAvatar } from './HeroAvatar';

interface PauseOverlayProps {
  unlockedHeroes: HeroId[];
  equippedHero: HeroId;
  equippedOutfit: OutfitId;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onSwitchHero: (id: HeroId) => void;
  onResume: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenAudio: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseOverlay({
  unlockedHeroes,
  equippedHero,
  equippedOutfit,
  showTouchControls,
  onToggleTouchControls,
  onSwitchHero,
  onResume,
  onOpenShop,
  onOpenLeaderboard,
  onOpenAudio,
  onRestart,
  onTitle,
}: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#211309]/70 backdrop-blur-[3px] px-4">
      <div className="w-full max-w-xs text-center rounded-xl bg-[#3A2314]/96 border border-[#FFF8EB]/18 p-6 shadow-2xl animate-rise max-h-[90dvh] overflow-y-auto touch-pan-y">
        <h2 className="font-display text-3xl font-bold text-[#FFF8EB]">Gepauzeerd</h2>

        {unlockedHeroes.length > 1 && (
          <div className="mt-4 pt-4 border-t border-[#FFF8EB]/12">
            <div className="text-[11px] font-medium text-[#FFF8EB]/68 mb-2">
              Speelbaar dier
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {unlockedHeroes.map((id) => {
                const h = getHeroById(id);
                const active = equippedHero === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSwitchHero(id)}
                    title={`${h.name} — ${h.specialName}`}
                    className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4C2F1C] border-[#FFE14D]'
                        : 'bg-[#2B190C] border-[#FFF8EB]/15 hover:border-[#FFF8EB]/40'
                    }`}
                  >
                    <HeroAvatar heroId={id} outfit={equippedOutfit} size={34} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-5 rounded-lg bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Hervatten
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="w-full py-2.5 px-5 rounded-lg bg-[#FFF8EB]/12 hover:bg-[#FFF8EB]/20 text-[#FFF8EB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4 text-[#FFE14D]" />
            <span>Winkel &amp; Skins</span>
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full py-2.5 px-5 rounded-lg bg-[#FFE14D]/15 hover:bg-[#FFE14D]/25 border border-[#FFE14D]/35 text-[#FFE14D] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            <span>Ranglijst</span>
          </button>
          <button
            type="button"
            onClick={onOpenAudio}
            className="w-full py-2.5 px-5 rounded-lg bg-[#FFF8EB]/10 hover:bg-[#FFF8EB]/18 text-[#FFF8EB] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#84E3B0]" />
            <span>Geluid &amp; Sfeer</span>
          </button>
          <button
            type="button"
            onClick={onToggleTouchControls}
            className="w-full py-2 px-5 rounded-lg bg-[#FFF8EB]/8 hover:bg-[#FFF8EB]/15 text-[#FFF8EB]/90 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#8BE8FF]" />
            <span>Telefoonknoppen: {showTouchControls ? 'Aan' : 'Uit'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2 px-5 rounded-lg text-[#FFF8EB]/80 hover:text-[#FFF8EB] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Opnieuw starten
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 px-5 rounded-lg bg-[#FFF8EB]/8 hover:bg-[#FFF8EB]/16 border border-[#FFF8EB]/15 text-[#FFF8EB]/90 hover:text-[#FFF8EB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Naar Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
}
