import { Home, Volume2, VolumeX, X } from 'lucide-react';
import { AudioSettings, SfxStyle } from '../game/types';

interface AudioSettingsModalProps {
  settings: AudioSettings;
  mapName: string;
  onChange: (partial: Partial<AudioSettings>) => void;
  onTestSfx: () => void;
  onClose: () => void;
  onGoLobby?: () => void;
}

const SFX_STYLES: { id: SfxStyle; label: string }[] = [
  { id: 'classic', label: 'Klassiek' },
  { id: 'punchy', label: 'Krachtig' },
  { id: 'soft', label: 'Zacht' },
];

export function AudioSettingsModal({
  settings,
  mapName,
  onChange,
  onTestSfx,
  onClose,
  onGoLobby,
}: AudioSettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1007]/78 backdrop-blur-[4px] p-4">
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-xl bg-[#3A2314] border border-[#FFF8EB]/20 shadow-2xl overflow-hidden animate-rise">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#FFF8EB]/12 shrink-0">
          <div className="flex items-center gap-2.5">
            {settings.muted ? (
              <VolumeX className="w-5 h-5 text-[#E85A42]" />
            ) : (
              <Volume2 className="w-5 h-5 text-[#FFE14D]" />
            )}
            <h2 className="font-display text-xl font-bold text-[#FFF8EB]">Geluid &amp; Sfeer</h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onGoLobby ?? onClose}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md bg-[#E8711A]/25 hover:bg-[#E8711A]/40 border border-[#E8711A]/45 text-xs font-bold text-[#FFE9C7] transition-colors cursor-pointer"
              aria-label="Naar lobby"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Lobby</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Geluid sluiten"
              className="w-9 h-9 flex items-center justify-center rounded-md text-[#FFF8EB]/75 hover:text-[#FFF8EB] hover:bg-[#FFF8EB]/12 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 touch-pan-y">
          {/* Master Mute */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#FFF8EB]">Alle geluid</div>
              <div className="text-xs text-[#FFF8EB]/65">Zet alles snel aan of stil</div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ muted: !settings.muted })}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                settings.muted
                  ? 'bg-[#C9422B] text-[#FFF8EB]'
                  : 'bg-[#4EB5A9] text-[#142B28]'
              }`}
            >
              {settings.muted ? 'Gedempt' : 'Aan'}
            </button>
          </div>

          {/* SFX Volume */}
          <div className="space-y-2 pt-3 border-t border-[#FFF8EB]/10">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#FFF8EB]">Speciale effecten (SFX)</span>
              <span className="font-mono-num text-[#FFE14D]">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) => onChange({ sfxVolume: Number(e.target.value) / 100, muted: false })}
                className="flex-1 accent-[#FFE14D] h-2 cursor-pointer"
                aria-label="Volume geluidseffecten"
              />
              <button
                type="button"
                onClick={onTestSfx}
                className="px-3 py-1.5 rounded-md bg-[#FFF8EB]/12 hover:bg-[#FFF8EB]/22 text-xs font-semibold text-[#FFF8EB] cursor-pointer whitespace-nowrap"
              >
                Test
              </button>
            </div>
          </div>

          {/* SFX Style Pack */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#FFF8EB]">Klankstijl effecten</div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#2B190C] border border-[#FFF8EB]/12">
              {SFX_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    onChange({ sfxStyle: st.id });
                    setTimeout(onTestSfx, 30);
                  }}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    settings.sfxStyle === st.id
                      ? 'bg-[#FFE14D] text-[#2B190C]'
                      : 'text-[#FFF8EB]/75 hover:text-[#FFF8EB]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ambient Soundscape */}
          <div className="space-y-2 pt-3 border-t border-[#FFF8EB]/10">
            <div className="flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-[#FFF8EB]">Achtergrondgeluid</div>
                <div className="text-[11px] text-[#FFF8EB]/60">Natuursfeer van {mapName}</div>
              </div>
              <span className="font-mono-num text-[#84E3B0]">{Math.round(settings.ambientVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.ambientVolume * 100)}
              onChange={(e) =>
                onChange({ ambientVolume: Number(e.target.value) / 100, ambientEnabled: true, muted: false })
              }
              className="w-full accent-[#84E3B0] h-2 cursor-pointer"
              aria-label="Volume achtergrondgeluid"
            />
          </div>

          {/* Individual Toggles */}
          <div className="space-y-2.5 pt-3 border-t border-[#FFF8EB]/10">
            {(
              [
                ['ambientEnabled', 'Omgevingsgeluiden', 'Wind, vogels, kikkers & lava per map'],
                ['combatSounds', 'Gevechtseffecten', 'Slagen, klappen, schilden & specials'],
                ['uiSounds', 'Menu- & beloningsgeluiden', 'Bananen, kooi openbreken & aankopen'],
                ['footstepSounds', 'Voetstappen', 'Zachte loopgeluiden per ondergrond'],
              ] as [keyof AudioSettings, string, string][]
            ).map(([key, title, desc]) => {
              const active = Boolean(settings[key]);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ [key]: !active } as Partial<AudioSettings>)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg bg-[#2B190C]/70 hover:bg-[#2B190C] border border-[#FFF8EB]/10 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#FFF8EB]">{title}</div>
                    <div className="text-[11px] text-[#FFF8EB]/60">{desc}</div>
                  </div>
                  <span
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      active ? 'bg-[#4EB5A9] justify-end' : 'bg-[#FFF8EB]/18 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-[#FFF8EB] shadow-sm" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#FFF8EB]/12 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-lg bg-[#FFF8EB] hover:bg-[#F2E5C6] text-[#3B2313] text-sm font-semibold cursor-pointer"
          >
            Klaar
          </button>
        </div>
      </div>
    </div>
  );
}
