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
  const todayStr = new Date().toISOString().slice(0, 10);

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
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 flex-wrap">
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
              onClick={() => setShowDatePicker((prev) => !prev)}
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
              <div className="absolute left-0 top-full mt-2 z-40 w-72 bg-[#111622] border border-slate-700 rounded-xl shadow-2xl shadow-black/40 p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white">Select Date Range</h4>
                  <button
                    onClick={() => setShowDatePicker(false)}
                    className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* From Date */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1 uppercase tracking-wider">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={tempStartDate}
                    max={todayStr}
                    onChange={(e) => setTempStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition [color-scheme:dark]"
                  />
                </div>

                {/* To Date */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1 uppercase tracking-wider">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={tempEndDate}
                    min={tempStartDate || undefined}
                    max={todayStr}
                    onChange={(e) => setTempEndDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition [color-scheme:dark]"
                  />
                </div>

                {/* Quick Presets Inside Picker */}
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] text-slate-500 w-full mb-0.5">Quick pick:</span>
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
                        const start = new Date();
                        start.setDate(start.getDate() - qp.days);
                        setTempStartDate(start.toISOString().slice(0, 10));
                        setTempEndDate(end.toISOString().slice(0, 10));
                      }}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition border border-slate-700/50"
                    >
                      {qp.label}
                    </button>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleApplyCustomRange}
                    disabled={!tempStartDate}
                    className="flex-1 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-purple-500/20"
                  >
                    Apply Range
                  </button>
                  {isCustomActive && (
                    <button
                      onClick={handleClearCustom}
                      className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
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
