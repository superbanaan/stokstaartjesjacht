import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Home,
  LogIn,
  MessageSquareHeart,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AvatarIconId, PlayerProgress } from '../game/types';
import {
  deleteMyReview,
  fetchReviews,
  ReviewDoc,
  submitReview,
} from '../firebase/social';
import { ProfileIcon } from './ProfileIcon';

interface ReviewModalProps {
  open: boolean;
  user: User | null;
  progress: PlayerProgress;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onGoLobby?: () => void;
}

const STAR_LABELS: Record<number, string> = {
  1: 'Moet echt beter',
  2: 'Kan nog veel beter',
  3: 'Wel leuk',
  4: 'Heel goed!',
  5: 'Super vet!',
};

export const ReviewModal: React.FC<ReviewModalProps> = ({
  open,
  user,
  progress,
  onSignIn,
  onClose,
  onGoLobby,
}) => {
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [hasOwn, setHasOwn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchReviews(40);
      setReviews(list);
      const mine = user ? list.find((r) => r.uid === user.uid) : undefined;
      if (mine) {
        setRating(mine.rating);
        setComment(mine.comment);
        setHasOwn(true);
      } else {
        setHasOwn(false);
      }
    } catch {
      setError('Kon beoordelingen nu niet laden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setNotice(null);
      load();
    }
  }, [open, user?.uid]);

  if (!open) return null;

  const avg =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '—';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await submitReview({
        displayName: progress.displayName || user.displayName?.slice(0, 24) || 'Stokstaart',
        iconId: (progress.profileIcon || 'hoodie_meerkat') as AvatarIconId,
        rating,
        comment,
      });
      setNotice(hasOwn ? 'Jouw review is bijgewerkt! Bedankt!' : 'Bedankt voor je beoordeling!');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setError(null);
    setNotice(null);
    try {
      await deleteMyReview();
      setComment('');
      setRating(5);
      setHasOwn(false);
      setNotice('Jouw review is verwijderd.');
      await load();
    } catch {
      setError('Kon review niet verwijderen.');
    }
  };

  const activeStars = hoverRating || rating;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="flex w-full max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#2a1d13] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <MessageSquareHeart size={22} className="text-amber-400" />
            <div>
              <h2 className="text-xl font-black tracking-tight">Beoordeel Dierenwacht</h2>
              <p className="text-xs text-amber-100/70">
                Geef 1 t/m 5 sterren en schrijf wat er nog beter kan
              </p>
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary bar */}
          <div className="flex items-center justify-between rounded-2xl border border-amber-300/25 bg-[#2a1d13] px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="text-3xl font-black text-amber-300 tabular-nums">{avg}</div>
              <div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={16}
                      className={
                        reviews.length > 0 && n <= Math.round(Number(avg))
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-amber-100/25'
                      }
                    />
                  ))}
                </div>
                <div className="text-[11px] font-bold text-amber-100/70">
                  {reviews.length} {reviews.length === 1 ? 'beoordeling' : 'beoordelingen'}
                </div>
              </div>
            </div>
            <div className="text-right text-[11px] font-bold text-amber-200/70">
              Jouw mening helpt de game verbeteren!
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2.5 text-xs font-bold text-red-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}

          {/* Write / edit review */}
          {!user ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
              <div className="text-xs font-bold text-amber-100">
                Log in met Google om een review met sterren en feedback te plaatsen.
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-[#231407] cursor-pointer"
              >
                <LogIn size={14} /> Inloggen
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-3.5 rounded-2xl border border-orange-400/35 bg-[#261a11] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-orange-300">
                  {hasOwn ? 'Jouw review aanpassen' : 'Geef een beoordeling'}
                </span>
                <span className="text-xs font-extrabold text-amber-300">
                  {STAR_LABELS[activeStars]}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoverRating(n)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(n)}
                    className="rounded-xl bg-[#18100a] p-2.5 transition hover:scale-110 cursor-pointer"
                    aria-label={`${n} sterren`}
                  >
                    <Star
                      size={26}
                      className={
                        n <= activeStars
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-amber-100/25'
                      }
                    />
                  </button>
                ))}
              </div>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={600}
                rows={3}
                placeholder="Wat vind je leuk en wat wil je dat nog beter wordt? (bijv. nieuwe dieren, mappen, wapens...)"
                className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400 resize-none"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-amber-100/50 tabular-nums">
                  {comment.length} / 600
                </span>
                <div className="flex items-center gap-2">
                  {hasOwn && (
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-500/20 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-500/35 cursor-pointer"
                    >
                      <Trash2 size={13} /> Verwijder
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-gradient-to-b from-[#E8711A] to-[#B04310] px-4 py-2 text-xs font-black text-white shadow-md hover:brightness-110 cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Opslaan...' : hasOwn ? 'Review bijwerken' : 'Review plaatsen'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Recent reviews */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-200/80">
              Reviews van spelers
            </h3>
            {loading ? (
              <div className="py-8 text-center text-xs text-amber-200/70">Laden...</div>
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#261a11] py-8 text-center text-xs text-amber-100/60">
                Nog geen reviews — wees de eerste!
              </div>
            ) : (
              reviews.map((r) => (
                <div
                  key={r.uid}
                  className="rounded-2xl border border-amber-200/15 bg-[#261a11] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ProfileIcon iconId={r.iconId} size={22} />
                      <span className="text-sm font-black text-white truncate">
                        {r.displayName}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={13}
                          className={
                            n <= r.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-amber-100/20'
                          }
                        />
                      ))}
                    </div>
                  </div>
                  {r.comment && (
                    <p className="whitespace-pre-line text-xs leading-relaxed text-amber-100/85">
                      {r.comment}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
