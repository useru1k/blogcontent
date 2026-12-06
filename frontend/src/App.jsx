import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import ArticleCard from './components/ArticleCard';
import ArticleModal from './components/ArticleModal';
import SourceModal from './components/SourceModal';
import { Shield, AlertCircle, RefreshCw, Layers } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [sources, setSources] = useState([]);
  const [articles, setArticles] = useState([]);
  const [selectedHours, setSelectedHours] = useState(24);
  const [customDateRange, setCustomDateRange] = useState(null); // { startDate: 'YYYY-MM-DD', endDate: 'YYYY-MM-DD' } | null
  const [selectedSourceIds, setSelectedSourceIds] = useState([]);
  const [selectedApplicationNames, setSelectedApplicationNames] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [cveOnly, setCveOnly] = useState(false);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'unread' | 'starred'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const latestFeedRequest = useRef(0);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearchQuery(searchQuery.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  // Modals
  const [activeArticle, setActiveArticle] = useState(null);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);

  // Persistence for Read / Starred status
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem('blogcollect_read_ids');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [starredIds, setStarredIds] = useState(() => {
    try {
      const saved = localStorage.getItem('blogcollect_starred_ids');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Save readIds to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('blogcollect_read_ids', JSON.stringify([...readIds]));
    } catch (e) {
      console.error('Failed saving read IDs to localStorage:', e);
    }
  }, [readIds]);

  // Save starredIds to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('blogcollect_starred_ids', JSON.stringify([...starredIds]));
    } catch (e) {
      console.error('Failed saving starred IDs to localStorage:', e);
    }
  }, [starredIds]);

  // Fetch sources list
  const fetchSources = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE}/api/sources`);
      if (resp.ok) {
        const data = await resp.json();
        setSources(data);
        // Default select all enabled sources
        setSelectedSourceIds(data.filter((s) => s.enabled).map((s) => s.id));
        setSelectedApplicationNames([...new Set(data.map((s) => s.application_name).filter(Boolean))]);
      }
    } catch (e) {
      console.error('Failed fetching sources:', e);
    }
  }, []);

  // Fetch articles feed
  const fetchFeed = useCallback(async (forceRefresh = false) => {
    const requestId = ++latestFeedRequest.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        refresh: forceRefresh ? 'true' : 'false'
      });
      if (debouncedSearchQuery) {
        params.set('query', debouncedSearchQuery);
      }

      // If custom date range is active, send start_date/end_date; otherwise send hours
      if (customDateRange && customDateRange.startDate) {
        params.set('hours', '0'); // hours=0 means no hours-based cutoff
        params.set('start_date', customDateRange.startDate);
        if (customDateRange.endDate) {
          params.set('end_date', customDateRange.endDate);
        }
      } else {
        params.set('hours', selectedHours.toString());
      }

      const resp = await fetch(`${API_BASE}/api/feed?${params.toString()}`);
      if (!resp.ok) {
        throw new Error(`Server returned HTTP ${resp.status}`);
      }
      const data = await resp.json();
      if (requestId !== latestFeedRequest.current) return;
      setArticles(data.articles || []);
      setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      if (requestId !== latestFeedRequest.current) return;
      console.error('Failed fetching feed:', e);
      setError(e.message || 'Unable to load security feed.');
    } finally {
      if (requestId === latestFeedRequest.current) setLoading(false);
    }
  }, [selectedHours, customDateRange, debouncedSearchQuery]);

  // Initial load
  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // Custom date range handlers
  const handleSetCustomDateRange = useCallback((startDate, endDate) => {
    setCustomDateRange({ startDate, endDate });
  }, []);

  const handleClearCustomDateRange = useCallback(() => {
    setCustomDateRange(null);
  }, []);

  // Read / Star handlers
  const handleToggleRead = useCallback((id) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleToggleStar = useCallback((id) => {
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleMarkAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      articles.forEach((a) => next.add(a.id));
      return next;
    });
  }, [articles]);

  // Source filters
  const handleToggleSourceFilter = (sourceId) => {
    setSelectedSourceIds((prev) =>
      prev.includes(sourceId) ? prev.filter((id) => id !== sourceId) : [...prev, sourceId]
    );
  };

  // Source Management Handlers
  const handleToggleSourceEnabled = async (sourceId, enabled) => {
    try {
      const resp = await fetch(`${API_BASE}/api/sources/${sourceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled })
      });
      if (resp.ok) {
        setSources((prev) =>
          prev.map((s) => (s.id === sourceId ? { ...s, enabled } : s))
        );
        fetchFeed(true);
      }
    } catch (e) {
      console.error('Error toggling source:', e);
    }
  };

  const handleAddSource = async (newSourceData) => {
    const resp = await fetch(`${API_BASE}/api/sources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSourceData)
    });
    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.detail || 'Failed to add source');
    }
    const added = await resp.json();
    setSources((prev) => [...prev, added]);
    setSelectedSourceIds((prev) => [...prev, added.id]);
    if (added.application_name) {
      setSelectedApplicationNames((prev) => [...new Set([...prev, added.application_name])]);
    }
    fetchFeed(true);
  };

  const handleDeleteSource = async (sourceId) => {
    try {
      const resp = await fetch(`${API_BASE}/api/sources/${sourceId}`, {
        method: 'DELETE'
      });
      if (resp.ok) {
        setSources((prev) => prev.filter((s) => s.id !== sourceId));
        setSelectedSourceIds((prev) => prev.filter((id) => id !== sourceId));
        fetchFeed(true);
      }
    } catch (e) {
      console.error('Error deleting source:', e);
    }
  };

  // Filtered Articles Computation
  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      // 1. Source filter
      if (selectedSourceIds.length > 0 && !selectedSourceIds.includes(article.source_id)) {
        return false;
      }

      if (selectedApplicationNames.length > 0 &&
          !selectedApplicationNames.includes(article.application_name)) {
        return false;
      }

      // 2. View Mode (all / unread / starred)
      const isRead = readIds.has(article.id);
      const isStarred = starredIds.has(article.id);
      if (viewMode === 'unread' && isRead) return false;
      if (viewMode === 'starred' && !isStarred) return false;

      // 3. CVE only
      if (cveOnly && (!article.cves || article.cves.length === 0)) {
        return false;
      }

      return true;
    });
  }, [articles, selectedSourceIds, selectedApplicationNames, viewMode, cveOnly, readIds, starredIds]);

  const unreadCount = useMemo(() => {
    return articles.filter((a) => !readIds.has(a.id)).length;
  }, [articles, readIds]);

  const starredCount = useMemo(() => {
    return articles.filter((a) => starredIds.has(a.id)).length;
  }, [articles, starredIds]);

  const activeSourceCount = sources.filter((s) => s.enabled).length;
  const isCustomActive = !!(customDateRange && customDateRange.startDate);

  return (
    <div className="min-h-screen bg-[#0a0d14] text-slate-200">
      {/* Top Header */}
      <Header
        sourceCount={sources.length}
        activeSourceCount={activeSourceCount}
        loading={loading}
        onRefresh={() => fetchFeed(true)}
        onOpenSources={() => setIsSourceModalOpen(true)}
        lastUpdated={lastRefreshed ? `Updated at ${lastRefreshed}` : null}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Controls & Filter Bar */}
        <FilterBar
          selectedHours={selectedHours}
          onSelectHours={setSelectedHours}
          customDateRange={customDateRange}
          onSetCustomDateRange={handleSetCustomDateRange}
          onClearCustomDateRange={handleClearCustomDateRange}
          isCustomActive={isCustomActive}
          sources={sources.filter((s) => s.enabled)}
          selectedSourceIds={selectedSourceIds}
          onToggleSource={handleToggleSourceFilter}
          applicationNames={[...new Set(sources.filter((s) => s.enabled).map((s) => s.application_name).filter(Boolean))]}
          selectedApplicationNames={selectedApplicationNames}
          onToggleApplication={(applicationName) => setSelectedApplicationNames((prev) =>
            prev.includes(applicationName)
              ? prev.filter((name) => name !== applicationName)
              : [...prev, applicationName]
          )}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          cveOnly={cveOnly}
          onToggleCveOnly={() => setCveOnly((prev) => !prev)}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          unreadCount={unreadCount}
          starredCount={starredCount}
          totalCount={articles.length}
          onMarkAllAsRead={handleMarkAllAsRead}
        />

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-800/80 flex items-center justify-between text-xs text-red-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => fetchFeed(true)}
              className="px-2.5 py-1 bg-red-900/60 hover:bg-red-900 rounded-md text-red-200 font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Article Cards Grid */}
        {loading && articles.length === 0 ? (
          /* Loading Skeletons */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-48 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse p-5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between w-full">
                    <div className="h-4 w-24 bg-slate-800 rounded-full" />
                    <div className="h-4 w-12 bg-slate-800 rounded-full" />
                  </div>
                  <div className="h-5 w-3/4 bg-slate-800 rounded" />
                  <div className="h-10 w-full bg-slate-800/60 rounded" />
                </div>
                <div className="h-6 w-1/3 bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : filteredArticles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                isRead={readIds.has(article.id)}
                isStarred={starredIds.has(article.id)}
                onToggleRead={handleToggleRead}
                onToggleStar={handleToggleStar}
                onPreview={setActiveArticle}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4 text-slate-500">
              <Layers className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No articles found</h3>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              {searchQuery
                ? `No results matching "${searchQuery}". Try a different keyword.`
                : cveOnly
                ? 'No articles mentioning CVEs found in this time range.'
                : isCustomActive
                ? `No articles found between ${customDateRange.startDate} and ${customDateRange.endDate || 'today'}.`
                : 'No articles published in the selected timeframe. Try selecting "3 Days", "7 Days", or "All".'}
            </p>
            <div className="flex items-center gap-2">
              {(searchQuery || cveOnly || viewMode !== 'all' || isCustomActive) && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setCveOnly(false);
                    setViewMode('all');
                    setCustomDateRange(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
                >
                  Reset Filters
                </button>
              )}
              <button
                onClick={() => {
                  setCustomDateRange(null);
                  setSelectedHours(0);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition"
              >
                Show All Recent
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Reader Preview Modal */}
      {activeArticle && (
        <ArticleModal
          article={activeArticle}
          isRead={readIds.has(activeArticle.id)}
          isStarred={starredIds.has(activeArticle.id)}
          onClose={() => setActiveArticle(null)}
          onToggleRead={handleToggleRead}
          onToggleStar={handleToggleStar}
        />
      )}

      {/* Source Management Modal */}
      <SourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
        sources={sources}
        onToggleSource={handleToggleSourceEnabled}
        onAddSource={handleAddSource}
        onDeleteSource={handleDeleteSource}
      />
    </div>
  );
}
