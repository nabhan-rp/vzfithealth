'use client';

import { useState, type FormEvent } from 'react';
import { Heart, LogIn, MessageSquare, Send } from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import { formatRelativeTime } from '@/lib/i18n';
import type { Language, SportsTimelinePost } from '@/lib/types';

interface SportsCommunityTimelineProps {
  lang: Language;
  posts: SportsTimelinePost[];
  authUser: VzAuthUser | null;
  onRequireAuth: () => void;
  onCreatePost: (post: Omit<SportsTimelinePost, 'id' | 'createdAt' | 'cheers' | 'replies'>) => void;
  onToggleCheer: (postId: string) => void;
  onAddReply: (postId: string, authorName: string, body: string) => void;
}

const TOPICS: Array<{ id: 'all' | SportsTimelinePost['topic']; idLabel: string; enLabel: string }> = [
  { id: 'all', idLabel: 'Semua', enLabel: 'All' },
  { id: 'running', idLabel: 'Lari & Kardio', enLabel: 'Running' },
  { id: 'cycling', idLabel: 'Sepeda', enLabel: 'Cycling' },
  { id: 'strength', idLabel: 'Strength', enLabel: 'Strength' },
  { id: 'nutrition', idLabel: 'Nutrisi', enLabel: 'Nutrition' },
  { id: 'milestone', idLabel: 'Pencapaian', enLabel: 'Milestones' },
];

