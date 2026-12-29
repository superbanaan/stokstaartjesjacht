import { Flame, Heart, Home, Pause, Shield, ShoppingBag, SlidersHorizontal, Swords, Timer, Volume2, VolumeX } from 'lucide-react';
import { formatSurvivalTime } from '../firebase/leaderboard';
import { HudSnapshot } from '../game/types';
import { BananaIcon } from './BananaIcon';
import { HeroAvatar } from './HeroAvatar';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenAudio: () => void;
  onPause: () => void;
  onOpenShop: () => void;
  onCycleHero: () => void;
  onGoLobby: () => void;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onOpenAudio,
  onPause,
  onOpenShop,
  onCycleHero,
  onGoLobby,
}: GameHudProps) {
  const canSwitch = hud.unlockedHeroes.length > 1;
  const bossRatio = hud.bossMaxHp > 0 ? Math.max(0, Math.min(1, hud.bossHp / hud.bossMaxHp)) : 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center">
      <div className="w-full px-4 sm:px-6 pt-3 pb-5 bg-gradient-to-b from-[#1E140C]/88 via-[#1E140C]/48 to-transparent flex items-center justify-between gap-3">
        {/* Left: Lives, Shield & Hero Special gauge */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 shrink-0">
          <div className="flex items-center gap-1" aria-label={`Levens ${hud.hp} van ${hud.maxHp}`}>
            {Array.from({ length: hud.maxHp }).map((_, idx) => {
              const filled = idx < hud.hp;
              return (
                <Heart
                  key={idx}
                  className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${
                    filled ? 'text-[#E85A42] fill-[#E85A42]' : 'text-[#FFF8EB]/25 fill-transparent'
                  }`}
                />
              );
            })}
            <span className="font-mono-num text-xs font-semibold text-[#FFF8EB]/90 ml-1">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          {hud.maxShieldCharges > 0 && (
            <div className="flex items-center gap-1 text-xs font-mono-num font-semibold text-[#7AD9CC] whitespace-nowrap">
              <Shield className="w-3.5 h-3.5" />
              <span>
                {hud.shieldCharges}/{hud.maxShieldCharges}
              </span>
            </div>
          )}

          <div className="hidden md:flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#FFF8EB]/75 whitespace-nowrap">
              {hud.heroSpecialName}
            </span>
            <div className="w-14 h-1.5 bg-[#FFF8EB]/22 overflow-hidden rounded-sm">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.round(hud.burrowReadyRatio * 100)}%`,
                  backgroundColor: hud.burrowReadyRatio >= 0.99 ? '#4EB5A9' : '#F2B84B',
                }}
              />
            </div>
          </div>

          {hud.frenzyTimer > 0 && (
            <div className="hidden lg:flex items-center gap-1 font-mono-num text-xs font-semibold text-[#FF8A5C] whitespace-nowrap">
              <Flame className="w-3.5 h-3.5" />
              <span>{Math.ceil(hud.frenzyTimer)}s</span>
            </div>
          )}
        </div>

        {/* Center: Map, Mode, Round & Animal */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {hud.gameMode === 'showdown' ? (
            <div className="flex items-center gap-2 rounded-lg border border-orange-400/50 bg-[#2d170b]/90 px-3 py-1 text-xs font-black text-amber-100 shadow">
              <Swords className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span className="text-emerald-300">Jij {hud.showdownMyKos ?? 0}</span>
              <span className="text-amber-300/60">–</span>
              <span className="text-orange-300">
                {hud.showdownOppKos ?? 0} {hud.isBotShowdown ? 'BOT' : hud.showdownOpponentName ?? 'Vriend'}
              </span>
              {(hud.showdownTargetRounds ?? 0) > 0 && (
                <span className="text-[10px] font-bold text-amber-200/75">
                  (tot {hud.showdownTargetRounds})
                </span>
              )}
              {hud.showdownTimeLeftSeconds !== null && hud.showdownTimeLeftSeconds !== undefined && (
                <span className="inline-flex items-center gap-1 rounded bg-black/35 px-1.5 py-0.5 font-mono-num text-[11px] text-sky-300">
                  <Timer className="w-3 h-3" />
                  {formatSurvivalTime(hud.showdownTimeLeftSeconds)}
                </span>
              )}
            </div>
          ) : hud.gameMode === 'survival' || hud.gameMode === 'duo_survivor' ? (
            <>
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/45 bg-[#2d170b]/90 px-2.5 py-1 text-xs sm:text-sm font-black font-mono-num text-[#FFE14D] shadow whitespace-nowrap">
                <Timer className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>{formatSurvivalTime(hud.survivalSeconds ?? 0)}</span>
              </div>
              <span className="text-[#FFF8EB]/30 text-xs hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <div className="hidden sm:block text-xs font-bold text-[#FFF8EB]/90 whitespace-nowrap">
                {hud.gameMode === 'duo_survivor' ? 'Duo' : 'Overleving'} · Golf {hud.round}
              </div>
              {hud.gameMode === 'duo_survivor' && hud.duoPartnerName && (
                <div
                  className={`hidden md:inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-black whitespace-nowrap ${
                    hud.duoPartnerDown
                      ? 'border-red-400/50 bg-red-950/60 text-red-200'
                      : 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200'
                  }`}
                >
                  <span>{hud.duoPartnerName}:</span>
                  <span>
                    {hud.duoPartnerDown
                      ? 'Neer'
                      : `${hud.duoPartnerHp ?? 0}/${hud.duoPartnerMaxHp || '?'} ♥`}
                  </span>
                </div>
              )}
              <span className="text-[#FFF8EB]/30 text-xs hidden md:inline" aria-hidden="true">
                ·
              </span>
              <div className="hidden md:block font-mono-num text-xs text-[#FFE394] whitespace-nowrap">
                Nog {hud.enemiesRemaining}
              </div>
            </>
          ) : (
            <>
              <div className="hidden lg:block text-xs font-medium text-[#FFF8EB]/78 whitespace-nowrap">
                {hud.mapName}
              </div>
              <span className="text-[#FFF8EB]/30 text-xs hidden lg:inline" aria-hidden="true">
                ·
              </span>
              <div className="text-xs sm:text-sm font-semibold text-[#FFF8EB] whitespace-nowrap">
                Ronde {hud.round}/{hud.totalRounds}
              </div>
              <span className="text-[#FFF8EB]/30 text-xs hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <div className="hidden sm:block text-xs text-[#FFF8EB]/88 whitespace-nowrap">
                {hud.animalName}
              </div>
              <span className="text-[#FFF8EB]/30 text-xs hidden md:inline" aria-hidden="true">
                ·
              </span>
              <div className="hidden md:block font-mono-num text-xs text-[#FFE394] whitespace-nowrap">
                Nog {hud.enemiesRemaining}
              </div>
            </>
          )}
        </div>

        {/* Right: Quick Hero Switch, Bananas, Shop, Audio, Mute & Pause */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={canSwitch ? onCycleHero : onOpenShop}
            aria-label={canSwitch ? 'Wissel dier (Q)' : 'Dieren bekijken'}
            title={canSwitch ? 'Wissel dier (Q of 1–0)' : 'Ontgrendel meer dieren op nieuwe maps'}
            className="hidden sm:flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-md bg-[#FFF8EB]/12 hover:bg-[#FFF8EB]/22 text-xs font-semibold text-[#FFF8EB] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <HeroAvatar heroId={hud.heroId} outfit={hud.equippedOutfit} size={22} />
            <span>{hud.heroName}</span>
            {canSwitch && <span className="text-[10px] text-[#FFE14D] font-mono-num">Q</span>}
          </button>

          <div className="flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold text-[#FFE14D] mr-0.5 whitespace-nowrap">
            <BananaIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            <span>{hud.bananas.toLocaleString('nl-NL')}</span>
          </div>

          <button
            type="button"
            onClick={onOpenShop}
            aria-label="Winkel openen"
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md bg-[#FFF8EB]/12 hover:bg-[#FFF8EB]/20 text-xs font-semibold text-[#FFF8EB] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#FFE14D]" />
            <span className="hidden sm:inline">Winkel</span>
          </button>

          <button
            type="button"
            onClick={onGoLobby}
            aria-label="Terug naar lobby"
            title="Terug naar lobby"
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md bg-[#E8711A]/25 hover:bg-[#E8711A]/40 border border-[#E8711A]/45 text-xs font-bold text-[#FFE9C7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5 text-[#FFC58F]" />
            <span className="hidden sm:inline">Lobby</span>
          </button>

          <button
            type="button"
            onClick={onOpenAudio}
            aria-label="Geluid instellen"
            className="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 items-center justify-center rounded-md text-[#FFF8EB]/85 hover:text-[#FFF8EB] hover:bg-[#FFF8EB]/12 transition-colors cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Geluid aanzetten' : 'Geluid uitzetten'}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-md text-[#FFF8EB]/85 hover:text-[#FFF8EB] hover:bg-[#FFF8EB]/12 transition-colors cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Spel pauzeren"
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-md text-[#FFF8EB]/85 hover:text-[#FFF8EB] hover:bg-[#FFF8EB]/12 transition-colors cursor-pointer shrink-0"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Showdown Opponent Health Bar */}
      {hud.gameMode === 'showdown' && (hud.showdownOppMaxHp ?? 0) > 0 && (
        <div className="mt-1 w-full max-w-sm px-4">
          <div className="rounded-lg bg-[#21120A]/88 border border-orange-400/50 px-3.5 py-2 shadow-lg">
            <div className="flex items-center justify-between text-xs font-bold text-orange-300 mb-1">
              <span>{hud.showdownOpponentName ?? 'Tegenstander'}</span>
              <span className="font-mono-num text-[#FFF8EB]">
                {Math.max(0, hud.showdownOppHp ?? 0)}/{hud.showdownOppMaxHp}
              </span>
            </div>
            <div className="w-full h-2 bg-[#FFF8EB]/18 rounded-sm overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E8711A] to-[#FFD54F] transition-all duration-100"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, Math.round(((hud.showdownOppHp ?? 0) / (hud.showdownOppMaxHp || 1)) * 100))
                  )}%`,
                }}
              />
            </div>
            {hud.showdownWinner && (
              <div className="mt-1.5 text-center text-xs font-black text-amber-300">
                Winnaar: {hud.showdownWinner}!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active Boss Health Bar */}
      {hud.bossName && hud.bossMaxHp > 0 && (
        <div className="mt-1 w-full max-w-sm px-4">
          <div className="rounded-lg bg-[#21120A]/85 border border-[#FFD54F]/50 px-3.5 py-2 shadow-lg">
            <div className="flex items-center justify-between text-xs font-semibold text-[#FFE14D] mb-1">
              <span>{hud.bossName}</span>
              <span className="font-mono-num text-[#FFF8EB]">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-2 bg-[#FFF8EB]/18 rounded-sm overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#C9422B] to-[#FFD54F] transition-all duration-100"
                style={{ width: `${Math.round(bossRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Active Side Effects (clean unboxed inline text) */}
      {hud.activeStatuses.length > 0 && (
        <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 px-4 text-[11px] font-semibold tracking-wide drop-shadow-[0_1px_5px_rgba(20,10,4,0.9)]">
          {hud.activeStatuses.map((st, idx) => (
            <span key={st.id} className="inline-flex items-center gap-2 whitespace-nowrap">
              {idx > 0 && (
                <span aria-hidden="true" className="text-[#FFF8EB]/35">
                  ·
                </span>
              )}
              <span
                style={{
                  color:
                    st.id === 'poison'
                      ? '#9CF067'
                      : st.id === 'burn'
                      ? '#FF9642'
                      : st.id === 'dizzy'
                      ? '#FFE14D'
                      : st.id === 'mud'
                      ? '#D9B38C'
                      : st.id === 'ice'
                      ? '#A8E6FF'
                      : st.id === 'exhausted'
                      ? '#C2D6E8'
                      : '#FFE875',
                }}
              >
                {st.label}
                {st.seconds > 0 && <span className="font-mono-num ml-1 opacity-90">{st.seconds}s</span>}
              </span>
            </span>
          ))}
        </div>
      )}

      {hud.waveBanner && (
        <div className="mt-3 animate-rise text-center px-4">
          <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFF8EB] drop-shadow-[0_3px_12px_rgba(38,20,8,0.85)]">
            {hud.waveBanner}
          </div>
        </div>
      )}
    </div>
  );
}
