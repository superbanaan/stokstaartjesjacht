import { useState } from 'react';
import { Home, Lock, Sparkles, X } from 'lucide-react';
import {
  getMapById,
  getOutfitHeroNames,
  getUnlockedHeroes,
  HEROES,
  isOutfitCompatible,
  OUTFITS,
  SHIELDS,
  UPGRADE_PRICES,
  WEAPONS,
} from '../game/catalog';
import { HeroId, OutfitId, PlayerProgress, ShieldId, WeaponId } from '../game/types';
import { BananaIcon } from './BananaIcon';
import { HeroAvatar } from './HeroAvatar';

type ShopTab = 'weapons' | 'defense' | 'outfits' | 'heroes';

interface ShopModalProps {
  progress: PlayerProgress;
  currentHp: number;
  maxHp: number;
  inRun: boolean;
  onClose: () => void;
  onGoLobby?: () => void;
  onBuyWeapon: (id: WeaponId) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onBuyShield: (id: ShieldId) => void;
  onEquipShield: (id: ShieldId) => void;
  onBuyOutfit: (id: OutfitId) => void;
  onEquipOutfit: (id: OutfitId) => void;
  onSwitchHero: (id: HeroId) => void;
  onBuyBandage: () => void;
  onBuyExtraLife: () => void;
  onBuyBoots: () => void;
  onBuyDig: () => void;
  onBuyMagnet: () => void;
  onBuyWard: () => void;
  onBuyCrit: () => void;
  onBuyReflex: () => void;
  onBuyRegen: () => void;
  onBuyChiliStart: () => void;
}

