import React from 'react';
import { getInitialsColor } from '../utils/routineHelpers';

export default function TeachersRow({ teachers, onSelectTeacher }) {
  if (!teachers || teachers.length === 0) return null;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center justify-center gap-5 py-2">
        {teachers.map((t) => {
          const hasProfile = Boolean(t.full_name || t.email || t.phone);
          return (
            <button
              key={t.initial}
              type="button"
              onClick={() => onSelectTeacher(t.initial)}
              className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
              title={t.full_name ? `${t.full_name} (${t.initial})` : `View schedule for ${t.initial}`}
            >
              <div className="relative">
                <div
                  className={`teacher-avatar-ring absolute -inset-1 rounded-full bg-gradient-to-tr ${getInitialsColor(
                    t.initial
                  )} opacity-45 blur-[2px] group-hover:opacity-85 transition`}
                />
                {t.photo_url ? (
                  <img
                    src={t.photo_url}
                    alt={t.initial}
                    className="relative w-14 h-14 rounded-full object-cover border-2 border-emerald-500/40 group-hover:border-emerald-400 transition shadow-lg"
                  />
                ) : (
                  <div
                    className={`relative w-14 h-14 rounded-full bg-gradient-to-br ${getInitialsColor(
                      t.initial
                    )} p-0.5 shadow-lg group-hover:scale-105 transition`}
                  >
                    <div className="w-full h-full rounded-full bg-[#0a131a] flex items-center justify-center">
                      <span className="text-xs font-bold font-mono-code text-slate-100 group-hover:text-emerald-300 transition">
                        {t.initial}
                      </span>
                    </div>
                  </div>
                )}
                <span
                  className={`absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border-2 border-[#070d12] ${
                    hasProfile ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
              </div>
              <span className="text-xs font-medium text-slate-300 group-hover:text-emerald-300 font-mono-code transition">
                {t.initial}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
