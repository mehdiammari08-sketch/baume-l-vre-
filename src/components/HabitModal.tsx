import React, {useEffect, useState} from 'react';
import {Trash2, X} from 'lucide-react';
import type {Habit, HabitCategory, TimeOfDay} from '../types/cadence';

const CATEGORIES: HabitCategory[] = ['Mindfulness', 'Movement', 'Deep Work', 'Health', 'Learning'];
const TIMES: TimeOfDay[] = ['Morning', 'Afternoon', 'Evening', 'Anytime'];

interface HabitModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    category: HabitCategory;
    timeOfDay: TimeOfDay;
    targetMinutes: number;
  }) => void;
  onDelete?: (habitId: string) => void;
}

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  editingHabit,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('Morning');
  const [targetMinutes, setTargetMinutes] = useState(15);

  useEffect(() => {
    if (editingHabit) {
      setTitle(editingHabit.title);
      setCategory(editingHabit.category);
      setTimeOfDay(editingHabit.timeOfDay);
      setTargetMinutes(editingHabit.targetMinutes);
    } else {
      setTitle('');
      setCategory('Health');
      setTimeOfDay('Morning');
      setTargetMinutes(15);
    }
  }, [editingHabit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      category,
      timeOfDay,
      targetMinutes: Math.max(1, Math.min(240, Number(targetMinutes) || 15)),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="p-6">
          <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

          <div className="flex items-center justify-between gap-4">
            <h2
              id="habit-modal-title"
              className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {editingHabit ? 'Edit Habit' : 'New Daily Habit'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="habit-title-input"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Habit Title
              </label>
              <input
                id="habit-title-input"
                type="text"
                required
                maxLength={64}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Morning walk without phone"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Category
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORIES.map((item) => {
                  const active = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap truncate cursor-pointer ${
                        active
                          ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-600 dark:border-teal-600'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Routine Window
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {TIMES.map((slot) => {
                    const active = timeOfDay === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeOfDay(slot)}
                        className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="habit-minutes-input"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
                >
                  Daily Target (minutes)
                </label>
                <input
                  id="habit-minutes-input"
                  type="number"
                  min={1}
                  max={240}
                  value={targetMinutes}
                  onChange={(e) => setTargetMinutes(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              {editingHabit && onDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingHabit.id);
                    onClose();
                  }}
                  className="min-h-[44px] flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-4 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {editingHabit ? 'Save Changes' : 'Create Habit'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
