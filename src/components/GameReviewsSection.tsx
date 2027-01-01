import { FormEvent, useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { LogIn, Star, Trash2 } from 'lucide-react';
import {
  deleteMyReview,
  fetchReviews,
  ReviewDoc,
  submitReview,
} from '../firebase/social';
import { AvatarIconId, PlayerProgress } from '../game/types';

interface GameReviewsSectionProps {
  user: User | null;
  progress: PlayerProgress;
  onSignIn: () => Promise<void>;
}

const STAR_LABELS: Record<number, string> = {
  1: 'Moet echt beter',
  2: 'Kan nog veel beter',
  3: 'Wel leuk',
  4: 'Heel goed!',
  5: 'Super vet!',
};

function formatReviewDate(date?: Date | null): string {
  if (!date) return '';
  try {
    return date.toLocaleDateString('nl-NL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function GameReviewsSection({
  user,
  progress,
  onSignIn,
}: GameReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [hasOwn, setHasOwn] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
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
      setError('Kon reviews nu niet laden.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await submitReview({
        displayName:
          progress.displayName || user.displayName?.slice(0, 24) || 'Stokstaart',
        iconId: (progress.profileIcon || 'hoodie_meerkat') as AvatarIconId,
        rating,
        comment,
      });
      setNotice(
        hasOwn
          ? 'Jouw review is bijgewerkt! Bedankt!'
          : 'Bedankt voor je review!'
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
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

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const activeStars = hoverRating || rating;

  return (
    <section
      id="reviews"
      className="scroll-mt-20 border-b border-[#1f232c] bg-[#0e1015]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono-num text-xs font-semibold uppercase tracking-[0.14em] text-[#f97316]">
              Alleen op de site
            </div>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f4f4f5]">
              Reviews
            </h2>
            <p className="mt-1.5 text-sm text-[#a1a1aa]">
              {reviews.length > 0 && avgRating ? (
                <>
                  Gemiddeld{' '}
                  <span className="font-mono-num font-semibold text-[#f97316]">
                    {avgRating}/5
                  </span>{' '}
                  uit{' '}
                  <span className="font-mono-num font-semibold text-[#f4f4f5]">
                    {reviews.length}
                  </span>{' '}
                  {reviews.length === 1 ? 'beoordeling' : 'beoordelingen'}.
                </>
              ) : (
                'Geef Superbanaan sterren en laat hieronder een review achter.'
              )}
            </p>
          </div>
        </div>

        {/* Review invulformulier — direct op de website */}
        <div className="mt-6 rounded-2xl border border-[#2a2f3c] bg-[#12141a] p-5 sm:p-6">
          {!user ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#f4f4f5]">
                  Laat een review achter
                </h3>
                <p className="mt-1 text-sm text-[#a1a1aa]">
                  Log in met Google om een beoordeling met sterren en reactie te plaatsen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>Inloggen om te reviewen</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Aantal sterren">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onMouseEnter={() => setHoverRating(n)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(n)}
                        aria-label={`${n} ${n === 1 ? 'ster' : 'sterren'}`}
                        className="p-1 transition-transform hover:scale-110 cursor-pointer"
                      >
                        <Star
                          className={
                            n <= activeStars
                              ? 'h-6 w-6 fill-[#f97316] text-[#f97316]'
                              : 'h-6 w-6 text-[#3f3f46]'
                          }
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-[#fb923c]">
                    {STAR_LABELS[activeStars]}
                  </span>
                </div>
                <span className="text-xs font-mono-num text-[#71717a]">
                  {comment.length}/600
                </span>
              </div>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, 600))}
                rows={3}
                placeholder="Wat vind je leuk aan Superbanaan of wat kan er nog beter?"
                aria-label="Jouw review"
                className="w-full rounded-xl border border-[#2a2f3c] bg-[#0a0b0e] px-4 py-3 text-sm text-[#f4f4f5] placeholder-[#71717a] outline-none transition-colors focus:border-[#f97316]"
              />

              {error && (
                <p className="text-xs font-medium text-rose-400">{error}</p>
              )}
              {notice && (
                <p className="text-xs font-medium text-[#fb923c]">{notice}</p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#f97316] px-5 py-2.5 text-sm font-semibold text-[#0a0b0e] transition-colors hover:bg-[#fb923c] active:bg-[#ea580c] disabled:opacity-60 cursor-pointer"
                >
                  <Star className="h-4 w-4 fill-current" />
                  <span>
                    {saving
                      ? 'Opslaan...'
                      : hasOwn
                      ? 'Review bijwerken'
                      : 'Review plaatsen'}
                  </span>
                </button>
                {hasOwn && (
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a2f3c] bg-[#181b22] px-4 py-2.5 text-xs font-semibold text-[#a1a1aa] transition-colors hover:border-rose-500/60 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Verwijderen</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Geplaatste reviews */}
        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-32 rounded-2xl border border-[#272b36] bg-[#12141a] animate-pulse"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#272b36] bg-[#12141a] p-6 text-center">
            <p className="text-sm text-[#a1a1aa]">
              Nog geen reviews geplaatst — wees de eerste hierboven!
            </p>
          </div>
        ) : (
          <div className="facts-scroll mt-6 flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory touch-pan-x">
            {reviews.slice(0, 20).map((review) => (
              <article
                key={review.uid}
                className="w-[82vw] sm:w-[320px] shrink-0 snap-start rounded-2xl border border-[#272b36] bg-[#12141a] p-5 flex flex-col"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-sm text-[#f4f4f5] truncate">
                    {review.displayName}
                  </div>
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    aria-label={`${review.rating} van 5 sterren`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={
                          n <= review.rating
                            ? 'h-3.5 w-3.5 fill-[#f97316] text-[#f97316]'
                            : 'h-3.5 w-3.5 text-[#3f3f46]'
                        }
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#d4d4d8] flex-1">
                  {review.comment ? `“${review.comment}”` : 'Hele leuke game!'}
                </p>

                {review.updatedAt && (
                  <div className="mt-4 pt-3 border-t border-[#222630] text-[11px] font-mono-num text-[#71717a]">
                    {formatReviewDate(review.updatedAt)}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
