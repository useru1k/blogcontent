import React, { useEffect } from 'react';
import { X, ExternalLink, Star, Eye, ShieldAlert, Calendar, User, Tag } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        className="relative w-full max-w-2xl max-h-[85vh] bg-[#111622] border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
              style={{
                backgroundColor: `${article.source_color || '#0ea5e9'}22`,
                borderColor: `${article.source_color || '#0ea5e9'}66`,
                color: article.source_color || '#38bdf8'
              }}
            >
              {article.source_name}
            </span>
            <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formattedDate}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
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
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
              title={isRead ? 'Mark as Unread' : 'Mark as Read'}
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <h1 className="text-xl sm:text-2xl font-bold text-white leading-tight">
            {article.title}
          </h1>

          {/* CVE Identifiers */}
          {article.cves && article.cves.length > 0 && (
            <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-900/60 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-red-400">
                <ShieldAlert className="w-4 h-4" />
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
            <div className="rounded-xl overflow-hidden border border-slate-800 max-h-64 flex items-center justify-center bg-black/40">
              <img
                src={article.image_url}
                alt={article.title}
                className="w-full object-cover max-h-64"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Summary */}
          <div className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
            {article.summary}
          </div>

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

        {/* Footer with Primary Redirect Button */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-slate-500 truncate max-w-xs">
            {article.url}
          </span>
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (!isRead) onToggleRead(article.id);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-cyan-500/20 active:scale-95"
          >
            <span>Read Full Article on {article.source_name}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
