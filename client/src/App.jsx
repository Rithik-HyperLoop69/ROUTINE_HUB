import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, LayoutGrid, ShieldCheck, GraduationCap } from 'lucide-react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import SearchSection from './components/SearchSection';
import OverviewCard from './components/OverviewCard';
import TeachersRow from './components/TeachersRow';
import DayView from './components/DayView';
import WeekView from './components/WeekView';
import CrModal from './components/CrModal';
import TeacherModal from './components/TeacherModal';
import AdminModal from './components/AdminModal';
import NeonLogo from './components/NeonLogo';
import Preloader from './components/Preloader';
import { getTodayRoutineDay } from './utils/routineHelpers';

export default function App() {
  const [meta, setMeta] = useState(null);
  const [availableSections, setAvailableSections] = useState([]);
  const [query, setQuery] = useState('');
  const [routineData, setRoutineData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week'
  const [selectedDay, setSelectedDay] = useState(() => getTodayRoutineDay());

  const [crModalOpen, setCrModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const [appReady, setAppReady] = useState(false);
  const [initError, setInitError] = useState(null);

  const loadMeta = useCallback(async ({ throwOnError = false } = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch('/api/meta', { signal: controller.signal });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const json = await res.json();
      setMeta(json.meta);
      setAvailableSections(json.availableSections || []);
      return true;
    } catch (err) {
      if (throwOnError) {
        throw err.name === 'AbortError'
          ? new Error('Connection timed out. Please check if the server is running.')
          : new Error('Unable to reach the routine server.');
      }
      return false;
    } finally {
      clearTimeout(timer);
    }
  }, []);

  const initializeApp = useCallback(async () => {
    setInitError(null);
    try {
      const fontsReady = document.fonts?.ready
        ? Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ])
        : Promise.resolve();

      const reduceMotion =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const minShowcase = reduceMotion
        ? Promise.resolve()
        : new Promise((resolve) => setTimeout(resolve, 1600));

      await Promise.all([loadMeta({ throwOnError: true }), fontsReady, minShowcase]);
      setAppReady(true);
    } catch (err) {
      setInitError(err.message || 'Initialization failed.');
    }
  }, [loadMeta]);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  const handleSearch = async (batchSection) => {
    const clean = batchSection.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/routine/${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch routine');
      if (!json.entries || json.entries.length === 0) {
        setRoutineData(null);
        setError(`No classes found for "${clean}". Try e.g. 70_B, 70_A, 69_A, or 71_A.`);
      } else {
        setRoutineData(json);
        setSelectedDay(getTodayRoutineDay());
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setRoutineData(null);
    setQuery('');
    setError('');
  };

  const handleRoutineUpdated = () => {
    loadMeta();
    if (routineData?.batchSection) {
      handleSearch(routineData.batchSection);
    }
  };

  return (
    <>
      <Preloader
        isReady={appReady}
        error={initError}
        onRetry={initializeApp}
        onDismiss={() => {
          setInitError(null);
          setAppReady(true);
        }}
      />

      <div
        className={`min-h-screen flex flex-col transition-opacity duration-500 ease-out ${
          appReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#070d12]/80 border-b border-emerald-500/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-2 text-left cursor-pointer group"
            aria-label="Routine HUB Home"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="w-40 sm:w-48 h-11 relative">
              <NeonLogo
                text="Routine HUB"
                fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
                fontWeight={700}
                scale={0.86}
                colors={['#10b981', '#84cc16', '#84cc16', '#052e32', '#6ff7d6', '#b3f05a', '#b8972b', '#121646']}
                baseColor="#10b981"
                heat={0.5}
                radius={1.5}
                softness={0.25}
                swell={0.1}
                idle="drift"
                speed={2}
                igniteOnClick={true}
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0d1720] hover:bg-[#12222f] border border-emerald-500/25 text-xs font-semibold text-emerald-300 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 py-10 space-y-7">
        {!routineData && (
          <div className="text-center max-w-xl mx-auto space-y-2.5 pt-4">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-semibold">
              Department of Computer Science &amp; Engineering
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Find Your Section Schedule in Seconds
            </h1>
            <p className="text-sm text-slate-400">
              Enter your batch and section (e.g. <span className="font-mono-code text-emerald-300">70_B</span>) to get a clean day-by-day view, weekly timetable, and downloadable PDF.
            </p>
          </div>
        )}

        <SearchSection
          query={query}
          setQuery={setQuery}
          onSearch={handleSearch}
          availableSections={availableSections}
          activeBatchSection={routineData?.batchSection}
          onClear={handleClear}
          loading={loading}
        />

        {error && (
          <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-center text-sm text-rose-300">
            {error}
          </div>
        )}

        {routineData && (
          <div className="space-y-6 animate-fadeIn">
            <OverviewCard data={routineData} onOpenCrModal={() => setCrModalOpen(true)} />

            <TeachersRow
              teachers={routineData.teachers}
              onSelectTeacher={(init) => setSelectedTeacher(init)}
            />

            {/* View Switcher */}
            <div className="w-full max-w-2xl mx-auto bg-[#0c151d] border border-slate-800 p-1.5 rounded-2xl grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('day')}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  viewMode === 'day'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                <span>Day View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('week')}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  viewMode === 'week'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Week View</span>
              </button>
            </div>

            {viewMode === 'day' ? (
              <DayView
                entries={routineData.entries}
                selectedDay={selectedDay}
                setSelectedDay={setSelectedDay}
                onSelectTeacher={(init) => setSelectedTeacher(init)}
              />
            ) : (
              <WeekView
                entries={routineData.entries}
                stats={routineData.stats}
                onSelectTeacher={(init) => setSelectedTeacher(init)}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-5 text-center text-xs text-slate-500 border-t border-slate-900">
        Powered by CSE Department • Routine HUB
      </footer>

      {/* Modals */}
      <CrModal
        isOpen={crModalOpen}
        onClose={() => setCrModalOpen(false)}
        batchSection={routineData?.batchSection || ''}
        cr={routineData?.cr}
        crHistory={routineData?.crHistory}
      />

      <TeacherModal
        initial={selectedTeacher}
        onClose={() => setSelectedTeacher(null)}
      />

      <AdminModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        onRoutineUpdated={handleRoutineUpdated}
      />
      </div>
      <SpeedInsights />
    </>
  );
}