export function SportsCommunityTimeline({
  lang,
  posts,
  authUser,
  onRequireAuth,
  onCreatePost,
  onToggleCheer,
  onAddReply,
}: SportsCommunityTimelineProps) {
  const [activeTopic, setActiveTopic] = useState<'all' | SportsTimelinePost['topic']>('all');
  const [customAuthorName, setCustomAuthorName] = useState('');
  const [topic, setTopic] = useState<SportsTimelinePost['topic']>('running');
  const [metricSummary, setMetricSummary] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const effectiveAuthorName = customAuthorName.trim() || authUser?.name || '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth();
      return;
    }
    if (body.trim().length < 6) {
      setError(
        lang === 'id'
          ? 'Tulis catatan olahraga minimal 6 karakter sebelum mengirim.'
          : 'Write at least 6 characters before posting.'
      );
      return;
    }
    setError(null);
    const cleanAuthor = effectiveAuthorName || (lang === 'id' ? 'Anggota VZ Fit' : 'VZ Fit Member');
    const handleBase = authUser.nickname || cleanAuthor;
    const handle = `@${handleBase.toLowerCase().replace(/[^a-z0-9]+/g, '.').slice(0, 18)}`;

    onCreatePost({
      authorName: cleanAuthor,
      authorHandle: handle,
      topic,
      metricSummary: metricSummary.trim() || undefined,
      body: body.trim(),
    });
    setBody('');
    setMetricSummary('');
  };

  const handleReplySubmit = (e: FormEvent, postId: string) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth();
      return;
    }
    if (replyDraft.trim().length < 2) return;
    onAddReply(
      postId,
      effectiveAuthorName || (lang === 'id' ? 'Rekan Olahraga' : 'Training Peer'),
      replyDraft.trim()
    );
    setReplyDraft('');
    setReplyOpenId(null);
  };

  const visiblePosts =
    activeTopic === 'all' ? posts : posts.filter((p) => p.topic === activeTopic);

  return (
    <section
      id="fit-community-section"
      aria-labelledby="fit-community-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Linimasa Publik Terbuka · VZ Fit'
              : 'Open Public Timeline · VZ Fit'}
          </p>
          <h2
            id="fit-community-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id' ? 'Linimasa Komunitas Olahraga VZ Fit' : 'VZ Fit Sports Community Timeline'}
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTopic(t.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                activeTopic === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lang === 'id' ? t.idLabel : t.enLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Composer or Auth0 Login Prompt */}
      {authUser ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="sp-author" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'id' ? 'Nama Tampilan' : 'Display Name'}
              </label>
              <input
                id="sp-author"
                type="text"
                value={customAuthorName}
                onChange={(e) => setCustomAuthorName(e.target.value)}
                placeholder={authUser.name}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="sp-topic" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'id' ? 'Kategori' : 'Category'}
              </label>
              <select
                id="sp-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as SportsTimelinePost['topic'])}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {TOPICS.filter((t) => t.id !== 'all').map((t) => (
                  <option key={t.id} value={t.id}>
                    {lang === 'id' ? t.idLabel : t.enLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sp-metric" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {lang === 'id' ? 'Ringkasan Metrik (opsional)' : 'Metric Summary (optional)'}
              </label>
              <input
                id="sp-metric"
                type="text"
                value={metricSummary}
                onChange={(e) => setMetricSummary(e.target.value)}
                placeholder="5.0 km · 29 mnt · 5:48 /km"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sp-body" className="sr-only">
              {lang === 'id' ? 'Bagikan progres latihan hari ini' : 'Share your workout update'}
            </label>
            <textarea
              id="sp-body"
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Bagikan catatan lari, progres IMT, rute bersepeda, atau tips latihan Anda...'
                  : 'Share your run split, BMI progress, cycling route, or training notes...'
              }
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            {error ? (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? `Mengirim sebagai ${effectiveAuthorName} di linimasa publik VZ Fit.`
                  : `Posting as ${effectiveAuthorName} on the VZ Fit public timeline.`}
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Kirim ke Linimasa' : 'Post to Timeline'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="pb-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id'
                ? 'Masuk untuk membagikan progres latihan Anda'
                : 'Sign in to share your workout updates'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Pengunjung tamu dapat membaca seluruh kiriman publik. Masuk dengan akun vz.gay (Auth0) untuk mengirim, membalas, atau memberi apresiasi.'
                : 'Guests can browse all public updates freely. Sign in with your vz.gay Auth0 account to post, reply, or send cheers.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Masuk dengan Akun vz.gay' : 'Sign In with vz.gay'}</span>
          </button>
        </div>
      )}

      {/* Posts Feed or Production Empty State */}
      {visiblePosts.length === 0 ? (
        <div className="py-10 text-center space-y-2.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {posts.length === 0
              ? lang === 'id'
                ? 'Belum ada kiriman di linimasa olahraga VZ Fit.'
                : 'No posts on the VZ Fit sports timeline yet.'
              : lang === 'id'
                ? 'Belum ada kiriman pada kategori ini.'
                : 'No posts in this category yet.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {lang === 'id'
              ? 'Jadilah yang pertama membagikan rute lari, progres IMT, atau catatan latihan harian Anda bersama komunitas.'
              : 'Be the first to share a running route, BMI milestone, or daily workout log with the community.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visiblePosts.map((post) => (
            <article key={post.id} className="py-5 first:pt-1 last:pb-1 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {post.authorName}
                  </span>
                  <span className="ml-1.5 font-mono">{post.authorHandle}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{formatRelativeTime(post.createdAt, lang)}</span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {lang === 'id'
                      ? TOPICS.find((t) => t.id === post.topic)?.idLabel
                      : TOPICS.find((t) => t.id === post.topic)?.enLabel}
                  </span>
                </div>
                {post.metricSummary && (
                  <span className="text-xs font-mono font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {post.metricSummary}
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {post.body}
              </p>

              <div className="flex items-center gap-5 text-xs">
                <button
                  type="button"
                  onClick={() => (authUser ? onToggleCheer(post.id) : onRequireAuth())}
                  className={`inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${
                    post.cheeredByMe
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${post.cheeredByMe ? 'fill-current' : ''}`} />
                  <span className="font-mono tabular-nums">{post.cheers}</span>
                  <span>{lang === 'id' ? 'Apresiasi' : 'Cheers'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    authUser
                      ? setReplyOpenId(replyOpenId === post.id ? null : post.id)
                      : onRequireAuth()
                  }
                  className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">{post.replies.length}</span>
                  <span>{lang === 'id' ? 'Balas' : 'Reply'}</span>
                </button>
              </div>

              {post.replies.length > 0 && (
                <div className="pl-4 sm:pl-6 space-y-2 pt-1">
                  {post.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 text-xs space-y-1"
                    >
                      <p className="text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-900 dark:text-white">{reply.authorName}</strong>
                        <span aria-hidden="true"> · </span>
                        <span>{formatRelativeTime(reply.createdAt, lang)}</span>
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {reply.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {replyOpenId === post.id && authUser && (
                <form
                  onSubmit={(e) => handleReplySubmit(e, post.id)}
                  className="pl-4 sm:pl-6 flex items-center gap-2"
                >
                  <label htmlFor={`sp-reply-${post.id}`} className="sr-only">
                    {lang === 'id' ? 'Tulis balasan' : 'Write reply'}
                  </label>
                  <input
                    id={`sp-reply-${post.id}`}
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder={lang === 'id' ? 'Tulis komentar dukungan...' : 'Write an encouraging comment...'}
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 cursor-pointer"
                  >
                    {lang === 'id' ? 'Kirim' : 'Send'}
                  </button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
