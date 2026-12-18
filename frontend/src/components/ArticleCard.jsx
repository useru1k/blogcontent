import React, { useState } from 'react';
import { ExternalLink, Star, Eye, EyeOff, Copy, Check, ShieldAlert, BookOpen } from 'lucide-react';

function formatRelativeTime(isoString) {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay === 1) return 'Yesterday';
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

export default function ArticleCard({
  article,
  isRead,
  isStarred,
  onToggleRead,
  onToggleStar,
  onPreview
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(article.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Unable to copy article link:', error);
    }
  };

  return (
    <div
      className={`group relative flex flex-col justify-between p-4 sm:p-5 rounded-xl border transition-all duration-200 ${
        isRead
          ? 'bg-slate-900/40 border-slate-800/60 opacity-80 hover:opacity-100 hover:border-slate-700'
          : 'bg-slate-900/90 border-slate-800 hover:border-cyan-500/50 shadow-lg shadow-black/20 hover:shadow-cyan-950/20'
      }`}
    >
      {/* Top Header: Source Badge & Relative Time */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Source Badge */}
            <span
              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full text-white shadow-sm flex items-center gap-1.5"
              style={{
                backgroundColor: `${article.source_color || '#0ea5e9'}22`,
                borderColor: `${article.source_color || '#0ea5e9'}66`,
                borderWidth: '1px',
                color: article.source_color || '#38bdf8'
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: article.source_color || '#38bdf8' }}
              />
              {article.source_name}
            </span>

            {/* Relative Time */}
            <span className="text-xs text-slate-400 font-mono">
              {formatRelativeTime(article.published_at)}
            </span>
          </div>

          {/* Right Action Icons (Star & Read) */}
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {/* Star Toggle */}
            <button
              type="button"
              onClick={() => onToggleStar(article.id)}
              aria-label={isStarred ? 'Remove bookmark' : 'Save article for later'}
              aria-pressed={isStarred}
              className={`min-h-10 min-w-10 flex items-center justify-center p-1.5 rounded-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                isStarred
                  ? 'text-amber-400 hover:text-amber-300 bg-amber-400/10'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
              }`}
              title={isStarred ? 'Remove Bookmark' : 'Save for Later'}
            >
              <Star className={`w-4 h-4 ${isStarred ? 'fill-amber-400' : ''}`} />
            </button>

            {/* Read Toggle */}
            <button
              type="button"
              onClick={() => onToggleRead(article.id)}
              aria-label={isRead ? 'Mark as unread' : 'Mark as read'}
              aria-pressed={isRead}
              className={`min-h-10 min-w-10 flex items-center justify-center p-1.5 rounded-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                isRead
                  ? 'text-slate-500 hover:text-slate-300'
                  : 'text-cyan-400 hover:text-cyan-300 bg-cyan-950/40'
              }`}
              title={isRead ? 'Mark as Unread' : 'Mark as Read'}
            >
              {isRead ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Title */}
        <button type="button" onClick={() => onPreview(article)} className="block w-full rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
          <h2 className="mb-2 line-clamp-2 text-base font-semibold leading-snug text-slate-100 transition-colors group-hover:text-cyan-300 sm:text-[17px]">
            {article.title}
          </h2>
        </button>

        {/* Summary Excerpt */}
        {article.summary && (
          <p className="text-xs sm:text-[13px] text-slate-400 line-clamp-3 leading-relaxed mb-3">
            {article.summary}
          </p>
        )}

        {/* CVE Tags */}
        {article.cves && article.cves.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-3" onClick={(e) => e.stopPropagation()}>
            {article.cves.map((cve) => (
              <a
                key={cve}
                href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-red-950/80 text-red-400 border border-red-800/80 hover:bg-red-900 hover:text-red-300 transition shadow-sm"
                title={`View ${cve} on NIST NVD`}
              >
                <ShieldAlert className="w-3 h-3 text-red-400" />
                {cve}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div
        className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview Button */}
        <button
          onClick={() => onPreview(article)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 transition"
        >
          <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
          <span>Quick Preview</span>
        </button>

        {/* Right Links */}
        <div className="flex items-center gap-2">
          {/* Copy Link */}
          <button
            onClick={handleCopy}
            aria-label={copied ? 'Article link copied' : 'Copy article link'}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-200 p-1.5 rounded-md hover:bg-slate-800 transition"
            title="Copy Article Link"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Direct Redirect Link */}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Read article on ${article.source_name} (opens in new tab)`}
            onClick={() => !isRead && onToggleRead(article.id)}
            className="inline-flex items-center gap-1 font-medium text-cyan-400 hover:text-cyan-300 hover:underline px-2 py-1 rounded-md"
          >
            <span>Read on {article.source_name}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
