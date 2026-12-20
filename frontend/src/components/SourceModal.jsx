import React, { useState } from 'react';
import { X, Plus, Trash2, CheckCircle2, AlertCircle, Loader2, Globe, Rss, Radio } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export default function SourceModal({
  isOpen,
  onClose,
  sources,
  onToggleSource,
  onAddSource,
  onDeleteSource
}) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('General');
  const [applicationName, setApplicationName] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleTestFeed = async () => {
    if (!url.trim()) return;
    setTesting(true);
    setTestResult(null);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/api/sources/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = await resp.json();
      if (data.valid) {
        setTestResult(data);
        if (!name.trim() && data.title) {
          setName(data.title);
        }
      } else {
        setError(data.error || 'Invalid feed or unable to fetch.');
      }
    } catch (e) {
      setError(e.message || 'Network error while testing.');
    } finally {
      setTesting(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    setAdding(true);
    setError(null);
    try {
      await onAddSource({
        name: name.trim(),
        url: url.trim(),
        category: category.trim() || 'General',
        application_name: applicationName.trim() || null
      });
      setName('');
      setUrl('');
      setCategory('General');
      setApplicationName('');
      setTestResult(null);
    } catch (err) {
      setError(err.message || 'Failed to add source');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] bg-[#111622] border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-950/80 text-cyan-400 border border-cyan-800/80">
              <Rss className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Manage Feed Sources</h2>
              <p className="text-xs text-slate-400">
                Enable, disable, or add new cybersecurity websites to monitor
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Active Sources List */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Configured Sources ({sources.length})
            </h3>
            <div className="space-y-2">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: src.color || '#0ea5e9' }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">{src.name}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-800 text-slate-400 font-mono">
                          {src.category}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 truncate max-w-xs block font-mono">
                        {src.url}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Toggle switch */}
                    <button
                      onClick={() => onToggleSource(src.id, !src.enabled)}
                      type="button"
                      role="switch"
                      aria-checked={src.enabled}
                      aria-label={`${src.enabled ? 'Disable' : 'Enable'} ${src.name}`}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                        src.enabled ? 'bg-cyan-500' : 'bg-slate-700'
                      }`}
                      title={src.enabled ? 'Enabled' : 'Disabled'}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          src.enabled ? 'translate-x-5' : 'translate-x-1'
                        }`}
                      />
                    </button>

                    {/* Delete custom button */}
                    {onDeleteSource && (
                      <button
                        onClick={() => onDeleteSource(src.id)}
                        type="button"
                        aria-label={`Delete ${src.name}`}
                        className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800 transition"
                        title="Delete Source"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add New Source Section */}
          <div className="p-4 sm:p-5 rounded-xl bg-slate-900/40 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Plus className="w-4 h-4" />
              <span>Add Custom Cybersecurity Site / Feed</span>
            </div>

            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Website Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Krebs on Security"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Threat Intel / Exploits"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Application Name <span className="text-slate-500">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={applicationName}
                    onChange={(e) => setApplicationName(e.target.value)}
                    placeholder="e.g. Microsoft Exchange, FortiGate"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Website URL or RSS Feed URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setTestResult(null);
                    }}
                    placeholder="https://example.com/feed or https://example.com"
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleTestFeed}
                    disabled={testing || !url.trim()}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
                  >
                    {testing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                    ) : (
                      <Radio className="w-3.5 h-3.5 text-cyan-400" />
                    )}
                    <span>Test</span>
                  </button>
                </div>
              </div>

              {/* Test Result Feedback */}
              {testResult && (
                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/80 text-xs text-emerald-300 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Feed verified! Found {testResult.entry_count} articles.
                    </p>
                    <p className="text-emerald-400/80 text-[11px] truncate">
                      Latest: "{testResult.sample_title}"
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/80 text-xs text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={adding || !name.trim() || !url.trim()}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition disabled:opacity-50 shadow-md shadow-cyan-500/20"
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>Add Source to Dashboard</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
