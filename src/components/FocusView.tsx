import React, {useEffect, useMemo, useRef, useState} from 'react';
import {CheckCircle2, Pause, Play, RotateCcw} from 'lucide-react';
import type {FocusMode, FocusSession, Habit} from '../types/cadence';
import {playCompletionChime, toDateKey} from '../utils/dates';

interface FocusViewProps {
  habits: Habit[];
  sessions: FocusSession[];
  initialHabitId?: string | null;
  onCompleteSession: (payload: {
    habitId: string | null;
    habitTitle: string | null;
    durationMinutes: number;
    mode: FocusMode;
  }) => void;
  onMarkHabitDone: (habitId: string, dateKey: string) => void;
}

const MODE_OPTIONS: Array<{id: FocusMode; label: string; minutes: number}> = [
  {id: 'focus', label: 'Focus 25m', minutes: 25},
  {id: 'deep', label: 'Deep 45m', minutes: 45},
  {id: 'short-break', label: 'Break 5m', minutes: 5},
  {id: 'long-break', label: 'Long 15m', minutes: 15},
];

export const FocusView: React.FC<FocusViewProps> = ({
  habits,
  sessions,
  initialHabitId = null,
  onCompleteSession,
  onMarkHabitDone,
}) => {
  const [mode, setMode] = useState<FocusMode>('focus');
  const [selectedHabitId, setSelectedHabitId] = useState<string>(initialHabitId || '');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [justFinished, setJustFinished] = useState<string | null>(null);

  const activeConfig = MODE_OPTIONS.find((m) => m.id === mode) || MODE_OPTIONS[0];
  const totalSeconds = activeConfig.minutes * 60;
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialHabitId) {
      setSelectedHabitId(initialHabitId);
    }
  }, [initialHabitId]);

  const handleModeChange = (nextMode: FocusMode) => {
    const nextCfg = MODE_OPTIONS.find((m) => m.id === nextMode) || MODE_OPTIONS[0];
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(nextCfg.minutes * 60);
    setJustFinished(null);
  };

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) window.clearInterval(intervalRef.current);
          setIsRunning(false);
          playCompletionChime();
          const linkedHabit = habits.find((h) => h.id === selectedHabitId) || null;
          onCompleteSession({
            habitId: linkedHabit ? linkedHabit.id : null,
            habitTitle: linkedHabit ? linkedHabit.title : null,
            durationMinutes: activeConfig.minutes,
            mode,
          });
          if (linkedHabit && (mode === 'focus' || mode === 'deep')) {
            onMarkHabitDone(linkedHabit.id, toDateKey(new Date()));
          }
          setJustFinished(`${activeConfig.label} session logged`);
          return activeConfig.minutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [isRunning, activeConfig, mode, selectedHabitId, habits, onCompleteSession, onMarkHabitDone]);

  const minutesStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secondsStr = String(secondsLeft % 60).padStart(2, '0');
  const progress = Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds));

  const ringRadius = 96;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);

  const todayKey = toDateKey(new Date());
  const todaySessions = useMemo(
    () => sessions.filter((s) => s.dateKey === todayKey),
    [sessions, todayKey]
  );

  const todayFocusTotal = useMemo(
    () =>
      todaySessions
        .filter((s) => s.mode === 'focus' || s.mode === 'deep')
        .reduce((acc, s) => acc + s.durationMinutes, 0),
    [todaySessions]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Timer Column */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl">
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleModeChange(opt.id)}
                className={`min-h-[40px] flex-1 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Circular Timer Display */}
        <div className="my-8 flex flex-col items-center justify-center">
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-56 h-56 -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                strokeWidth="8"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-teal-700 dark:stroke-teal-400 transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-5xl font-mono tabular-nums font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {minutesStr}:{secondsStr}
              </span>
              <span className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {isRunning ? 'Session in progress' : 'Ready to focus'}
              </span>
            </div>
          </div>

          {justFinished && (
            <div
              role="status"
              className="mt-3 flex items-center gap-2 text-xs font-medium text-teal-700 dark:text-teal-400"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{justFinished}</span>
            </div>
          )}
        </div>

        {/* Linked Habit Selector */}
        <div className="max-w-sm mx-auto mb-6">
          <label
            htmlFor="focus-habit-select"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
          >
            Link session to a habit (optional)
          </label>
          <select
            id="focus-habit-select"
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">General focus session</option>
            {habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.title}
              </option>
            ))}
          </select>
        </div>

        {/* Timer Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setJustFinished(null);
              setIsRunning((r) => !r);
            }}
            className="min-h-[48px] min-w-[148px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-6 py-3 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isRunning ? 'Pause' : 'Start Focus'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setSecondsLeft(activeConfig.minutes * 60);
              setJustFinished(null);
            }}
            aria-label="Reset timer"
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              playCompletionChime();
              const linkedHabit = habits.find((h) => h.id === selectedHabitId) || null;
              onCompleteSession({
                habitId: linkedHabit ? linkedHabit.id : null,
                habitTitle: linkedHabit ? linkedHabit.title : null,
                durationMinutes: activeConfig.minutes,
                mode,
              });
              if (linkedHabit && (mode === 'focus' || mode === 'deep')) {
                onMarkHabitDone(linkedHabit.id, toDateKey(new Date()));
              }
              setSecondsLeft(activeConfig.minutes * 60);
              setJustFinished(`${activeConfig.label} logged`);
            }}
            className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Log Complete
          </button>
        </div>
      </section>

      {/* Right Column: Today's Session Log */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Today&apos;s Focus Log
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Audio chime plays offline when a block ends
            </p>
          </div>
          <span className="text-lg font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">
            {todayFocusTotal}m
          </span>
        </div>

        {todaySessions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No focus blocks logged yet today.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {todaySessions.slice(0, 8).map((session) => (
              <li key={session.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {session.habitTitle || 'General Focus Block'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {session.mode === 'deep'
                      ? 'Deep Work'
                      : session.mode === 'focus'
                        ? 'Standard Focus'
                        : 'Recovery Break'}
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      {new Date(session.completedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                  +{session.durationMinutes}m
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
