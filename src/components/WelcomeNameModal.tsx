import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ProfileIcon } from './ProfileIcon';

interface WelcomeNameModalProps {
  open: boolean;
  initialName?: string;
  onConfirm: (displayName: string) => void;
}

export const WelcomeNameModal: React.FC<WelcomeNameModalProps> = ({
  open,
  initialName = '',
  onConfirm,
}) => {
  const [rawName, setRawName] = useState(
    initialName && initialName !== 'Stokstaart' ? initialName : ''
  );
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = rawName
      .replace(/[^a-zA-Z0-9_\- .]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24);
    if (cleaned.length < 2) {
      setError('Vul een naam in van minstens 2 letters of cijfers.');
      return;
    }
    setError(null);
    onConfirm(cleaned);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-amber-300/40 bg-[#1e150e] p-6 text-[#fff6e5] shadow-2xl animate-rise"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-orange-400/70 bg-[#2d1c11] shadow-lg">
            <ProfileIcon iconId="hoodie_meerkat" size={44} />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#fff8eb]">
            Welkom bij Dierenwacht!
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-100/75 max-w-xs">
            Kies jouw vaste spelersnaam. Die wordt altijd automatisch gebruikt bij al je scores, clubs, vrienden en duels.
          </p>
        </div>

        <div className="mt-5 space-y-2">
          <label
            htmlFor="welcome-player-name"
            className="block text-xs font-bold text-amber-200/90"
          >
            Jouw spelersnaam
          </label>
          <input
            id="welcome-player-name"
            type="text"
            autoFocus
            maxLength={24}
            value={rawName}
            onChange={(e) => {
              setRawName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Bijv. Daan of SavanneHeld"
            className="w-full rounded-xl border border-amber-300/35 bg-[#120c07] px-4 py-3 text-base font-bold text-white placeholder:font-normal placeholder:text-amber-100/40 outline-none focus:border-orange-400"
          />
          <p className="text-[11px] text-amber-200/60">
            2 tot 24 tekens · letters, cijfers, spaties, streepje of punt
          </p>
          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs font-bold text-red-200">
              {error}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#E8711A] via-[#C44D12] to-[#7A320E] py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 cursor-pointer"
        >
          <span>Opslaan &amp; spelen</span>
          <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
};
