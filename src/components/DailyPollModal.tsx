import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Check, MessageSquare, Send, Vote, X } from 'lucide-react';
import { ActiveDailyPoll } from '../game/dailyPolls';
import { DailyPollVoteDoc } from '../firebase/dailyPoll';
import { AvatarIconId } from '../game/types';
import { ProfileIcon } from './ProfileIcon';

interface DailyPollModalProps {
  open: boolean;
  poll: ActiveDailyPoll;
  votes: DailyPollVoteDoc[];
  loading: boolean;
  user: User | null;
  displayName: string;
  iconId: AvatarIconId;
  onSubmitVote: (choiceIndex: number, reaction: string) => Promise<void>;
  onSignIn: () => Promise<void>;
  onClose: () => void;
}

function formatDutchDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('nl-NL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export const DailyPollModal: React.FC<DailyPollModalProps> = ({
  open,
  poll,
  votes,
  loading,
  user,
  onSubmitVote,
  onSignIn,
  onClose,
}) => {
  const myVote = useMemo(
    () => (user ? votes.find((v) => v.uid === user.uid) ?? null : null),
    [user, votes]
  );

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [reaction, setReaction] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setSelectedIdx(myVote ? myVote.choiceIndex : null);
    setReaction(myVote?.reaction ?? '');
    setErrorMsg(null);
    setJustSaved(false);
  }, [open, myVote?.uid, myVote?.choiceIndex, myVote?.reaction, poll.dateKey]);

  if (!open) return null;

  const totalVotes = votes.length;
  const counts = poll.options.map((_, idx) => votes.filter((v) => v.choiceIndex === idx).length);
  const reactions = votes.filter((v) => v.reaction.trim().length > 0);
  const daysInYear = isLeapYear(poll.year) ? 366 : 365;

  const handleSave = async () => {
    if (!user) return;
    if (selectedIdx === null) {
      setErrorMsg('Kies eerst een antwoord.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setJustSaved(false);
    try {
      await onSubmitVote(selectedIdx, reaction.trim());
      setJustSaved(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-lg max-h-[90vh] flex-col overflow-hidden rounded-3xl border-[3px] border-[#0e0804] bg-[#21150d] text-[#fff6e5] shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#0e0804] bg-gradient-to-r from-[#7c2d12] via-[#b45309] to-[#7c2d12] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-[#fef3c7] text-[#92400e] shadow">
              <Vote size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <div className="text-base font-black uppercase tracking-tight leading-none text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.45)]">
                Stelling van de dag
              </div>
              <div className="mt-1 truncate text-[11px] font-bold text-amber-100/90 capitalize">
                {formatDutchDate(poll.dateKey)} · Dag {poll.dayOfYear}/{daysInYear}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sluit stemactie"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e0804] bg-[#2a170c] text-amber-200 hover:bg-[#3d2213] cursor-pointer"
          >
            <X size={18} strokeWidth={2.6} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Question Card */}
          <div className="rounded-2xl border-2 border-amber-400/40 bg-[#2d1d12] p-3.5 text-center shadow-inner">
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              {poll.kind === 'reaction' ? 'Kies & reageer' : 'Kies jouw favoriet'}
            </div>
            <h2 className="mt-1 text-lg sm:text-xl font-black leading-snug text-white">
              {poll.question}
            </h2>
            <div className="mt-1.5 text-[11px] font-bold text-amber-200/75">
              {loading
                ? 'Stemmen laden...'
                : totalVotes === 0
                  ? 'Wees de eerste die vandaag stemt!'
                  : `${totalVotes} ${totalVotes === 1 ? 'stem' : 'stemmen'} vandaag`}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            {poll.options.map((opt, idx) => {
              const count = counts[idx] ?? 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const isSelected = selectedIdx === idx;
              const isSavedChoice = myVote?.choiceIndex === idx;
              return (
                <button
                  key={`${poll.pollId}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    setJustSaved(false);
                    setErrorMsg(null);
                  }}
                  className={`relative w-full overflow-hidden rounded-2xl border-2 px-3.5 py-3 text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-[#3a2514] shadow-[0_3px_0_#0e0804]'
                      : 'border-[#0e0804] bg-[#2a1b11] hover:bg-[#352216]'
                  }`}
                >
                  {/* Percentage bar */}
                  <div
                    className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 ${
                      isSelected ? 'bg-amber-500/25' : 'bg-white/6'
                    }`}
                    style={{ width: `${totalVotes > 0 ? pct : 0}%` }}
                  />
                  <div className="relative flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl leading-none shrink-0" aria-hidden="true">
                        {opt.emoji}
                      </span>
                      <span className="truncate text-sm font-black text-white">
                        {opt.label}
                      </span>
                      {isSavedChoice && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-black uppercase text-white shrink-0">
                          <Check size={10} strokeWidth={3} /> Jouw stem
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-num">
                      <span className="text-xs font-extrabold text-amber-200/80">{count}</span>
                      <span className="min-w-[36px] text-right text-sm font-black text-amber-300">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Optional Reaction & Submit */}
          {user ? (
            <div className="rounded-2xl border-2 border-[#0e0804] bg-[#1a110a] p-3 space-y-2.5">
              <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-amber-300">
                <MessageSquare size={13} />
                {poll.kind === 'reaction'
                  ? 'Jouw reactie (optioneel)'
                  : 'Waarom kies je dit? (optioneel)'}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={140}
                  value={reaction}
                  onChange={(e) => {
                    setReaction(e.target.value);
                    setJustSaved(false);
                  }}
                  placeholder={
                    poll.kind === 'reaction'
                      ? 'Typ kort jouw favoriet of reactie...'
                      : 'Schrijf kort waarom...'
                  }
                  className="flex-1 min-w-0 rounded-xl border-2 border-[#0e0804] bg-[#2a1c12] px-3 py-2 text-xs font-bold text-white placeholder:text-amber-200/40 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={saving || selectedIdx === null}
                  onClick={() => void handleSave()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-gradient-to-b from-amber-400 to-orange-600 px-3.5 py-2 text-xs font-black uppercase text-[#1f0e04] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Send size={13} />
                  {saving ? 'Bezig...' : myVote ? 'Wijzig' : 'Stem'}
                </button>
              </div>
              {errorMsg && (
                <div className="text-[11px] font-bold text-rose-400">{errorMsg}</div>
              )}
              {justSaved && (
                <div className="text-[11px] font-bold text-emerald-300">
                  Jouw stem staat opgeslagen! Morgen is er weer een nieuwe stelling.
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 rounded-2xl border-2 border-orange-400/50 bg-[#2c190c] p-3">
              <div className="text-xs font-bold text-amber-100 text-center sm:text-left">
                Log in met Google om vandaag mee te stemmen en te reageren!
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="shrink-0 rounded-xl border-2 border-[#0e0804] border-b-[3px] bg-gradient-to-b from-orange-400 to-orange-600 px-3.5 py-2 text-xs font-black uppercase text-white hover:brightness-110 cursor-pointer"
              >
                Inloggen
              </button>
            </div>
          )}

          {/* Community Reactions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-amber-200/80">
              <span>Reacties ({reactions.length})</span>
              <span className="text-[10px] font-bold normal-case text-amber-200/55">
                Elke dag nieuw · elk jaar vernieuwd
              </span>
            </div>
            {reactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-300/20 bg-[#1a110a]/70 p-3 text-center text-xs font-bold text-amber-200/55">
                Nog geen reacties vandaag. Schrijf er gerust eentje bij!
              </div>
            ) : (
              <div className="space-y-1.5">
                {reactions.slice(0, 20).map((r) => {
                  const opt = poll.options[r.choiceIndex];
                  return (
                    <div
                      key={r.uid}
                      className="flex items-start gap-2.5 rounded-xl border border-[#0e0804] bg-[#2a1b11] p-2.5"
                    >
                      <div className="shrink-0 pt-0.5">
                        <ProfileIcon iconId={r.iconId} size={24} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-black text-white truncate">
                            {r.displayName}
                          </span>
                          {opt && (
                            <span className="rounded bg-amber-500/20 border border-amber-400/35 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                              {opt.emoji} {opt.label}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 break-words text-xs font-semibold text-amber-50/90">
                          {r.reaction}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
