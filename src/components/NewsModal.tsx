import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Home,
  ImagePlus,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  compressImageToDataUrl,
  createNewsPost,
  deleteNewsPost,
  fetchNews,
  isCurrentUserNewsAdmin,
  NewsCategory,
  NewsPost,
  updateNewsPost,
} from '../firebase/social';
import { RavineIntroVideo } from './RavineIntroVideo';

interface NewsModalProps {
  open: boolean;
  user: User | null;
  displayName: string;
  onClose: () => void;
  onGoLobby?: () => void;
}

const CATEGORIES: NewsCategory[] = ['Update', 'Nieuw', 'Event', 'Belangrijk'];

const CATEGORY_STYLE: Record<NewsCategory, string> = {
  Update: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
  Nieuw: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  Event: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  Belangrijk: 'bg-orange-500/25 text-orange-200 border-orange-400/40',
};

export const NewsModal: React.FC<NewsModalProps> = ({
  open,
  user,
  displayName,
  onClose,
  onGoLobby,
}) => {
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Admin-only composer state
  const isAdmin = isCurrentUserNewsAdmin(user);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Update');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNews(20);
      setPosts(data);
    } catch {
      setError('Kon het nieuws nu niet laden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      load();
    }
  }, [open]);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setCategory('Update');
    setImageDataUrl('');
    setComposerOpen(false);
  };

  const handleEdit = (post: NewsPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setBody(post.body);
    setCategory(post.category);
    setImageDataUrl(post.imageDataUrl ?? '');
    setComposerOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foto uploaden mislukt.');
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmitting(true);
    setError(null);
    try {
      if (editingId) {
        await updateNewsPost(editingId, {
          title,
          body,
          category,
          imageDataUrl,
          authorName: displayName || 'Daan',
        });
      } else {
        await createNewsPost({
          title,
          body,
          category,
          imageDataUrl: imageDataUrl || undefined,
          authorName: displayName || 'Daan',
        });
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!isAdmin) return;
    setError(null);
    try {
      await deleteNewsPost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch {
      setError('Kon bericht niet verwijderen.');
    }
  };

  const formatDate = (d?: Date | null) => {
    if (!d) return '';
    return d.toLocaleDateString('nl-NL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="flex w-full max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-amber-300/35 bg-[#1e150e] text-[#fff6e5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-200/15 bg-[#2a1d13] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Newspaper size={22} className="text-orange-400" />
            <div>
              <h2 className="text-xl font-black tracking-tight">Dierenwacht Nieuws</h2>
              <p className="text-xs text-amber-100/70">
                {isAdmin
                  ? 'Beheerder — jij mag nieuws plaatsen, bewerken en foto’s uploaden'
                  : 'Lees de nieuwste updates en aankondigingen'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && !composerOpen && (
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-2 text-xs font-black text-white hover:bg-orange-400 cursor-pointer"
              >
                <Plus size={14} /> Nieuw bericht
              </button>
            )}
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
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <RavineIntroVideo />

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2.5 text-xs font-bold text-red-200">
              {error}
            </div>
          )}

          {/* Admin-only composer */}
          {isAdmin && composerOpen && (
            <form
              onSubmit={handleSubmit}
              className="space-y-3 rounded-2xl border border-orange-400/40 bg-[#2a1d13] p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-orange-300">
                  {editingId ? 'Bericht aanpassen' : 'Nieuw nieuwsbericht plaatsen'}
                </h3>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-bold text-amber-200/70 hover:text-white cursor-pointer"
                >
                  Annuleren
                </button>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={90}
                required
                placeholder="Titel van het bericht"
                className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-sm font-bold text-white outline-none focus:border-orange-400"
              />

              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      category === cat
                        ? 'border-orange-400 bg-orange-500 text-white'
                        : 'border-white/15 bg-black/25 text-amber-100/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={2000}
                required
                rows={4}
                placeholder="Schrijf hier het nieuws voor alle spelers..."
                className="w-full rounded-xl border border-amber-200/20 bg-[#140d08] px-3 py-2 text-sm text-white outline-none focus:border-orange-400 resize-none"
              />

              {/* Photo upload */}
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-[#1a120c] px-3 py-2 text-xs font-bold text-amber-200 hover:bg-white/10 cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus size={15} />
                  {uploadingPhoto ? 'Foto verkleinen...' : 'Foto uploaden'}
                </button>
                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setImageDataUrl('')}
                    className="text-xs font-bold text-red-300 hover:text-red-200 cursor-pointer"
                  >
                    Foto verwijderen
                  </button>
                )}
              </div>

              {imageDataUrl && (
                <div className="overflow-hidden rounded-xl border border-white/15 bg-black/40">
                  <img
                    src={imageDataUrl}
                    alt="Voorbeeld"
                    className="max-h-56 w-full object-cover"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || uploadingPhoto}
                className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-black text-white hover:bg-orange-400 cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Bezig met opslaan...' : editingId ? 'Wijzigingen opslaan' : 'Publiceren'}
              </button>
            </form>
          )}

          {/* Feed */}
          {loading ? (
            <div className="py-12 text-center text-sm font-bold text-amber-200/70">
              Nieuws laden...
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border border-amber-200/10 bg-[#261a11] py-12 text-center">
              <Newspaper size={28} className="mx-auto text-amber-300/40" />
              <div className="mt-2 text-sm font-bold text-amber-100/80">
                Nog geen nieuwsberichten
              </div>
              <p className="text-xs text-amber-100/55">
                Zodra de beheerder een update plaatst, verschijnt die hier
              </p>
            </div>
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                className="overflow-hidden rounded-2xl border border-amber-200/15 bg-[#261a11]"
              >
                {post.imageDataUrl && (
                  <img
                    src={post.imageDataUrl}
                    alt={post.title}
                    className="max-h-64 w-full object-cover border-b border-white/10"
                  />
                )}
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                          CATEGORY_STYLE[post.category] ?? CATEGORY_STYLE.Update
                        }`}
                      >
                        {post.category}
                      </span>
                      <span className="text-[11px] text-amber-100/60">
                        {formatDate(post.createdAt)} • {post.authorName}
                      </span>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(post)}
                          className="rounded-lg bg-white/10 p-1.5 text-amber-200 hover:bg-white/20 cursor-pointer"
                          aria-label="Bewerken"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(post.id)}
                          className="rounded-lg bg-red-500/20 p-1.5 text-red-200 hover:bg-red-500/35 cursor-pointer"
                          aria-label="Verwijderen"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                  <h3 className="text-lg font-black text-white">{post.title}</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-amber-100/85">
                    {post.body}
                  </p>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
