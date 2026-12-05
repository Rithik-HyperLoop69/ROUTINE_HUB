import React from 'react';
import { Calendar, Flame, Feather, Building2, User } from 'lucide-react';
import { DAYS, TIME_SLOTS } from '../utils/routineHelpers';

export default function WeekView({ entries, stats, onSelectTeacher }) {
  // Build lookup: day -> time_slot -> array of entries
  const grid = {};
  for (const d of DAYS) {
    grid[d.key] = {};
    for (const slot of TIME_SLOTS) grid[d.key][slot] = [];
  }
  for (const e of entries) {
    if (grid[e.day] && grid[e.day][e.time_slot]) {
      grid[e.day][e.time_slot].push(e);
    }
  }

  const busiestShort = stats.busiestDay ? stats.busiestDay.day.slice(0, 3) : '—';
  const lightestShort = stats.lightestDay ? stats.lightestDay.day.slice(0, 3) : '—';

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5">
      {/* Stat Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto">
        <div className="bg-[#0c151d]/90 border border-cyan-500/20 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100 font-mono-code">{stats.totalClasses}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Slots
            </div>
          </div>
        </div>

        <div className="bg-[#0c151d]/90 border border-rose-500/20 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100">{busiestShort}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Busiest Day ({stats.busiestDay?.count || 0})
            </div>
          </div>
        </div>

        <div className="bg-[#0c151d]/90 border border-emerald-500/20 rounded-2xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Feather className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-100">{lightestShort}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Lightest Day ({stats.lightestDay?.count || 0})
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Timetable Grid */}
      <div className="bg-[#0c151d]/90 border border-emerald-500/15 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="bg-[#0f1d28] border-b border-slate-800">
                <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-300 w-28">
                  Day
                </th>
                {TIME_SLOTS.map((slot) => (
                  <th
                    key={slot}
                    className="px-3 py-3.5 text-xs font-bold font-mono-code text-slate-200 text-center border-l border-slate-800/80"
                  >
                    {slot}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {DAYS.map((d) => (
                <tr key={d.key} className="hover:bg-slate-900/30 transition">
                  <td className="px-4 py-4 text-xs sm:text-sm font-semibold text-slate-200 bg-[#0a131a]/60">
                    {d.key}
                  </td>
                  {TIME_SLOTS.map((slot) => {
                    const cellItems = grid[d.key][slot] || [];
                    return (
                      <td
                        key={slot}
                        className="px-2.5 py-2.5 border-l border-slate-800/70 align-middle text-center"
                      >
                        {cellItems.length === 0 ? (
                          <span className="text-slate-600 text-xs">—</span>
                        ) : (
                          <div className="space-y-1.5">
                            {cellItems.map((item) => {
                              const isLab = Boolean(item.is_lab);
                              return (
                                <div
                                  key={`${item.id}-${item.section_raw}`}
                                  className="bg-[#111e29] border border-slate-700/60 hover:border-emerald-500/40 rounded-xl p-2.5 text-left transition"
                                >
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
                                        isLab ? 'bg-amber-400' : 'bg-cyan-400'
                                      }`}
                                    />
                                    <span
                                      className={`text-xs font-bold font-mono-code truncate ${
                                        isLab ? 'text-amber-300' : 'text-cyan-300'
                                      }`}
                                    >
                                      {item.course_code}({item.section_raw})
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
                                    <span className="inline-flex items-center gap-1 truncate max-w-[115px]" title={item.room}>
                                      <Building2 className="w-3 h-3 text-slate-500 shrink-0" />
                                      <span className="truncate">{item.room}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onSelectTeacher(item.teacher_initial)}
                                      className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-mono-code font-semibold cursor-pointer"
                                    >
                                      <User className="w-3 h-3 shrink-0" />
                                      {item.teacher_initial}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
