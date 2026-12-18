import React, { useState } from 'react';
import { Search, X, Bug, Star, CheckCheck, Filter, CalendarRange, ChevronDown } from 'lucide-react';

const TIME_OPTIONS = [
  { label: '6h', value: 6, full: 'Past 6 Hours' },
  { label: '12h', value: 12, full: 'Past 12 Hours' },
  { label: '24h', value: 24, full: 'Past 24 Hours' },
  { label: '2d', value: 48, full: 'Past 2 Days' },
  { label: '3d', value: 72, full: 'Past 3 Days' },
  { label: '7d', value: 168, full: 'Past 7 Days' },
  { label: 'All', value: 0, full: 'All Recent' },
];

function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function toLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function FilterBar({
  selectedHours,
  onSelectHours,
  customDateRange,
  onSetCustomDateRange,
  onClearCustomDateRange,
  isCustomActive,
  sources,
  selectedSourceIds,
  onToggleSource,
  applicationNames = [],
  selectedApplicationNames = [],
  onToggleApplication,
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
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(customDateRange?.startDate || '');
  const [tempEndDate, setTempEndDate] = useState(customDateRange?.endDate || '');

  // Get today's date string in YYYY-MM-DD
  const todayStr = toLocalDateString(new Date());

  const toggleDatePicker = () => {
    if (!showDatePicker && isCustomActive) {
      setTempStartDate(customDateRange.startDate);
      setTempEndDate(customDateRange.endDate || '');
    }
    setShowDatePicker((prev) => !prev);
  };

  const handleApplyCustomRange = () => {
    if (tempStartDate) {
      onSetCustomDateRange(tempStartDate, tempEndDate || todayStr);
      setShowDatePicker(false);
    }
  };

  const handleClearCustom = () => {
    setTempStartDate('');
    setTempEndDate('');
    onClearCustomDateRange();
    setShowDatePicker(false);
  };

  const handlePresetClick = (value) => {
    // Clicking a preset clears any custom date range
    setTempStartDate('');
    setTempEndDate('');
    onClearCustomDateRange();
    onSelectHours(value);
  };

  return (
    <div className="space-y-3.5 mb-6">
      {/* Top Bar: Time Presets, Custom Date & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
        {/* Time Presets + Custom Date */}
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 pb-1 md:pb-0">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 hidden sm:inline">
            Timeframe:
          </span>
          {TIME_OPTIONS.map((opt) => {
            const isActive = !isCustomActive && selectedHours === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => handlePresetClick(opt.value)}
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

          {/* Separator */}
          <div className="w-px h-5 bg-slate-700/80 mx-0.5 hidden sm:block" />

          {/* Custom Date Range Button */}
          <div className="relative">
            <button
              onClick={toggleDatePicker}
              aria-haspopup="dialog"
              aria-expanded={showDatePicker}
              className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                isCustomActive
                  ? 'bg-purple-500 text-white font-bold shadow-md shadow-purple-500/20'
                  : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-300'
              }`}
              title="Pick a custom date range"
            >
              <CalendarRange className="w-3.5 h-3.5" />
              {isCustomActive && customDateRange?.startDate ? (
                <span>
                  {formatDateLabel(customDateRange.startDate)}
                  {customDateRange.endDate && customDateRange.endDate !== customDateRange.startDate
                    ? ` → ${formatDateLabel(customDateRange.endDate)}`
                    : ''}
                </span>
              ) : (
                <span>Custom</span>
              )}
              <ChevronDown className={`w-3 h-3 transition-transform ${showDatePicker ? 'rotate-180' : ''}`} />
            </button>

            {/* Date Picker Dropdown */}
            {showDatePicker && (
              <div role="dialog" aria-label="Custom date range" className="absolute left-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-slate-700/80 bg-[#111622] p-4 shadow-2xl shadow-black/50 sm:p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Custom date range</h4>
                    <p className="mt-1 text-[11px] text-slate-400">Choose dates or start with a quick range.</p>
                  </div>
                  <button
                    onClick={() => setShowDatePicker(false)}
                    aria-label="Close date range picker"
                    className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* From Date */}
                <div className="mb-3">
                  <label htmlFor="custom-start-date" className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Start date
                  </label>
                  <input
                    id="custom-start-date"
                    type="date"
                    value={tempStartDate}
                    max={todayStr}
                    onChange={(e) => setTempStartDate(e.target.value)}
                    className="block min-w-0 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 transition [color-scheme:dark] focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                {/* To Date */}
                <div className="mb-4">
                  <label htmlFor="custom-end-date" className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    End date
                  </label>
                  <input
                    id="custom-end-date"
                    type="date"
                    value={tempEndDate}
                    min={tempStartDate || undefined}
                    max={todayStr}
                    onChange={(e) => setTempEndDate(e.target.value)}
                    className="block min-w-0 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 transition [color-scheme:dark] focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                {/* Quick Presets Inside Picker */}
                <div className="mb-4 border-t border-slate-800 pt-3">
                  <span className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-slate-500">Quick ranges</span>
                  <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Today', days: 0 },
                    { label: 'Yesterday', days: 1 },
                    { label: 'Last 3 days', days: 3 },
                    { label: 'Last week', days: 7 },
                    { label: 'Last 2 weeks', days: 14 },
                    { label: 'Last month', days: 30 },
                  ].map((qp) => (
                    <button
                      key={qp.label}
                      onClick={() => {
                        const end = new Date();
                        const start = new Date(end);
                        start.setDate(start.getDate() - qp.days);
                        setTempStartDate(toLocalDateString(start));
                        setTempEndDate(toLocalDateString(end));
                      }}
                      className="rounded-lg border border-slate-700/70 bg-slate-800/70 px-2 py-1.5 text-[10px] text-slate-300 transition hover:border-purple-500/50 hover:bg-slate-700 hover:text-white"
                    >
                      {qp.label}
                    </button>
                  ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleApplyCustomRange}
                    disabled={!tempStartDate}
                    className="flex-1 rounded-lg bg-purple-500 px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-500/20 transition hover:bg-purple-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Apply dates
                  </button>
                  {isCustomActive && (
                    <button
                      onClick={handleClearCustom}
                      className="rounded-lg bg-slate-800 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative flex-1 md:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search full article content..."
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
            type="button"
            onClick={() => onChangeViewMode('all')}
            aria-pressed={viewMode === 'all'}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              viewMode === 'all'
                ? 'bg-slate-800 text-cyan-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('unread')}
            aria-pressed={viewMode === 'unread'}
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
            type="button"
            onClick={() => onChangeViewMode('starred')}
            aria-pressed={viewMode === 'starred'}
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
            type="button"
            onClick={onToggleCveOnly}
            aria-pressed={cveOnly}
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
                type="button"
                key={s.id}
                onClick={() => onToggleSource(s.id)}
                aria-pressed={isSelected}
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
      {applicationNames.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3" /> Applications:
          </span>
          {applicationNames.map((applicationName) => {
            const isSelected = selectedApplicationNames.includes(applicationName);
            return (
              <button
                type="button"
                key={applicationName}
                onClick={() => onToggleApplication(applicationName)}
                aria-pressed={isSelected}
                className={`px-2.5 py-1 rounded-full border transition whitespace-nowrap ${
                  isSelected
                    ? 'bg-cyan-950/70 border-cyan-800 text-cyan-200 font-medium'
                    : 'bg-slate-950/60 border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-400'
                }`}
              >
                {applicationName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
