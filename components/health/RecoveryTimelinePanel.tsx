'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Award,
  Eye,
  HeartHandshake,
  LogIn,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import {
  formatRelativeTime,
  getRecoveryMoodLabel,
  getRecoveryTopicLabel,
} from '@/lib/i18n';
import type {
  Language,
  RecoveryMood,
  RecoveryTimelinePost,
  RecoveryTopic,
} from '@/lib/types';

interface RecoveryTimelinePanelProps {
  lang: Language;
  posts: RecoveryTimelinePost[];
  authUser: VzAuthUser | null;
  onRequireAuth: () => void;
  onCreatePost: (
    post: Omit<RecoveryTimelinePost, 'id' | 'createdAt' | 'encouragements' | 'replies' | 'myReactions'>
  ) => void;
  onReact: (postId: string, kind: 'semangat' | 'peluk' | 'bangga') => void;
  onAddReply: (postId: string, authorName: string, body: string, isAnonymous: boolean) => void;
}

const TOPICS: Array<'all' | RecoveryTopic> = [
  'all',
  'mental_curhat',
  'anxiety_burnout',
  'mental_wellness',
  'injury_rehab',
  'post_illness',
  'healthy_habits',
  'general_support',
];

export function RecoveryTimelinePanel({
  lang,
  posts,
  authUser,
  onRequireAuth,
  onCreatePost,
  onReact,
  onAddReply,
}: RecoveryTimelinePanelProps) {
  const [filterTopic, setFilterTopic] = useState<'all' | RecoveryTopic>('all');
  const [customAuthorName, setCustomAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [topic, setTopic] = useState<RecoveryTopic>('mental_curhat');
  const [mood, setMood] = useState<RecoveryMood>('improving');
  const [milestoneLabel, setMilestoneLabel] = useState('');
  const [contentNote, setContentNote] = useState('');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const effectiveAuthorName = customAuthorName.trim() || authUser?.name || '';

  const handleQuickAnonCurhat = () => {
    setFilterTopic('mental_curhat');
    setTopic('mental_curhat');
    setMood('need_support');
    setIsAnonymous(true);
    if (!authUser) {
      onRequireAuth();
      return;
    }
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 50);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth();
      return;
    }
    if (body.trim().length < 8) {
      setFormError(
        lang === 'id'
          ? 'Tuliskan cerita atau catatan pemulihan minimal 8 karakter.'
          : 'Please share at least 8 characters for your recovery update.'
      );
      return;
    }
    setFormError(null);
    onCreatePost({
      authorName: isAnonymous
        ? lang === 'id'
          ? 'Anonim'
          : 'Anonymous'
        : effectiveAuthorName || (lang === 'id' ? 'Sahabat Pemulihan' : 'Recovery Peer'),
      isAnonymous,
      topic,
      mood,
      milestoneLabel: milestoneLabel.trim() || undefined,
      contentNote: contentNote.trim() || undefined,
      body: body.trim(),
    });
    setBody('');
    setMilestoneLabel('');
    setContentNote('');
  };

  const handleReply = (e: FormEvent, postId: string) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth();
      return;
    }
    if (replyText.trim().length < 2) return;
    onAddReply(
      postId,
      isAnonymous
        ? lang === 'id'
          ? 'Anonim'
          : 'Anonymous'
        : effectiveAuthorName || (lang === 'id' ? 'Rekan Komunitas' : 'Community Peer'),
      replyText.trim(),
      isAnonymous
    );
    setReplyText('');
    setReplyOpenId(null);
  };

  const visiblePosts =
    filterTopic === 'all' ? posts : posts.filter((p) => p.topic === filterTopic);

  return (
    <section
      id="recovery-timeline-section"
      aria-labelledby="recovery-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Ruang Aman Kronologis Fisik & Mental · VZ Health'
              : 'Safe Chronological Physical & Mental Peer Space · VZ Health'}
          </p>
          <h2
            id="recovery-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id'
              ? 'Linimasa Pemulihan & Ruang Curhat Anonim'
              : 'Recovery Timeline & Anonymous Mental Support Space'}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleQuickAnonCurhat}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors self-start lg:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{lang === 'id' ? 'Mulai Curhat Anonim' : 'Start Anonymous Vent'}</span>
        </button>
      </div>

      {/* Topic Filter Bar */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterTopic(t)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              filterTopic === t
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t === 'all'
              ? lang === 'id'
                ? 'Semua'
                : 'All'
              : getRecoveryTopicLabel(t, lang)}
          </button>
        ))}
      </div>

      {/* Safe-Space Listening Guidelines & Quick Crisis Routing */}
      <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <p className="leading-relaxed">
          <strong className="text-slate-900 dark:text-white">
            {lang === 'id' ? 'Prinsip Ruang Aman: ' : 'Safe-Space Guidelines: '}
          </strong>
          {lang === 'id'
            ? 'Dengarkan tanpa menghakimi, hindari memberi diagnosis medis, dan jaga privasi identitas. Jika sedang berada dalam krisis mendesak, segera hubungi konseling resmi 119 (ext. 8).'
            : 'Listen without judgment, avoid clinical diagnoses, and protect privacy. If you are in urgent distress, contact official counseling at 119 (ext. 8) immediately.'}
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/mental"
            className="font-semibold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap"
          >
            {lang === 'id' ? 'Latihan Napas' : 'Breathing Tools'}
          </Link>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <Link
            href="/directory"
            className="font-semibold text-rose-700 dark:text-rose-400 hover:underline whitespace-nowrap"
          >
            {lang === 'id' ? 'Bantuan Krisis' : 'Crisis Hotlines'}
          </Link>
        </div>
      </div>

      {/* Recovery & Anonymous Curhat Composer */}
      {authUser ? (
        <form
          onSubmit={handleCreate}
          className="space-y-3.5 pb-6 border-b border-slate-100 dark:border-slate-800"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="rec-author"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Nama / Inisial' : 'Name / Initials'}
              </label>
              <input
                id="rec-author"
                type="text"
                value={customAuthorName}
                disabled={isAnonymous}
                onChange={(e) => setCustomAuthorName(e.target.value)}
                placeholder={isAnonymous ? 'Anonim' : authUser.name}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white disabled:opacity-60"
              />
            </div>
            <div>
              <label
                htmlFor="rec-topic"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Topik Dukungan' : 'Support Topic'}
              </label>
              <select
                id="rec-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as RecoveryTopic)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {TOPICS.filter((t): t is RecoveryTopic => t !== 'all').map((t) => (
                  <option key={t} value={t}>
                    {getRecoveryTopicLabel(t, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="rec-mood"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Kondisi Hari Ini' : 'Current State'}
              </label>
              <select
                id="rec-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value as RecoveryMood)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                {(['improving', 'steady', 'need_support', 'milestone'] as RecoveryMood[]).map(
                  (m) => (
                    <option key={m} value={m}>
                      {getRecoveryMoodLabel(m, lang)}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label
                htmlFor="rec-milestone"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Penanda Progres (opsional)' : 'Milestone (optional)'}
              </label>
              <input
                id="rec-milestone"
                type="text"
                value={milestoneLabel}
                onChange={(e) => setMilestoneLabel(e.target.value)}
                placeholder={lang === 'id' ? 'Mis. Hari ke-7 Tenang' : 'e.g. Day 7 Calm'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rec-content-note"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              {lang === 'id'
                ? 'Catatan Konten / Pemicu Ringan (opsional — menyamarkan cerita sampai pembaca klik buka)'
                : 'Optional Content Note (hides story behind a reveal button for readers)'}
            </label>
            <input
              id="rec-content-note"
              type="text"
              value={contentNote}
              onChange={(e) => setContentNote(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Mis. Membahas burnout kerja, kecemasan malam, atau kelelahan emosional'
                  : 'e.g. Discusses work burnout, nighttime anxiety, or emotional exhaustion'
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="rec-body" className="sr-only">
              {lang === 'id' ? 'Tulis catatan pemulihan atau curhat' : 'Write your reflection'}
            </label>
            <textarea
              ref={textareaRef}
              id="rec-body"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Ceritakan perasaan, kelelahan pikiran, atau langkah kecil pemulihan fisik-mental Anda hari ini...'
                  : 'Share what is on your mind, emotional strain, or a small step in physical or mental recovery today...'
              }
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>
                {lang === 'id'
                  ? 'Kirim sebagai Anonim (nama akun disembunyikan dari publik)'
                  : 'Post anonymously (account display name hidden publicly)'}
              </span>
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Bagikan ke Linimasa' : 'Share to Timeline'}</span>
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}
        </form>
      ) : (
        <div className="pb-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id'
                ? 'Masuk Akun VZ untuk mengirim curhat anonim atau memberi dukungan'
                : 'Sign in with VZ Account to share anonymously or send support'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Setelah masuk, Anda bebas memilih tampil sebagai Anonim dengan catatan konten opsional demi ruang curhat yang tetap aman.'
                : 'After signing in, you can choose Anonymous mode with optional content notes to keep peer support safe.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Masuk dengan Akun VZ' : 'Sign In with VZ Account'}</span>
          </button>
        </div>
      )}

      {/* Recovery & Mental Support Feed */}
      {visiblePosts.length === 0 ? (
        <div className="py-10 text-center space-y-2.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {posts.length === 0
              ? lang === 'id'
                ? 'Belum ada catatan di linimasa dukungan pemulihan & ruang curhat.'
                : 'No posts on the recovery & mental support timeline yet.'
              : lang === 'id'
                ? 'Belum ada kiriman pada topik dukungan ini.'
                : 'No posts in this support topic yet.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {lang === 'id'
              ? 'Mulai percakapan yang hangat — bagikan cerita curhat anonim, progres meredakan burnout, atau langkah pemulihan fisik Anda.'
              : 'Start a warm conversation — share an anonymous reflection, burnout recovery step, or physical rehab milestone.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visiblePosts.map((post) => {
            const reacted = post.myReactions ?? [];
            const isHiddenByNote = Boolean(post.contentNote) && !revealedIds[post.id];
            return (
              <article key={post.id} className="py-5 first:pt-1 last:pb-1 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {post.authorName}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{getRecoveryTopicLabel(post.topic, lang)}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="text-sky-700 dark:text-sky-400 font-medium">
                      {getRecoveryMoodLabel(post.mood, lang)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatRelativeTime(post.createdAt, lang)}</span>
                  </div>
                  {post.milestoneLabel && (
                    <span className="text-xs font-mono font-medium text-slate-700 dark:text-slate-300">
                      {post.milestoneLabel}
                    </span>
                  )}
                </div>

                {isHiddenByNote ? (
                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-white">
                        {lang === 'id' ? 'Catatan Konten: ' : 'Content Note: '}
                      </strong>
                      {post.contentNote}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Tampilkan Cerita' : 'Reveal Story'}</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {post.body}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => (authUser ? onReact(post.id, 'semangat') : onRequireAuth())}
                    className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                      reacted.includes('semangat')
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{post.encouragements.semangat}</span>
                    <span>{lang === 'id' ? 'Semangat' : 'Keep Going'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => (authUser ? onReact(post.id, 'peluk') : onRequireAuth())}
                    className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                      reacted.includes('peluk')
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{post.encouragements.peluk}</span>
                    <span>{lang === 'id' ? 'Peluk Hangat' : 'Warm Support'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => (authUser ? onReact(post.id, 'bangga') : onRequireAuth())}
                    className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                      reacted.includes('bangga')
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{post.encouragements.bangga}</span>
                    <span>{lang === 'id' ? 'Bangga' : 'Proud'}</span>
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
                    <span>{lang === 'id' ? 'Dukungan' : 'Replies'}</span>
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
                          <strong className="text-slate-900 dark:text-white">
                            {reply.authorName}
                          </strong>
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
                    onSubmit={(e) => handleReply(e, post.id)}
                    className="pl-4 sm:pl-6 flex items-center gap-2"
                  >
                    <label htmlFor={`rec-reply-${post.id}`} className="sr-only">
                      {lang === 'id' ? 'Tulis pesan dukungan' : 'Write a supportive reply'}
                    </label>
                    <input
                      id={`rec-reply-${post.id}`}
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={
                        lang === 'id'
                          ? 'Tulis kalimat penyemangat yang hangat...'
                          : 'Write a warm message of encouragement...'
                      }
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
                    >
                      {lang === 'id' ? 'Kirim' : 'Send'}
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
