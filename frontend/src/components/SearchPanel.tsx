'use client';

import React, { useState, useEffect } from 'react';
import { SearchResult, api } from '../lib/api';
import { Search, Building2, User, HelpCircle, ArrowRight, Zap, RefreshCw, X } from 'lucide-react';

interface SearchPanelProps {
  onSelectEntity: (entityId: string) => void;
  onFindShortestPath: (startId: string, endId: string) => void;
  isLoading: boolean;
}

export default function SearchPanel({
  onSelectEntity,
  onFindShortestPath,
  isLoading
}: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shortest Path State
  const [startId, setStartId] = useState('');
  const [endId, setEndId] = useState('');
  const [showPathTool, setShowPathTool] = useState(false);

  // Trigger search on query change
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      setError(null);
      try {
        const searchResults = await api.search(query);
        setResults(searchResults);
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Search failed');
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  const handleEntityClick = (entityId: string) => {
    onSelectEntity(entityId);
    setQuery('');
    setResults([]);
  };

  const handleShortestPathSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startId.trim() || !endId.trim()) return;
    onFindShortestPath(startId.trim(), endId.trim());
  };

  return (
    <div className="flex flex-col bg-card border border-border rounded-xl p-4 text-slate-100 shadow-lg w-full flex-1 min-h-[300px]">
      {/* Tab toggle */}
      <div className="flex border-b border-border mb-4">
        <button
          onClick={() => setShowPathTool(false)}
          className={`flex-1 pb-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
            !showPathTool ? 'border-b-2 border-accent text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          Entity Search
        </button>
        <button
          onClick={() => setShowPathTool(true)}
          className={`flex-1 pb-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
            showPathTool ? 'border-b-2 border-accent text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          Shortest Path Tool
        </button>
      </div>

      {/* Main Panel Body */}
      {!showPathTool ? (
        <div className="flex-1 flex flex-col gap-3">
          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search Alexander, Apex, C001, P004..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-[#0a0f1d] text-slate-50 placeholder-gray-500 rounded-lg pl-10 pr-4 py-2 text-sm border border-border focus:outline-none focus:border-accent transition-colors"
            />
            <div className="absolute left-3 top-2.5 text-gray-500">
              {isSearching ? (
                <RefreshCw className="w-4 h-4 animate-spin text-accent" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </div>
            {query.trim().length > 0 && (
              <button
                onClick={() => { setQuery(''); setResults([]); }}
                className="absolute right-3 top-2.5 text-gray-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Results Area */}
          <div className="flex-1 overflow-y-auto max-h-[220px] pr-1">
            {error && (
              <div className="text-xs text-red-400 bg-red-950/20 border border-red-900/50 p-2 rounded">
                {error}
              </div>
            )}
            
            {results.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {results.map((entity) => (
                  <button
                    key={entity.id}
                    onClick={() => handleEntityClick(entity.id)}
                    className="flex items-center justify-between text-left p-2 bg-[#0e1525]/50 border border-border hover:border-accent/40 rounded-lg hover:bg-[#16213a]/50 transition-all group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-md ${
                        entity.label === 'Company' ? 'bg-accent/10 text-accent' : 'bg-warning/10 text-warning'
                      }`}>
                        {entity.label === 'Company' ? (
                          <Building2 className="w-4 h-4" />
                        ) : (
                          <User className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-slate-100 group-hover:text-accent transition-colors truncate max-w-[160px]">
                          {entity.name}
                        </span>
                        <span className="text-[9px] text-gray-500 font-mono">{entity.id}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {entity.label === 'Company' && entity.risk_score !== undefined && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          entity.risk_score >= 70 ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'
                        }`}>
                          Risk: {entity.risk_score}%
                        </span>
                      )}
                      {entity.label === 'Person' && entity.is_pep && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-yellow-500/10 text-yellow-400 rounded">
                          PEP
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : query.trim().length >= 2 && !isSearching ? (
              <p className="text-xs text-gray-500 text-center py-4">No matching entities found.</p>
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">
                Enter name or ID to search. Try "Apex", "Alexander", "P004".
              </p>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleShortestPathSubmit} className="flex-1 flex flex-col gap-3">
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Find the shortest network path (up to 10 hops) connecting two entities.
          </p>

          <div className="flex flex-col gap-2.5">
            <div>
              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Start Entity ID</label>
              <input
                type="text"
                placeholder="e.g. P001 (Alexander)"
                value={startId}
                onChange={(e) => setStartId(e.target.value)}
                className="w-full bg-[#0a0f1d] text-slate-50 placeholder-gray-500 rounded-lg px-3 py-1.5 text-xs border border-border focus:outline-none focus:border-accent"
                required
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Target Entity ID</label>
              <input
                type="text"
                placeholder="e.g. C004 (Nova Retail)"
                value={endId}
                onChange={(e) => setEndId(e.target.value)}
                className="w-full bg-[#0a0f1d] text-slate-50 placeholder-gray-500 rounded-lg px-3 py-1.5 text-xs border border-border focus:outline-none focus:border-accent"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !startId.trim() || !endId.trim()}
            className="w-full mt-2 bg-accent/20 border border-accent/40 text-accent hover:bg-accent/30 hover:border-accent px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            <Zap className="w-3.5 h-3.5" />
            Trace Connection Path
            <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>
      )}
    </div>
  );
}
