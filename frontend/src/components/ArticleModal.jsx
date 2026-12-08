import React, { useEffect } from 'react';
import { X, ExternalLink, Star, Eye, EyeOff, ShieldAlert, Calendar, Tag, BookOpen } from 'lucide-react';

export default function ArticleModal({
  article,
  isRead,
  isStarred,
  onClose,
  onToggleRead,
  onToggleStar
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!article) return null;

  const formattedDate = new Date(article.published_at).toLocaleString(undefined, {
    dateStyle: 'full',
    timeStyle: 'short'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-title"
        className="relative my-auto flex max-h-[min(90vh,900px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#111622] text-slate-200 shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-slate-800 bg-slate-900/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 pr-16 sm:pr-0">
            <span
              className="inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: `${article.source_color || '#0ea5e9'}22`,
                borderColor: `${article.source_color || '#0ea5e9'}66`,
                color: article.source_color || '#38bdf8'
              }}
            >
              {article.source_name}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              {formattedDate}
            </span>
          </div>

          <div className="absolute right-3 top-3 flex items-center gap-1 sm:static sm:shrink-0">
            <button
              onClick={() => onToggleStar(article.id)}
              className={`p-2 rounded-lg transition ${
                isStarred
                  ? 'text-amber-400 bg-amber-400/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              title={isStarred ? 'Saved' : 'Save for Later'}
            >
              <Star className={`w-4 h-4 ${isStarred ? 'fill-amber-400' : ''}`} />
            </button>
            <button
              onClick={() => onToggleRead(article.id)}
              className={`rounded-lg p-2 transition ${isRead ? 'text-slate-500 hover:bg-slate-800 hover:text-slate-200' : 'text-cyan-300 hover:bg-slate-800'}`}
              title={isRead ? 'Mark as Unread' : 'Mark as Read'}
            >
              {isRead ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
            <BookOpen className="h-4 w-4" />
            <span>Article preview</span>
          </div>
          <h1 id="preview-title" className="text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
            {article.title}
          </h1>

          {/* CVE Identifiers */}
          {article.cves && article.cves.length > 0 && (
            <div className="space-y-3 rounded-xl border border-red-900/60 bg-red-950/30 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-300">
                <ShieldAlert className="h-4 w-4" />
                <span>Associated Vulnerabilities (CVEs)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {article.cves.map((cve) => (
                  <a
                    key={cve}
                    href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-red-900/40 text-red-300 border border-red-700/80 hover:bg-red-800 transition"
                  >
                    <span>{cve}</span>
                    <ExternalLink className="w-3 h-3 text-red-400" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Image preview if available */}
          {article.image_url && (
            <div className="flex max-h-80 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-black/40">
              <img
                src={article.image_url}
                alt={article.title}
                className="max-h-80 w-full object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Summary */}
          {article.summary ? (
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 sm:p-5">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Summary</h2>
              <p className="whitespace-pre-line text-[15px] leading-7 text-slate-200">{article.summary}</p>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-700 p-5 text-sm text-slate-400">No summary is available for this article. Open the source to read the full story.</p>
          )}

          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-2">
              <Tag className="w-3.5 h-3.5 text-slate-500" />
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700/60"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
          </div>
        </div>

        {/* Footer with Primary Redirect Button */}
        <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-900/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="max-w-full truncate text-xs text-slate-400 sm:max-w-[45%]" title={article.url}>
            {article.url}
          </span>
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (!isRead) onToggleRead(article.id);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 active:scale-[.99] sm:w-auto"
          >
            <span>Read Full Article on {article.source_name}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
