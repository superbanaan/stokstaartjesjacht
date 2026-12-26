import { Trophy } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameOverOverlayProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onTitle: () => void;
}

export function GameOverOverlay({
  hud,
  onRestart,
  onOpenShop,
  onOpenLeaderboard,
  onTitle,
}: GameOverOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#211309]/72 backdrop-blur-[4px] px-6">
      <div className="w-full max-w-sm rounded-xl bg-[#3A2314]/95 border border-[#FFF8EB]/18 p-7 sm:p-8 text-center shadow-2xl animate-rise">
        <div className="text-xs font-medium text-[#FFF8EB]/70">
          {hud.mapName}
          {hud.isNewRecord && (
            <>
              <span className="mx-2 text-[#FFF8EB]/35" aria-hidden="true">
                ·
              </span>
              <span className="text-[#FFE14D] font-semibold">Nieuw record</span>
            </>
          )}
        </div>

        <h2 className="mt-2 font-display text-3xl font-bold text-[#FFF8EB]">
          Gevangen!
        </h2>

        <div className="mt-5 font-mono-num text-4xl font-bold tracking-tight text-[#FFF8EB]">
          {hud.score.toLocaleString('nl-NL')}
        </div>
        <div className="mt-1 text-xs text-[#FFF8EB]/65">Eindscore</div>

        <div className="mt-6 pt-5 border-t border-[#FFF8EB]/12 grid grid-cols-2 gap-y-4 gap-x-6 text-left">
          <div>
            <div className="text-xs text-[#FFF8EB]/62">Bananen</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFE14D]">
              {hud.bananas.toLocaleString('nl-NL')}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#FFF8EB]/62">Bereikt</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFF8EB]">
              Lvl {hud.level} · R{hud.round}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#FFF8EB]/62">Mensen KO</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFF8EB]">
              {hud.kills}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#FFF8EB]/62">Beste score</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFF8EB]">
              {hud.highScore.toLocaleString('nl-NL')}
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-6 rounded-lg bg-[#C9422B] hover:bg-[#B23621] active:scale-[0.98] text-[#FFF8EB] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
          >
            Opnieuw proberen
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="w-full py-2.5 px-6 rounded-lg bg-[#FFE14D]/18 hover:bg-[#FFE14D]/28 border border-[#FFE14D]/40 text-[#FFE14D] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            <span>Ranglijst</span>
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="w-full py-2.5 px-6 rounded-lg bg-[#FFF8EB]/12 hover:bg-[#FFF8EB]/20 text-[#FFF8EB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Winkel &amp; Dieren
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 px-6 rounded-lg text-[#FFF8EB]/75 hover:text-[#FFF8EB] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Terug naar start
          </button>
        </div>
      </div>
    </div>
  );
}
