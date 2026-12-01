import React, {useMemo, useState} from 'react';
import {
  Activity,
  BookOpen,
  Check,
  Clock,
  Flame,
  Heart,
  Pencil,
  Plus,
  Sparkles,
  Target,
} from 'lucide-react';
import type {FocusSession, Habit, HabitCategory, TimeOfDay} from '../types/cadence';
import {calculateStreak, getCurrentWeekDays, toDateKey} from '../utils/dates';

interface TodayViewProps {
  habits: Habit[];
  sessions: FocusSession[];
  notes: Record<string, string>;
  selectedDateKey: string;
  onSelectDate: (dateKey: string) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onEditHabit: (habit: Habit) => void;
  onAddHabit: () => void;
  onUpdateNote: (dateKey: string, text: string) => void;
  onNavigateFocus: (habitId?: string) => void;
}

const CATEGORY_ICONS: Record<HabitCategory, React.FC<{className?: string}>> = {
  Mindfulness: Sparkles,
  Movement: Activity,
  'Deep Work': Target,
  Health: Heart,
  Learning: BookOpen,
};

const TIME_FILTERS: Array<'All' | TimeOfDay> = ['All', 'Morning', 'Afternoon', 'Evening', 'Anytime'];

export const TodayView: React.FC<TodayViewProps> = ({
  habits,
  sessions,
  notes,
  selectedDateKey,
  onSelectDate,
  onToggleHabit,
  onEditHabit,
  onAddHabit,
  onUpdateNote,
  onNavigateFocus,
}) => {
  const [timeFilter, setTimeFilter] = useState<'All' | TimeOfDay>('All');
  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const todayKey = toDateKey(new Date());

  const completedCount = useMemo(
    () => habits.filter((h) => Boolean(h.completions[selectedDateKey])).length,
    [habits, selectedDateKey]
  );

  const completionPct = habits.length > 0 ? Math.round((completedCount / habits.length) * 100) : 0;

  const focusMinutesForDay = useMemo(
    () =>
      sessions
        .filter((s) => s.dateKey === selectedDateKey && (s.mode === 'focus' || s.mode === 'deep'))
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [sessions, selectedDateKey]
  );

  const bestStreak = useMemo(() => {
    if (habits.length === 0) return 0;
    return Math.max(...habits.map((h) => calculateStreak(h.completions, todayKey)));
  }, [habits, todayKey]);

  const filteredHabits = useMemo(() => {
    if (timeFilter === 'All') return habits;
    return habits.filter((h) => h.timeOfDay === timeFilter);
  }, [habits, timeFilter]);

  const selectedDayMeta = weekDays.find((d) => d.dateKey === selectedDateKey);

  // Progress ring math
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completionPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Horizontal Date Scroller */}
      <section aria-label="Week calendar" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4">
        <div className="flex items-center justify-between gap-4 mb-3 px-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {selectedDayMeta ? selectedDayMeta.fullLabel : selectedDateKey}
          </h2>
          {selectedDateKey !== todayKey && (
            <button
              type="button"
              onClick={() => onSelectDate(todayKey)}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Jump to Today
            </button>
          )}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {weekDays.map((day) => {
            const isSelected = day.dateKey === selectedDateKey;
            const dayDone = habits.filter((h) => Boolean(h.completions[day.dateKey])).length;
            const allDone = habits.length > 0 && dayDone === habits.length;

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDate(day.dateKey)}
                aria-pressed={isSelected}
                aria-label={day.fullLabel}
                className={`min-h-[56px] flex flex-col items-center justify-center rounded-xl py-2 px-1 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-teal-600 dark:text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    isSelected ? 'text-slate-300 dark:text-teal-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {day.dayShort}
                </span>
                <span className="mt-0.5 text-sm font-mono tabular-nums font-semibold">
                  {day.dayNum}
                </span>
                <span
                  className={`mt-1 h-1 w-4 rounded-full ${
                    allDone
                      ? isSelected
                        ? 'bg-teal-300'
                        : 'bg-teal-600 dark:bg-teal-400'
                      : dayDone > 0
                        ? isSelected
                          ? 'bg-white/50'
                          : 'bg-slate-300 dark:bg-slate-600'
                        : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Summary Cards + Habit Tap List */}
        <div className="lg:col-span-7 space-y-6">
          {/* 2-Column Metric Summary Row */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Daily Completion
                </p>
                <p className="mt-1 text-2xl sm:text-3xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {completionPct}%
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {completedCount} of {habits.length} done
                </p>
              </div>
              <svg className="w-14 h-14 shrink-0 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  strokeWidth="5"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="stroke-teal-700 dark:stroke-teal-400 transition-[stroke-dashoffset] duration-300"
                />
              </svg>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Focus &amp; Streak
                </p>
                <p className="mt-1 text-2xl sm:text-3xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {focusMinutesForDay}m
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {bestStreak}-day top streak
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-teal-700 dark:text-teal-400">
                <Flame className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Habits Checklist Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Habits
              </h2>

              {/* Segmented Filter Control */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl overflow-x-auto">
                {TIME_FILTERS.map((slot) => {
                  const active = timeFilter === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeFilter(slot)}
                      className={`min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredHabits.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No habits scheduled for {timeFilter === 'All' ? 'today' : timeFilter.toLowerCase()}.
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Add a daily routine to start building consistency offline.
                </p>
                <button
                  type="button"
                  onClick={onAddHabit}
                  className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Habit</span>
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHabits.map((habit) => {
                  const isDone = Boolean(habit.completions[selectedDateKey]);
                  const streak = calculateStreak(habit.completions, todayKey);
                  const Icon = CATEGORY_ICONS[habit.category] || Target;

                  return (
                    <li
                      key={habit.id}
                      className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 min-h-[68px] hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleHabit(habit.id, selectedDateKey)}
                        aria-pressed={isDone}
                        className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            isDone
                              ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Icon className="w-4 h-4" />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-medium truncate transition-colors ${
                              isDone
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {habit.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                            <span>{habit.timeOfDay}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{habit.targetMinutes} min</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{streak}d streak</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigateFocus(habit.id)}
                          aria-label={`Start focus timer for ${habit.title}`}
                          title="Start Focus Session"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-teal-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-teal-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditHabit(habit)}
                          aria-label={`Edit ${habit.title}`}
                          title="Edit Habit"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Reflection & Quick Focus Card */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Reflection
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {selectedDateKey}
              </span>
            </div>
            <label htmlFor="daily-reflection-note" className="sr-only">
              Daily reflection note
            </label>
            <textarea
              id="daily-reflection-note"
              rows={4}
              value={notes[selectedDateKey] || ''}
              onChange={(e) => onUpdateNote(selectedDateKey, e.target.value)}
              placeholder="Write a quick intention, win, or blocker for this day. Saved automatically offline on this device."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y leading-relaxed"
            />
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Weekly Momentum
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Completed habits across each day of this week
            </p>
            <div className="mt-4 grid grid-cols-7 gap-2 items-end h-28">
              {weekDays.map((day) => {
                const count = habits.filter((h) => Boolean(h.completions[day.dateKey])).length;
                const heightPct = habits.length > 0 ? Math.max(12, Math.round((count / habits.length) * 100)) : 12;
                const isSelected = day.dateKey === selectedDateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => onSelectDate(day.dateKey)}
                    className="flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
                  >
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {count}
                    </span>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-lg h-16 flex items-end overflow-hidden">
                      <div
                        style={{height: `${count === 0 ? 6 : heightPct}%`}}
                        className={`w-full rounded-lg transition-all duration-300 ${
                          count === 0
                            ? 'bg-slate-200 dark:bg-slate-700'
                            : isSelected
                              ? 'bg-teal-700 dark:bg-teal-400'
                              : 'bg-teal-600/65 dark:bg-teal-500/60 group-hover:bg-teal-700'
                        }`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {day.dayShort}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