function OutfitPreview({ id }: { id: OutfitId }) {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      {/* Background circle */}
      <circle cx="32" cy="32" r="28" fill="#D6A566" />
      {/* Tail */}
      <path d="M16 44 Q10 42 12 34" stroke="#C9A06A" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* Cape behind body */}
      {(id === 'red_cape' || id === 'royal' || id === 'swamp_cloak') && (
        <path
          d="M22 28 L10 52 L54 52 L42 28 Z"
          fill={id === 'royal' ? '#6D3E91' : id === 'swamp_cloak' ? '#365934' : '#C93C2B'}
        />
      )}
      {/* Torso */}
      <ellipse
        cx="32"
        cy="42"
        rx="12"
        ry="13"
        fill={
          id === 'grey_hoodie'
            ? '#6B7280'
            : id === 'safari'
            ? '#637A48'
            : id === 'ninja'
            ? '#2B303A'
            : id === 'swamp_cloak'
            ? '#4B6B42'
            : id === 'volcano_armor'
            ? '#362622'
            : '#E8C89B'
        }
        stroke={id === 'volcano_armor' ? '#F26424' : '#3B2313'}
        strokeWidth="1.6"
      />
      {id === 'volcano_armor' && (
        <path d="M23 39 L32 45 L41 39" fill="none" stroke="#FFA14A" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {/* Grey Hoodie orange chest stripe & pocket & hood cords */}
      {id === 'grey_hoodie' && (
        <>
          <rect x="20.5" y="40" width="23" height="4.5" rx="1.5" fill="#F27D24" />
          <path d="M27 30 L27 39 M37 30 L37 39" stroke="#F27D24" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {/* Default stripes */}
      {id === 'default' && (
        <path d="M22 39 H42 M22 44 H42" stroke="#6E4627" strokeWidth="2.2" />
      )}
      {/* Ears */}
      <circle cx="22" cy="18" r="4.5" fill="#3B2313" />
      <circle cx="42" cy="18" r="4.5" fill="#3B2313" />
      {/* Head */}
      <ellipse cx="32" cy="23" rx="11.5" ry="10.5" fill="#F2D8B3" stroke="#3B2313" strokeWidth="1.6" />
      {/* Grey Hoodie hood outline with vibrant orange trim */}
      {id === 'grey_hoodie' && (
        <>
          <path
            d="M19 25 Q18 9 32 9 Q46 9 45 25"
            fill="none"
            stroke="#6B7280"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M21 25 Q20 12 32 12 Q44 12 43 25"
            fill="none"
            stroke="#F27D24"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
      {/* Safari Hat */}
      {id === 'safari' && (
        <>
          <ellipse cx="32" cy="14" rx="16" ry="5" fill="#E6D6AF" stroke="#5C4B32" strokeWidth="1.5" />
          <path d="M22 14 Q32 4 42 14 Z" fill="#E6D6AF" stroke="#5C4B32" strokeWidth="1.5" />
          <rect x="22" y="12" width="20" height="2.6" fill="#8F7A4D" />
        </>
      )}
      {/* Ninja Headband */}
      {id === 'ninja' && (
        <>
          <rect x="20" y="14" width="24" height="5" rx="1.5" fill="#3B82C4" />
          <path d="M44 16 L54 12 M44 18 L53 21" stroke="#3B82C4" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {/* Royal Crown */}
      {id === 'royal' && (
        <path
          d="M23 15 L25 7 L30 12 L32 5 L34 12 L39 7 L41 15 Z"
          fill="#FFD54F"
          stroke="#9A630F"
          strokeWidth="1.3"
        />
      )}
      {/* Bandit eye patches */}
      <ellipse cx="27.5" cy="23.5" rx="3.8" ry="2.8" fill="#3B2313" />
      <ellipse cx="36.5" cy="23.5" rx="3.8" ry="2.8" fill="#3B2313" />
      <circle cx="27.8" cy="23.2" r="1.1" fill="#FFFFFF" />
      <circle cx="36.8" cy="23.2" r="1.1" fill="#FFFFFF" />
      {/* Nose */}
      <circle cx="32" cy="27.5" r="2.2" fill="#2B180C" />
    </svg>
  );
}

export function ShopModal({
  progress,
  currentHp,
  maxHp,
  inRun,
  onClose,
  onGoLobby,
  onBuyWeapon,
  onEquipWeapon,
  onBuyShield,
  onEquipShield,
  onBuyOutfit,
  onEquipOutfit,
  onSwitchHero,
  onBuyBandage,
  onBuyExtraLife,
  onBuyBoots,
  onBuyDig,
  onBuyMagnet,
  onBuyWard,
  onBuyCrit,
  onBuyReflex,
  onBuyRegen,
  onBuyChiliStart,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('weapons');
  const unlockedHeroes = getUnlockedHeroes(progress.highestLevel);
  const activeHeroId: HeroId = unlockedHeroes.includes(progress.equippedHero)
    ? progress.equippedHero
    : 'meerkat';

  const extraLifePrice =
    progress.extraLivesBought < UPGRADE_PRICES.extraLife.length
      ? UPGRADE_PRICES.extraLife[progress.extraLivesBought]
      : null;
  const bootsPrice =
    progress.bootsLevel < UPGRADE_PRICES.boots.length ? UPGRADE_PRICES.boots[progress.bootsLevel] : null;
  const digPrice =
    progress.digLevel < UPGRADE_PRICES.dig.length ? UPGRADE_PRICES.dig[progress.digLevel] : null;
  const magnetPrice =
    progress.magnetLevel < UPGRADE_PRICES.magnet.length ? UPGRADE_PRICES.magnet[progress.magnetLevel] : null;
  const wardPrice =
    progress.wardLevel < UPGRADE_PRICES.ward.length ? UPGRADE_PRICES.ward[progress.wardLevel] : null;
  const critPrice =
    (progress.critLevel ?? 0) < UPGRADE_PRICES.crit.length ? UPGRADE_PRICES.crit[progress.critLevel ?? 0] : null;
  const reflexPrice =
    (progress.reflexLevel ?? 0) < UPGRADE_PRICES.reflex.length
      ? UPGRADE_PRICES.reflex[progress.reflexLevel ?? 0]
      : null;
  const regenPrice =
    (progress.regenLevel ?? 0) < UPGRADE_PRICES.regen.length
      ? UPGRADE_PRICES.regen[progress.regenLevel ?? 0]
      : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1D1007]/78 backdrop-blur-[4px] p-2.5 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-xl bg-[#3A2314] border border-[#FFF8EB]/18 shadow-2xl overflow-hidden animate-rise">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-[#FFF8EB]/12 shrink-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF8EB] whitespace-nowrap">
              Winkel
            </h2>
            <div className="flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold text-[#FFE14D] whitespace-nowrap">
              <BananaIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>{progress.bananas.toLocaleString('nl-NL')}</span>
            </div>
            <div className="flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold text-[#8BE8FF] whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{(progress.skinPoints ?? 0).toLocaleString('nl-NL')} skinpt</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#E8711A]/25 hover:bg-[#E8711A]/40 border border-[#E8711A]/45 text-xs font-bold text-[#FFE9C7] transition-colors cursor-pointer whitespace-nowrap"
              aria-label="Naar lobby"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Winkel sluiten"
              className="w-9 h-9 flex items-center justify-center rounded-md text-[#FFF8EB]/75 hover:text-[#FFF8EB] hover:bg-[#FFF8EB]/12 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category tabs */}
        <div className="px-6 pt-4 pb-2 shrink-0">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#2B190C] border border-[#FFF8EB]/12">
            {(
              [
                ['weapons', 'Zwaarden'],
                ['defense', 'Schild & Hulp'],
                ['outfits', 'Outfits & Skins'],
                ['heroes', 'Dieren'],
              ] as [ShopTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-[#FFF8EB] text-[#3B2313] font-semibold'
                    : 'text-[#FFF8EB]/75 hover:text-[#FFF8EB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3 touch-pan-y">
          {tab === 'weapons' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WEAPONS.map((w) => {
                const owned = progress.ownedWeapons.includes(w.id);
                const equipped = progress.equippedWeapon === w.id;
                const canAfford = progress.bananas >= w.price;
                return (
                  <div
                    key={w.id}
                    className={`flex flex-col justify-between p-4 rounded-lg border transition-colors ${
                      equipped
                        ? 'bg-[#4C2F1C] border-[#F2B84B]/65'
                        : 'bg-[#2E1B0F]/80 border-[#FFF8EB]/12'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-md bg-[#24140B] flex items-center justify-center shrink-0">
                        <div
                          className="w-6 h-1.5 rounded-full -rotate-45"
                          style={{ backgroundColor: w.bladeColor }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#FFF8EB]">{w.name}</div>
                        <div className="text-xs text-[#FFF8EB]/70 mt-0.5">{w.description}</div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="font-mono-num text-xs font-semibold text-[#FFE14D]">
                        {owned ? 'In bezit' : `${w.price} bananen`}
                      </span>
                      {equipped ? (
                        <span className="text-xs font-semibold text-[#84E3B0] whitespace-nowrap">
                          Actief
                        </span>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => onEquipWeapon(w.id)}
                          className="px-3.5 py-1.5 rounded-md bg-[#FFF8EB]/14 hover:bg-[#FFF8EB]/22 text-xs font-semibold text-[#FFF8EB] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Gebruiken
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyWeapon(w.id)}
                          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            canAfford
                              ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                              : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                          }`}
                        >
                          Kopen
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'defense' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SHIELDS.filter((s) => s.id !== 'none').map((s) => {
                  const owned = progress.ownedShields.includes(s.id);
                  const equipped = progress.equippedShield === s.id;
                  const canAfford = progress.bananas >= s.price;
                  return (
                    <div
                      key={s.id}
                      className={`flex flex-col justify-between p-4 rounded-lg border ${
                        equipped
                          ? 'bg-[#4C2F1C] border-[#4EB5A9]/75'
                          : 'bg-[#2E1B0F]/80 border-[#FFF8EB]/12'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-9 h-10 rounded-b-full rounded-t-sm border-2 shrink-0"
                          style={{ backgroundColor: s.color, borderColor: s.rimColor }}
                        />
                        <div>
                          <div className="text-sm font-semibold text-[#FFF8EB]">{s.name}</div>
                          <div className="text-xs text-[#FFF8EB]/70 mt-0.5">{s.description}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="font-mono-num text-xs font-semibold text-[#FFE14D]">
                          {owned ? 'In bezit' : `${s.price} bananen`}
                        </span>
                        {equipped ? (
                          <span className="text-xs font-semibold text-[#84E3B0] whitespace-nowrap">
                            Actief
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onEquipShield(s.id)}
                            className="px-3.5 py-1.5 rounded-md bg-[#FFF8EB]/14 hover:bg-[#FFF8EB]/22 text-xs font-semibold text-[#FFF8EB] cursor-pointer whitespace-nowrap"
                          >
                            Gebruiken
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyShield(s.id)}
                            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                                : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                            }`}
                          >
                            Kopen
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#FFF8EB]/12 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Bandage */}
                {inRun && (
                  <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                    <div>
                      <div className="text-sm font-semibold text-[#FFF8EB]">Verband</div>
                      <div className="text-xs text-[#FFF8EB]/70">
                        Herstelt +1 leven ({currentHp}/{maxHp})
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={currentHp >= maxHp || progress.bananas < UPGRADE_PRICES.bandage}
                      onClick={onBuyBandage}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        currentHp < maxHp && progress.bananas >= UPGRADE_PRICES.bandage
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      {currentHp >= maxHp ? 'Vol' : <><BananaIcon className="w-3.5 h-3.5" />{UPGRADE_PRICES.bandage}</>}
                    </button>
                  </div>
                )}

                {/* Extra max life */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Extra leven</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Permanent +1 max leven ({3 + progress.extraLivesBought}/5)
                    </div>
                  </div>
                  {extraLifePrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < extraLifePrice}
                      onClick={onBuyExtraLife}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= extraLifePrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {extraLifePrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Boots */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Snelle laarzen</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      +14% loopsnelheid ({progress.bootsLevel}/{UPGRADE_PRICES.boots.length})
                    </div>
                  </div>
                  {bootsPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < bootsPrice}
                      onClick={onBuyBoots}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= bootsPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {bootsPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Dig Claws */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Graafklauwen</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Snellere & sterkere special ({progress.digLevel}/{UPGRADE_PRICES.dig.length})
                    </div>
                  </div>
                  {digPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < digPrice}
                      onClick={onBuyDig}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= digPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {digPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Magnet */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Bananenmagneet</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Trekt bananen van verder aan ({progress.magnetLevel}/2)
                    </div>
                  </div>
                  {magnetPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < magnetPrice}
                      onClick={onBuyMagnet}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= magnetPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {magnetPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Status Ward Amulet */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Vuurvast amulet</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Verkort gif, brand &amp; duizelig ({progress.wardLevel}/2)
                    </div>
                  </div>
                  {wardPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < wardPrice}
                      onClick={onBuyWard}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= wardPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {wardPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Crit Chance */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Scherpe blik</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      +8% kans op kritieke klap ({progress.critLevel ?? 0}/{UPGRADE_PRICES.crit.length})
                    </div>
                  </div>
                  {critPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < critPrice}
                      onClick={onBuyCrit}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= critPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {critPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Reflexes */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Reflexen</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Snellere aanvallen ({progress.reflexLevel ?? 0}/{UPGRADE_PRICES.reflex.length})
                    </div>
                  </div>
                  {reflexPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < reflexPrice}
                      onClick={onBuyReflex}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= reflexPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {reflexPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Regen */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Honingdauw</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Herstelt leven tussen rondes ({progress.regenLevel ?? 0}/{UPGRADE_PRICES.regen.length})
                    </div>
                  </div>
                  {regenPrice !== null ? (
                    <button
                      type="button"
                      disabled={progress.bananas < regenPrice}
                      onClick={onBuyRegen}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= regenPrice
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {regenPrice}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#84E3B0]">Max</span>
                  )}
                </div>

                {/* Chili Start */}
                <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#2E1B0F]/80 border border-[#FFF8EB]/12">
                  <div>
                    <div className="text-sm font-semibold text-[#FFF8EB]">Peperstart</div>
                    <div className="text-xs text-[#FFF8EB]/70">
                      Start elk level met 5s Razernij
                    </div>
                  </div>
                  {progress.chiliStartOwned ? (
                    <span className="text-xs font-semibold text-[#84E3B0]">Actief</span>
                  ) : (
                    <button
                      type="button"
                      disabled={progress.bananas < UPGRADE_PRICES.chiliStart}
                      onClick={onBuyChiliStart}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold font-mono-num whitespace-nowrap inline-flex items-center gap-1 ${
                        progress.bananas >= UPGRADE_PRICES.chiliStart
                          ? 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                          : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                      }`}
                    >
                      <BananaIcon className="w-3.5 h-3.5" />
                      {UPGRADE_PRICES.chiliStart}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'outfits' && (
            <div className="space-y-4">
              <div className="text-xs text-[#FFF8EB]/70">
                Universele outfits passen op elk dier. Exclusieve skins passen alleen op bepaalde helden!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {OUTFITS.map((o) => {
                  const owned = progress.ownedOutfits.includes(o.id);
                  const compatible = isOutfitCompatible(o.id, activeHeroId);
                  const allowedNames = getOutfitHeroNames(o);
                  const previewHeroId: HeroId = compatible
                    ? activeHeroId
                    : o.allowedHeroes?.[0] ?? activeHeroId;
                  const firstUnlockedAllowed = o.allowedHeroes?.find((hId) =>
                    unlockedHeroes.includes(hId)
                  );
                  const equipped = progress.equippedOutfit === o.id && compatible;
                  const usesSkinPts = typeof o.skinPointsPrice === 'number' && o.skinPointsPrice > 0;
                  const canAfford = usesSkinPts
                    ? (progress.skinPoints ?? 0) >= o.skinPointsPrice!
                    : progress.bananas >= o.price;
                  return (
                    <div
                      key={o.id}
                      className={`flex flex-col justify-between p-4 rounded-lg border ${
                        equipped
                          ? 'bg-[#4C2F1C] border-[#F27D24]/80'
                          : !compatible
                          ? 'bg-[#26160D]/80 border-[#FFF8EB]/10 opacity-85'
                          : usesSkinPts
                          ? 'bg-[#281A33]/85 border-[#8BE8FF]/35'
                          : o.id === 'grey_hoodie'
                          ? 'bg-[#2E1B0F]/90 border-[#F27D24]/40'
                          : 'bg-[#2E1B0F]/80 border-[#FFF8EB]/12'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        {previewHeroId === 'meerkat' && o.id === 'grey_hoodie' ? (
                          <OutfitPreview id={o.id} />
                        ) : (
                          <HeroAvatar heroId={previewHeroId} outfit={o.id} size={50} />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#FFF8EB]">
                            {o.name}
                            {o.badge && (
                              <span
                                className={`ml-2 text-[11px] font-medium ${
                                  usesSkinPts ? 'text-[#8BE8FF]' : 'text-[#F27D24]'
                                }`}
                              >
                                · {o.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#FFF8EB]/72 mt-0.5 leading-snug">
                            {o.description}
                          </div>
                          <div
                            className={`mt-1 text-[10px] font-bold ${
                              allowedNames.length > 0
                                ? compatible
                                  ? 'text-[#84E3B0]'
                                  : 'text-[#FDBA74]'
                                : 'text-[#FFF8EB]/50'
                            }`}
                          >
                            {allowedNames.length > 0
                              ? `Alleen: ${allowedNames.join(', ')}`
                              : 'Past op alle helden'}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <span
                          className={`font-mono-num text-xs font-semibold inline-flex items-center gap-1 ${
                            usesSkinPts && !owned ? 'text-[#8BE8FF]' : 'text-[#FFE14D]'
                          }`}
                        >
                          {owned ? (
                            'In bezit'
                          ) : usesSkinPts ? (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              {o.skinPointsPrice} skinpt
                            </>
                          ) : (
                            `${o.price} bananen`
                          )}
                        </span>
                        {equipped ? (
                          <span className="text-xs font-semibold text-[#84E3B0] whitespace-nowrap">
                            Aan
                          </span>
                        ) : owned && !compatible ? (
                          firstUnlockedAllowed ? (
                            <button
                              type="button"
                              onClick={() => {
                                onSwitchHero(firstUnlockedAllowed);
                                onEquipOutfit(o.id);
                              }}
                              className="px-3 py-1.5 rounded-md bg-orange-500/25 border border-orange-400/50 hover:bg-orange-500/35 text-[11px] font-semibold text-orange-200 cursor-pointer whitespace-nowrap"
                            >
                              Wissel naar {HEROES.find((h) => h.id === firstUnlockedAllowed)?.name}
                            </button>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#FDBA74] whitespace-nowrap">
                              Andere held nodig
                            </span>
                          )
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onEquipOutfit(o.id)}
                            className="px-3.5 py-1.5 rounded-md bg-[#FFF8EB]/14 hover:bg-[#FFF8EB]/22 text-xs font-semibold text-[#FFF8EB] cursor-pointer whitespace-nowrap"
                          >
                            Aandoen
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyOutfit(o.id)}
                            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                              canAfford
                                ? usesSkinPts
                                  ? 'bg-[#2C7C91] hover:bg-[#236578] text-[#FFF8EB] cursor-pointer'
                                  : 'bg-[#C9422B] hover:bg-[#B23621] text-[#FFF8EB] cursor-pointer'
                                : 'bg-[#FFF8EB]/10 text-[#FFF8EB]/40 cursor-not-allowed'
                            }`}
                          >
                            {usesSkinPts ? 'Vrijschakelen' : 'Kopen'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'heroes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HEROES.map((h, idx) => {
                const unlocked = unlockedHeroes.includes(h.id);
                const equipped = progress.equippedHero === h.id || (!unlockedHeroes.includes(progress.equippedHero) && h.id === 'meerkat');
                const mapDef = getMapById(h.mapId);
                return (
                  <div
                    key={h.id}
                    className={`flex flex-col justify-between p-4 rounded-lg border ${
                      equipped
                        ? 'bg-[#4C2F1C] border-[#FFE14D]/75'
                        : unlocked
                        ? 'bg-[#2E1B0F]/85 border-[#FFF8EB]/14'
                        : 'bg-[#24150B]/70 border-[#FFF8EB]/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative w-[50px] h-[50px] shrink-0 flex items-center justify-center rounded-full overflow-hidden">
                        <HeroAvatar
                          heroId={h.id}
                          outfit={unlocked ? progress.equippedOutfit : 'default'}
                          size={50}
                          blurred={!unlocked}
                        />
                        {!unlocked && (
                          <Lock className="w-4 h-4 text-[#FFF8EB]/85 absolute drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#FFF8EB] flex items-center gap-1.5">
                          <span className={!unlocked ? 'opacity-55 blur-[0.8px]' : ''}>
                            {unlocked ? h.name : '???'}
                          </span>
                          <span className="text-[11px] font-mono-num text-[#FFF8EB]/50">
                            {idx + 1}
                          </span>
                        </div>
                        {unlocked ? (
                          <>
                            <div className="text-[11px] text-[#FFE14D]/90 mt-0.5">
                              {h.basicName} · {h.specialName}
                            </div>
                            <div className="text-xs text-[#FFF8EB]/70 mt-1 leading-snug">
                              {h.specialDesc}
                            </div>
                          </>
                        ) : (
                          <div className="text-xs text-[#FFF8EB]/50 mt-1 leading-snug">
                            Nog niet vrijgespeeld
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#FFF8EB]/65 inline-flex items-center gap-1">
                        {!unlocked && <Lock className="w-3 h-3" />}
                        {unlocked ? mapDef.name : `Map ${mapDef.index} · ${mapDef.name} (Lvl ${h.unlockLevel})`}
                      </span>
                      {equipped ? (
                        <span className="text-xs font-semibold text-[#84E3B0] whitespace-nowrap">
                          Actief
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSwitchHero(h.id)}
                          className="px-3.5 py-1.5 rounded-md bg-[#C9422B] hover:bg-[#B23621] text-xs font-semibold text-[#FFF8EB] cursor-pointer whitespace-nowrap"
                        >
                          Kiezen
                        </button>
                      ) : (
                        <span className="text-xs text-[#FFF8EB]/40 whitespace-nowrap">
                          Gesloten
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#FFF8EB]/12 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-lg bg-[#FFF8EB] hover:bg-[#F2E5C6] text-[#3B2313] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Klaar
          </button>
        </div>
      </div>
    </div>
  );
}
