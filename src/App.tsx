import React, {useEffect, useState} from 'react';
import {BarChart3, CalendarCheck, Clock, Moon, Plus, Smartphone, Sun} from 'lucide-react';
import {FocusView} from './components/FocusView';
import {HabitModal} from './components/HabitModal';
import {InsightsView} from './components/InsightsView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {PublishView} from './components/PublishView';
import {TodayView} from './components/TodayView';
import {useCadenceStore} from './hooks/useCadenceStore';
import type {Habit, TabId} from './types/cadence';
import {toDateKey} from './utils/dates';

const NAV_ITEMS: Array<{id: TabId; label: string; icon: React.FC<{className?: string}>}> = [
  {id: 'today', label: 'Today', icon: CalendarCheck},
  {id: 'focus', label: 'Focus', icon: Clock},
  {id: 'insights', label: 'Insights', icon: BarChart3},
  {id: 'publish', label: 'Play Store', icon: Smartphone},
];

const VIEW_HEADINGS: Record<TabId, {title: string; subtitle: string}> = {
  today: {
    title: 'Daily Rhythm',
    subtitle: 'Tap a habit to check off today or jump into a timed focus block.',
  },
  focus: {
    title: 'Deep Focus Timer',
    subtitle: 'Run distraction-free intervals with offline audio completion chimes.',
  },
  insights: {
    title: 'Consistency Insights',
    subtitle: 'Track multi-week adherence and back up your local device archive.',
  },
  publish: {
    title: 'Play Store Package',
    subtitle: 'Install Cadence as a native-feel app or package it for Google Play Console.',
  },
};

export default function App() {
  const {
    habits,
    sessions,
    notes,
    theme,
    toggleTheme,
    toggleHabitCompletion,
    markHabitDone,
    addHabit,
    updateHabit,
    deleteHabit,
    addFocusSession,
    updateDailyNote,
    exportBackup,
    importBackup,
  } = useCadenceStore();

  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));
  const [focusHabitId, setFocusHabitId] = useState<string | null>(null);
  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as TabId | null;
    if (tabParam && ['today', 'focus', 'insights', 'publish'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  const openNewHabitModal = () => {
    setEditingHabit(null);
    setIsHabitModalOpen(true);
  };

  const openEditHabitModal = (habit: Habit) => {
    setEditingHabit(habit);
    setIsHabitModalOpen(true);
  };

  const handleNavigateFocus = (habitId?: string) => {
    setFocusHabitId(habitId || null);
    setActiveTab('focus');
  };

  const currentHeading = VIEW_HEADINGS[activeTab];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      {/* Desktop 3-Zone Top Bar */}
      <header className="hidden md:block border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#today"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('today');
            }}
            className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Cadence
          </a>

          <nav aria-label="Primary navigation" className="flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] px-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-teal-700 text-slate-900 dark:border-teal-400 dark:text-slate-100'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={openNewHabitModal}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Habit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top Bar (non-sticky so sticky cap stays strictly under 15%) */}
      <header className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 h-14 flex items-center justify-between gap-4">
        <span className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          Cadence
        </span>

        <button
          type="button"
          onClick={openNewHabitModal}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8">
        {/* Workspace Toolbar */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              {currentHeading.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {currentHeading.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="toolbar" />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        {/* Active View */}
        {activeTab === 'today' && (
          <TodayView
            habits={habits}
            sessions={sessions}
            notes={notes}
            selectedDateKey={selectedDateKey}
            onSelectDate={setSelectedDateKey}
            onToggleHabit={toggleHabitCompletion}
            onEditHabit={openEditHabitModal}
            onAddHabit={openNewHabitModal}
            onUpdateNote={updateDailyNote}
            onNavigateFocus={handleNavigateFocus}
          />
        )}

        {activeTab === 'focus' && (
          <FocusView
            habits={habits}
            sessions={sessions}
            initialHabitId={focusHabitId}
            onCompleteSession={addFocusSession}
            onMarkHabitDone={markHabitDone}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsView
            habits={habits}
            sessions={sessions}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
          />
        )}

        {activeTab === 'publish' && <PublishView />}
      </main>

      {/* Mobile Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <HabitModal
        isOpen={isHabitModalOpen}
        editingHabit={editingHabit}
        onClose={() => setIsHabitModalOpen(false)}
        onSave={(payload) => {
          if (editingHabit) {
            updateHabit(editingHabit.id, payload);
          } else {
            addHabit(payload);
          }
        }}
        onDelete={deleteHabit}
      />

      <OfflineIndicator />
    </div>
  );
}
