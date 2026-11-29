import React from 'react';
import { Search, X, Bug, Star, CheckCheck, Filter } from 'lucide-react';

const TIME_OPTIONS = [
  { label: '6h', value: 6, full: 'Past 6 Hours' },
  { label: '12h', value: 12, full: 'Past 12 Hours' },
  { label: '24h', value: 24, full: 'Past 24 Hours' },
  { label: '3d', value: 72, full: 'Past 3 Days' },
  { label: '7d', value: 168, full: 'Past 7 Days' },
  { label: 'All', value: 0, full: 'All Recent' },
];

export default function FilterBar({
  selectedHours,
  onSelectHours,
  sources,
  selectedSourceIds,
  onToggleSource,
  searchQuery,
  onSearchChange,
  cveOnly,
  onToggleCveOnly,
  viewMode,
  onChangeViewMode,
  unreadCount,
  starredCount,
  totalCount,
  onMarkAllAsRead
}) {
  return (
    <div className="space-y-3.5 mb-6">
      {/* Top Bar: Time Presets & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
        {/* Time Presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 hidden sm:inline">
            Timeframe:
          </span>
          {TIME_OPTIONS.map((opt) => {
            const isActive = selectedHours === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => onSelectHours(opt.value)}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-300'
                }`}
                title={opt.full}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="relative flex-1 md:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search CVE, malware, vendor..."
            className="w-full bg-slate-950 border border-slate-700/80 rounded-lg pl-9 pr-8 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Second Bar: Tabs, Quick Filters & Counters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* View Mode Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => onChangeViewMode('all')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              viewMode === 'all'
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({totalCount})
          </button>
          <button
            onClick={() => onChangeViewMode('unread')}
            className={`px-3 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 ${
              viewMode === 'unread'
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800 font-mono">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => onChangeViewMode('starred')}
            className={`px-3 py-1.5 rounded-md font-medium transition flex items-center gap-1.5 ${
              viewMode === 'starred'
                ? 'bg-slate-800 text-amber-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-400" />
            <span>Saved ({starredCount})</span>
          </button>
        </div>

        {/* Quick Flags & Actions */}
        <div className="flex items-center gap-2">
          {/* CVE Only Button */}
          <button
            onClick={onToggleCveOnly}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
              cveOnly
                ? 'bg-red-500/15 border-red-500/60 text-red-400'
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bug className="w-3.5 h-3.5" />
            <span>CVEs Only</span>
          </button>

          {/* Mark all as read */}
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllAsRead}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 transition"
              title="Mark all current articles as read"
            >
              <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Third Bar: Source Pills */}
      {sources && sources.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3" /> Filter by:
          </span>
          {sources.map((s) => {
            const isSelected = selectedSourceIds.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => onToggleSource(s.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-800 border-slate-600 text-slate-200 font-medium'
                    : 'bg-slate-950/60 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-400'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: s.color || '#6366f1' }}
                />
                <span>{s.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
