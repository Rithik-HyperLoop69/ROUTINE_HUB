import React from 'react';
import { Coffee } from 'lucide-react';
import { getCurrentWeekDays, buildDayTimeline } from '../utils/routineHelpers';
import NoClassIllustration from './NoClassIllustration';

const OFF_DAY_QUOTES = {
  Saturday: 'Zero lectures on Saturday — recharge before the week begins.',
  Sunday: 'No classes on Sunday. Grab a coffee and own your pace.',
  Monday: 'A quiet Monday off! Catch up on code, rest, or both.',
  Tuesday: 'Free Tuesday unlocked — no rooms, no rush, just breathe.',
  Wednesday: 'Midweek breather! Wednesday is completely class-free.',
  Thursday: 'Thursday is wide open — early weekend starts right now.',
};

export default function DayView({ entries, selectedDay, setSelectedDay, onSelectTeacher }) {
  const weekDays = getCurrentWeekDays();
  const dayEntries = entries.filter((e) => e.day === selectedDay);
  const timeline = buildDayTimeline(dayEntries);
  const activeDayObj = weekDays.find((d) => d.key === selectedDay) || weekDays[0];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5">
      {/* Day Selector Pills */}
      <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
        {weekDays.map((d) => {
          const isActive = d.key === selectedDay;
          const count = entries.filter((e) => e.day === d.key).length;
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelectedDay(d.key)}
              className={`relative w-13 sm:w-14 py-2.5 rounded-xl border text-center transition cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-b from-emerald-400 to-teal-500 border-emerald-300/60 text-slate-950 shadow-lg shadow-emerald-500/25'
                  : 'bg-[#0c151d] border-slate-800 hover:border-emerald-500/40 text-slate-300'
              }`}
            >
              <div className={`text-base font-bold leading-tight ${isActive ? 'text-slate-950' : 'text-slate-100'}`}>
                {d.num}
              </div>
              <div className={`text-[11px] font-medium ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                {d.short}
              </div>
              {count > 0 && !isActive && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Timeline or Empty State */}
      {timeline.length === 0 ? (
        <div key={selectedDay} className="py-8 px-4 text-center space-y-5 animate-dayFadeUp">
          <p className="text-slate-200 text-base sm:text-lg font-medium max-w-md mx-auto leading-relaxed">
            {OFF_DAY_QUOTES[selectedDay] || `No classes scheduled on ${activeDayObj.short}.`}
          </p>
          <NoClassIllustration />
        </div>
      ) : (
        <div key={selectedDay} className="space-y-3 animate-dayFadeUp">
          {timeline.map((item) => {
            if (item.type === 'break') {
              return (
                <div
                  key={item.id}
                  className="break-stripes-animated border border-slate-800/80 rounded-2xl px-5 py-4 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-300">Break Time</div>
                    <div className="text-xs text-slate-400 font-mono-code mt-0.5">
                      {item.startTime} - {item.endTime} ({item.duration})
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-slate-800/70 flex items-center justify-center text-amber-400">
                    <Coffee className="w-4 h-4" />
                  </div>
                </div>
              );
            }

            const isLab = Boolean(item.is_lab);
            return (
              <div
                key={`${item.id}-${item.time_slot}`}
                className={`relative overflow-hidden border border-emerald-500/15 hover:border-emerald-400/35 rounded-2xl p-4 sm:p-5 flex gap-4 sm:gap-5 transition shadow-lg ${
                  isLab ? 'card-anim-lab' : 'card-anim-theory'
                }`}
              >
                <div
                  className={`pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full blur-2xl card-orb-glow ${
                    isLab ? 'bg-amber-500/15' : 'bg-emerald-500/15'
                  }`}
                />
                {/* Left Time Ruler */}
                <div className="w-12 shrink-0 flex flex-col items-center justify-between text-xs font-mono-code text-slate-400 py-0.5 border-r border-slate-800/80 pr-4">
                  <span className="text-slate-200 font-medium">{item.startTime}</span>
                  <div className="my-2 flex flex-col items-center gap-1.5 opacity-50">
                    <span className="w-3 h-[1px] bg-slate-500" />
                    <span className="w-1.5 h-[1px] bg-slate-600" />
                    <span className="w-3 h-[1px] bg-slate-500" />
                    <span className="w-1.5 h-[1px] bg-slate-600" />
                    <span className="w-3 h-[1px] bg-slate-500" />
                  </div>
                  <span className="text-slate-200 font-medium">{item.endTime}</span>
                </div>

                {/* Right Class Details */}
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-emerald-300 leading-snug">
                      {item.course_name}
                    </h3>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        isLab
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      }`}
                    >
                      {isLab ? 'Lab' : 'Theory'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs sm:text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Course</span>
                      <span className="font-mono-code font-semibold text-slate-100">{item.course_code}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Section</span>
                      <span className="font-mono-code font-semibold text-slate-100">
                        {item.course_code}({item.section_raw})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Teacher</span>
                      <button
                        type="button"
                        onClick={() => onSelectTeacher(item.teacher_initial)}
                        className="font-mono-code font-semibold text-emerald-400 hover:text-emerald-300 underline decoration-emerald-500/40 underline-offset-2 cursor-pointer"
                      >
                        {item.teacher_initial}
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Room</span>
                      <span className="font-mono-code font-semibold text-slate-100 text-right">{item.room}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
