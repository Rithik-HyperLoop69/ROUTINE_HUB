import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Sparkles, ChevronDown } from 'lucide-react';
import StarBorder from './StarBorder';

export default function SearchSection({
  query,
  setQuery,
  onSearch,
  availableSections,
  activeBatchSection,
  onClear,
  loading,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = availableSections
    .filter((s) => s.toUpperCase().includes(query.trim().toUpperCase()))
    .slice(0, 10);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setShowDropdown(false);
    onSearch(query.trim());
  };

  return (
    <div className="w-full max-w-2xl mx-auto" ref={wrapperRef}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Enter Batch_Section (e.g. 70_B)"
              className="w-full bg-[#0d1720] border border-emerald-500/20 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-500/20 rounded-xl pl-11 pr-10 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setShowDropdown(true);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
                aria-label="Clear input"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {showDropdown && filtered.length > 0 && (
              <div className="absolute z-30 left-0 right-0 mt-1.5 bg-[#0e1923] border border-emerald-500/20 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                <div className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 border-b border-slate-800/80">
                  CSE Sections
                </div>
                {filtered.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setQuery(sec);
                      setShowDropdown(false);
                      onSearch(sec);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-200 hover:bg-emerald-500/15 hover:text-emerald-300 flex items-center justify-between transition"
                  >
                    <span className="font-mono-code font-medium">{sec}</span>
                    <span className="text-xs text-slate-500">Dept. of CSE</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative sm:w-32">
            <div className="w-full h-full bg-[#0d1720] border border-emerald-500/20 rounded-xl px-4 py-3.5 text-sm font-semibold text-emerald-300 flex items-center justify-between select-none">
              <span>CSE</span>
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </div>
          </div>
        </div>

        <StarBorder
          type="submit"
          disabled={loading || !query.trim()}
          color="#338f51"
          trailColor="#297d29"
          duration={5}
          direction="clockwise"
          stars={2}
          trailLength={0.25}
          thickness={1}
          radius={12}
          glow={0.6}
          hover="lap"
          sparkle={false}
          clickPulse
          theme="dark"
          backgroundColor="linear-gradient(to right, #10b981, #14b8a6, #06b6d4)"
          textColor="#020617"
          borderColor="rgba(52, 211, 153, 0.35)"
          className="w-full font-bold text-sm shadow-lg shadow-emerald-500/20"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Loading Schedule...' : 'Get Schedule'}</span>
        </StarBorder>
      </form>

      {activeBatchSection ? (
        <div className="mt-4 flex items-center justify-center">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono-code font-semibold">
            {activeBatchSection}
            <button
              onClick={onClear}
              className="hover:text-white transition cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Quick try:
          </span>
          {['70_B', '70_A', '69_A', '71_A', '72_B'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                onSearch(sample);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#0d1720] border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 font-mono-code transition cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
