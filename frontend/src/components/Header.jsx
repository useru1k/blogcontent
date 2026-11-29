import React from 'react';
import { ShieldAlert, RefreshCw, SlidersHorizontal, Radio, Clock } from 'lucide-react';

export default function Header({
  sourceCount,
  activeSourceCount,
  loading,
  onRefresh,
  onOpenSources,
  lastUpdated
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0a0d14]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 ring-1 ring-white/10">
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white tracking-tight">
                Blog<span className="text-cyan-400">Collect</span>
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-800/60">
                SecFeed
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Centralized Cybersecurity, Exploits & CVE Dashboard
            </p>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {lastUpdated && (
            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>{lastUpdated}</span>
            </div>
          )}

          {/* Manage Sources Button */}
          <button
            onClick={onOpenSources}
            className="flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 hover:border-slate-600 transition shadow-sm"
            title="Configure Websites & Feeds"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Sources</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
              {activeSourceCount}/{sourceCount}
            </span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => onRefresh(true)}
            disabled={loading}
            className={`flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-lg text-white transition shadow-sm ${
              loading
                ? 'bg-cyan-600/60 cursor-not-allowed'
                : 'bg-cyan-600 hover:bg-cyan-500 active:scale-95 shadow-cyan-600/20 shadow-md'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Fetching...' : 'Sync Now'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
