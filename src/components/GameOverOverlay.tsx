import { useEffect, useState } from 'react';
import { Home, RotateCcw, Timer, Trophy } from 'lucide-react';
import {
  fetchSurvivalLeaderboard,
  formatSurvivalTime,
  SurvivalEntry,
} from '../firebase/leaderboard';
import { HudSnapshot } from '../game/types';

interface GameOverOverlayProps {
  hud: HudSnapshot;
  checkpointLevel?: number;
  bestSurvivalSeconds?: number;
  onRestart: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: (tab?: 'score' | 'survival') => void;
  onTitle: () => void;
}

export function GameOverOverlay({
  hud,
  checkpointLevel = 1,
  bestSurvivalSeconds = 0,
  onRestart,
  onOpenShop,
  onOpenLeaderboard,
  onTitle,
}: GameOverOverlayProps) {
  const isSurvival = hud.gameMode === 'survival' || hud.gameMode === 'duo_survivor';
  const showCheckpoint = !isSurvival && hud.gameMode !== 'showdown' && checkpointLevel > 1;
  const runSeconds = Math.floor(hud.survivalSeconds ?? 0);
  const displayBestSec = Math.max(bestSurvivalSeconds, runSeconds);
  const [topSurvivors, setTopSurvivors] = useState<SurvivalEntry[]>([]);

  useEffect(() => {
    if (!isSurvival) return;
    let active = true;
    void fetchSurvivalLeaderboard(5)
      .then((list) => {
        if (active) setTopSurvivors(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isSurvival]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#211309]/72 backdrop-blur-[4px] px-4 py-4 overflow-y-auto">
      <div className="w-full max-w-sm rounded-xl bg-[#3A2314]/95 border border-[#FFF8EB]/18 p-6 sm:p-7 text-center shadow-2xl animate-rise">
        <div className="text-xs font-medium text-[#FFF8EB]/70">
          {isSurvival ? `Overleving · ${hud.mapName}` : hud.mapName}
          {!isSurvival && hud.isNewRecord && (
            <>
              <span className="mx-2 text-[#FFF8EB]/35" aria-hidden="true">
                ·
              </span>
              <span className="text-[#FFE14D] font-semibold">Nieuw record</span>
            </>
          )}
          {isSurvival && runSeconds > 0 && runSeconds >= bestSurvivalSeconds && (
            <>
              <span className="mx-2 text-[#FFF8EB]/35" aria-hidden="true">
                ·
              </span>
              <span className="text-[#84E3B0] font-semibold">Beste tijd!</span>
            </>
          )}
        </div>

        <h2 className="mt-2 font-display text-3xl font-bold text-[#FFF8EB]">
          {isSurvival ? 'Overleefd!' : 'Gevangen!'}
        </h2>

        {isSurvival ? (
          <>
            <div className="mt-4 inline-flex items-center gap-2 font-mono-num text-4xl font-bold tracking-tight text-[#FFE14D]">
              <Timer className="w-7 h-7 text-rose-300" />
              <span>{formatSurvivalTime(runSeconds)}</span>
            </div>
            <div className="mt-1 text-xs text-[#FFF8EB]/65">Jouw overlevingstijd</div>
          </>
        ) : (
          <>
            <div className="mt-5 font-mono-num text-4xl font-bold tracking-tight text-[#FFF8EB]">
              {hud.score.toLocaleString('nl-NL')}
            </div>
            <div className="mt-1 text-xs text-[#FFF8EB]/65">Eindscore</div>
          </>
        )}

        <div className="mt-5 pt-4 border-t border-[#FFF8EB]/12 grid grid-cols-2 gap-y-3 gap-x-6 text-left">
          <div>
            <div className="text-xs text-[#FFF8EB]/62">Bananen</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFE14D]">
              {hud.bananas.toLocaleString('nl-NL')}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#FFF8EB]/62">{isSurvival ? 'Golf bereikt' : 'Bereikt'}</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFF8EB]">
              {isSurvival ? `Golf ${hud.round}` : `Lvl ${hud.level} · R${hud.round}`}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#FFF8EB]/62">Mensen KO</div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFF8EB]">
              {hud.kills}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#FFF8EB]/62">
              {isSurvival ? 'Beste tijd' : 'Beste score'}
            </div>
            <div className="mt-0.5 font-mono-num text-base font-semibold text-[#FFF8EB]">
              {isSurvival
                ? formatSurvivalTime(displayBestSec)
                : hud.highScore.toLocaleString('nl-NL')}
            </div>
          </div>
        </div>

        {isSurvival && topSurvivors.length > 0 && (
          <div className="mt-4 rounded-lg bg-[#24140B] border border-[#FFF8EB]/12 p-3 text-left">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#FFE14D] mb-2">
              Langst overleefd (Top 5)
            </div>
            <div className="space-y-1">
              {topSurvivors.map((e, idx) => (
                <div key={e.uid} className="flex items-center justify-between text-xs">
                  <span className="text-[#FFF8EB]/85 truncate pr-2">
                    <span className="font-mono-num text-[#FFF8EB]/50 mr-1.5">{idx + 1}.</span>
                    {e.displayName}
                  </span>
                  <span className="font-mono-num font-bold text-[#84E3B0] shrink-0">
                    {formatSurvivalTime(e.survivalSeconds)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-6 rounded-lg bg-gradient-to-b from-[#E8711A] via-[#C44D12] to-[#7A320E] hover:brightness-110 active:scale-[0.98] text-[#FFF8EB] text-sm font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {showCheckpoint
                ? `Opnieuw bij checkpoint (Lvl ${checkpointLevel})`
                : isSurvival
                ? 'Opnieuw overleven'
                : 'Opnieuw proberen'}
            </span>
          </button>
          {showCheckpoint && (
            <div className="text-[11px] font-semibold text-[#84E3B0]">
              Laatst geredde dier opgeslagen als checkpoint
            </div>
          )}
          <button
            type="button"
            onClick={() => onOpenLeaderboard(isSurvival ? 'survival' : 'score')}
            className="w-full py-2.5 px-6 rounded-lg bg-[#FFE14D]/18 hover:bg-[#FFE14D]/28 border border-[#FFE14D]/40 text-[#FFE14D] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            <span>{isSurvival ? 'Plaats tijd in Overleving-ranglijst' : 'Ranglijst'}</span>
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
            className="w-full py-2.5 px-6 rounded-lg bg-[#FFF8EB]/8 hover:bg-[#FFF8EB]/16 border border-[#FFF8EB]/15 text-[#FFF8EB]/90 hover:text-[#FFF8EB] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Naar Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
}
