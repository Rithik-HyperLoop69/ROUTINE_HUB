import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Download } from 'lucide-react';
import { downloadRoutinePdf } from '../utils/pdfExport';

export default function OverviewCard({ data, onOpenCrModal }) {
  const [expanded, setExpanded] = useState(true);
  const { batchSection, batch, section, stats, meta, entries, cr } = data;

  return (
    <div className="relative w-full max-w-2xl mx-auto card-anim-theory border border-emerald-500/15 rounded-2xl overflow-hidden shadow-xl backdrop-blur-sm">
      <div className="px-5 py-3.5 flex items-center justify-between border-b border-slate-800/70">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-emerald-300 transition cursor-pointer"
        >
          {expanded ? <ChevronDown className="w-4 h-4 text-emerald-400" /> : <ChevronUp className="w-4 h-4 text-emerald-400" />}
          <span>Enrolled Courses</span>
        </button>

        <button
          type="button"
          onClick={onOpenCrModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition cursor-pointer"
          title={cr ? `CR: ${cr.name}` : 'View or Apply for CR'}
        >
          <Crown className="w-3.5 h-3.5" />
          <span>CR</span>
        </button>
      </div>

      {expanded && (
        <div className="px-5 py-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-400">Batch</span>
            <span className="font-semibold text-slate-100 font-mono-code">{batch}</span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-400">Section</span>
            <span className="font-semibold text-slate-100 font-mono-code">{section || '—'}</span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-400">Total Courses</span>
            <span className="font-semibold text-slate-100 font-mono-code">{stats.totalCourses}</span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-400">Routine Version</span>
            <span className="font-semibold text-emerald-300 font-mono-code">{meta?.version || '5.1'}</span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-400">Classes per Week</span>
            <span className="font-semibold text-slate-100 font-mono-code">{stats.classesPerWeek} days</span>
          </div>

          <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between">
            <span className="text-slate-300 text-xs sm:text-sm">
              Download PDF for <span className="font-mono-code font-semibold text-emerald-300">{batchSection}</span>
            </span>
            <button
              type="button"
              onClick={() =>
                downloadRoutinePdf({
                  batchSection,
                  entries,
                  version: meta?.version || '5.1',
                })
              }
              className="p-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 hover:text-emerald-200 transition cursor-pointer"
              title={`Download ${batchSection}_Course_Information.pdf`}
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
