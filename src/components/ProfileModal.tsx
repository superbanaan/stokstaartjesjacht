import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, Home, Lock, LogIn, LogOut, Sparkles, X } from 'lucide-react';
import {
  getProfileTitleById,
  getUnlockedProfileIcons,
  PROFILE_ICONS,
  PROFILE_TITLES,
} from '../game/catalog';
import { AvatarIconId, PlayerProgress } from '../game/types';
import { deriveFriendCode } from '../firebase/social';
import { ProfileIcon } from './ProfileIcon';

interface ProfileModalProps {
  open: boolean;
  user: User | null;
  progress: PlayerProgress;
  onClose: () => void;
  onSaveProfile: (patch: {
    displayName: string;
    profileIcon: AvatarIconId;
    profileTitle: string;
  }) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onGoLobby?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  user,
  progress,
  onClose,
  onSaveProfile,
  onSignIn,
  onSignOut,
  onGoLobby,
}) => {
  const [name, setName] = useState(
    progress.displayName || user?.displayName?.slice(0, 24) || 'Stokstaart'
  );
  const [icon, setIcon] = useState<AvatarIconId>(progress.profileIcon || 'meerkat');
  const [titleId, setTitleId] = useState(progress.profileTitle || 'scout');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const unlockedIcons = new Set(getUnlockedProfileIcons(progress));
  const activeTitle = getProfileTitleById(titleId);
  const friendCode = user ? deriveFriendCode(user.uid) : null;

  const handleSave = () => {
    const cleaned = name.replace(/[^a-zA-Z0-9_\- .]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
    const finalName = cleaned.length >= 2 ? cleaned : 'Stokstaart';
    setName(finalName);
    onSaveProfile({
      displayName: finalName,
      profileIcon: icon,
      profileTitle: titleId,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleCopyCode = async () => {
    if (!friendCode) return;
    try {
      await navigator.clipboard.writeText(friendCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleAuth = async (fn: () => Promise<void>) => {
    setAuthBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Inloggen mislukt.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="relative flex w-full max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 px-5 py-4 bg-[#2a1d13]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-400/70 bg-[#150e09]">
              <ProfileIcon iconId={icon} size={28} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-lg font-black tracking-tight">{name || 'Stokstaart'}</div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Sparkles size={12} />
                <span className="truncate">{activeTitle.label}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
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

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Account & Friend Code bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-[#261a11] p-3.5">
            <div className="min-w-0">
              {user ? (
                <>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300/80">
                    Online account actief
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="text-sm font-black text-white">Vriendcode: {friendCode}</span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                    >
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                      {copied ? 'Gekopieerd' : 'Kopieer'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-bold text-amber-200">Speel als gast</div>
                  <div className="text-[11px] text-amber-100/70">
                    Log in met Google voor clubs, vrienden en de ranglijst
                  </div>
                </>
              )}
            </div>
            {user ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handleAuth(onSignOut)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-amber-100 hover:bg-white/20 cursor-pointer disabled:opacity-50"
              >
                <LogOut size={14} /> Uitloggen
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handleAuth(onSignIn)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-[#231407] hover:bg-amber-400 cursor-pointer disabled:opacity-50"
              >
                <LogIn size={14} /> Inloggen met Google
              </button>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs font-bold text-red-200">
              {error}
            </div>
          )}

          {/* Nickname */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-amber-200/80 mb-1.5">
              Jouw spelersnaam
            </label>
            <input
              type="text"
              value={name}
              maxLength={24}
              onChange={(e) => setName(e.target.value)}
              placeholder="Stokstaart"
              className="w-full rounded-xl border border-amber-300/25 bg-[#120c07] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber-400"
            />
          </div>

          {/* Unlockable Pictograms */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200/80">
                Pictogrammen ({unlockedIcons.size}/{PROFILE_ICONS.length})
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {PROFILE_ICONS.map((item) => {
                const isUnlocked = unlockedIcons.has(item.id);
                const isSelected = icon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => setIcon(item.id)}
                    title={isUnlocked ? item.label : `${item.label} — ${item.unlockHint}`}
                    className={`relative flex flex-col items-center gap-1 rounded-2xl border p-2.5 transition cursor-pointer ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/20 shadow-md'
                        : isUnlocked
                          ? 'border-white/10 bg-[#2a1d13] hover:border-amber-300/50'
                          : 'border-white/5 bg-[#160f0a] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <ProfileIcon iconId={item.id} size={22} />
                    <span className="text-[10px] font-bold truncate max-w-full">{item.label}</span>
                    {!isUnlocked && (
                      <Lock size={11} className="absolute right-1.5 top-1.5 text-amber-100/70" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unlockable Titles / Badges below Name */}
          <div>
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-amber-200/80">
              Titels onder je naam
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PROFILE_TITLES.map((t) => {
                const unlocked = t.requirement(progress);
                const selected = titleId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setTitleId(t.id)}
                    className={`flex items-start justify-between gap-2 rounded-2xl border p-3 text-left transition cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/20'
                        : unlocked
                          ? 'border-white/10 bg-[#2a1d13] hover:border-amber-300/40'
                          : 'border-white/5 bg-[#150e09] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-black text-amber-100 truncate">{t.label}</div>
                      <div className="text-[11px] text-amber-100/70">{t.description}</div>
                    </div>
                    {selected ? (
                      <Check size={16} className="shrink-0 text-amber-300 mt-0.5" />
                    ) : !unlocked ? (
                      <Lock size={14} className="shrink-0 text-amber-100/50 mt-0.5" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-amber-200/15 bg-[#2a1d13] px-5 py-3.5">
          <div className="text-xs font-bold text-amber-200/80">
            Hoogste level: <span className="text-white">{progress.highestLevel}</span> • Record:{' '}
            <span className="text-white">{progress.highScore.toLocaleString('nl-NL')}</span>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-[#231407] hover:bg-amber-400 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check size={16} /> Opgeslagen
              </>
            ) : (
              'Profiel opslaan'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
