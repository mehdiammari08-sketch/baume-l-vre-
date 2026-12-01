import React, {useMemo, useRef, useState} from 'react';
import {Download, Upload} from 'lucide-react';
import type {CadenceBackup, FocusSession, Habit} from '../types/cadence';
import {calculateStreak, getPastDateKeys, toDateKey} from '../utils/dates';

interface InsightsViewProps {
  habits: Habit[];
  sessions: FocusSession[];
  onExportBackup: () => CadenceBackup;
  onImportBackup: (data: unknown) => boolean;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  habits,
  sessions,
  onExportBackup,
  onImportBackup,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<{dateKey: string; count: number} | null>(null);

  const todayKey = toDateKey(new Date());
  const past84Days = useMemo(() => getPastDateKeys(84), []);

  const totalCheckins = useMemo(
    () =>
      habits.reduce(
        (sum, h) => sum + Object.values(h.completions).filter(Boolean).length,
        0
      ),
    [habits]
  );

  const totalFocusMinutes = useMemo(
    () =>
      sessions
        .filter((s) => s.mode === 'focus' || s.mode === 'deep')
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [sessions]
  );

  const handleDownloadBackup = () => {
    const data = onExportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok = onImportBackup(parsed);
      setImportFeedback(ok ? 'Backup restored successfully.' : 'Invalid Cadence backup file.');
    } catch {
      setImportFeedback('Could not read backup JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 3 KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Habits</p>
          <p className="mt-1.5 text-3xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {habits.length}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Check-ins</p>
          <p className="mt-1.5 text-3xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {totalCheckins}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Logged Focus Time</p>
          <p className="mt-1.5 text-3xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {totalFocusMinutes}m
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 12-Week Heatmap */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                12-Week Consistency Grid
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {hoveredDay
                  ? `${hoveredDay.dateKey} · ${hoveredDay.count} habits completed`
                  : 'Tap or hover any square to inspect daily completion count'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1.5 sm:gap-2">
            {past84Days.map((dateKey) => {
              const count = habits.filter((h) => Boolean(h.completions[dateKey])).length;
              const ratio = habits.length > 0 ? count / habits.length : 0;

              let tone = 'bg-slate-100 dark:bg-slate-800';
              if (ratio > 0 && ratio < 0.4) tone = 'bg-teal-200 dark:bg-teal-900/70';
              else if (ratio >= 0.4 && ratio < 0.75) tone = 'bg-teal-500/75 dark:bg-teal-600/80';
              else if (ratio >= 0.75) tone = 'bg-teal-700 dark:bg-teal-400';

              return (
                <button
                  key={dateKey}
                  type="button"
                  onMouseEnter={() => setHoveredDay({dateKey, count})}
                  onClick={() => setHoveredDay({dateKey, count})}
                  aria-label={`${dateKey}: ${count} habits completed`}
                  className={`aspect-square w-full rounded-md transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-teal-600 cursor-pointer ${tone}`}
                />
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-end gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Less</span>
            <span className="w-3 h-3 rounded-xs bg-slate-100 dark:bg-slate-800" />
            <span className="w-3 h-3 rounded-xs bg-teal-200 dark:bg-teal-900/70" />
            <span className="w-3 h-3 rounded-xs bg-teal-500/75 dark:bg-teal-600/80" />
            <span className="w-3 h-3 rounded-xs bg-teal-700 dark:bg-teal-400" />
            <span>More</span>
          </div>
        </section>

        {/* Per-Habit Breakdown + Data Backup */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              30-Day Habit Rates
            </h2>
            {habits.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Create a habit to track 30-day completion consistency.
              </p>
            ) : (
              <ul className="space-y-4">
                {habits.map((habit) => {
                  const last30 = getPastDateKeys(30);
                  const doneCount = last30.filter((k) => Boolean(habit.completions[k])).length;
                  const pct = Math.round((doneCount / 30) * 100);
                  const streak = calculateStreak(habit.completions, todayKey);
                  return (
                    <li key={habit.id}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {habit.title}
                        </span>
                        <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 shrink-0">
                          {pct}% · {streak}d
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          style={{width: `${pct}%`}}
                          className="h-full rounded-full bg-teal-700 dark:bg-teal-400"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Local-First Data Backup
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Your habits, focus sessions, and daily reflections stay private on your device. Export a JSON snapshot anytime.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Restore JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            {importFeedback && (
              <p className="mt-3 text-xs font-medium text-teal-700 dark:text-teal-400">
                {importFeedback}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
