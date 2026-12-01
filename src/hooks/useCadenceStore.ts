import {useCallback, useEffect, useState} from 'react';
import type {CadenceBackup, FocusMode, FocusSession, Habit, HabitCategory, TimeOfDay} from '../types/cadence';
import {getPastDateKeys, toDateKey} from '../utils/dates';

const HABITS_KEY = 'cadence_habits_v1';
const SESSIONS_KEY = 'cadence_sessions_v1';
const NOTES_KEY = 'cadence_notes_v1';
const THEME_KEY = 'cadence_theme_v1';

function createInitialHabits(): Habit[] {
  const pastKeys = getPastDateKeys(14);
  const markDays = (indices: number[]) => {
    const map: Record<string, boolean> = {};
    indices.forEach((idx) => {
      if (pastKeys[idx]) {
        map[pastKeys[idx]] = true;
      }
    });
    return map;
  };

  return [
    {
      id: 'habit-morning-hydration',
      title: 'Hydrate & morning sunlight',
      category: 'Health',
      timeOfDay: 'Morning',
      targetMinutes: 10,
      createdAt: new Date().toISOString(),
      completions: markDays([4, 5, 6, 8, 9, 10, 11, 12, 13]),
    },
    {
      id: 'habit-deep-work',
      title: '90-minute distraction-free block',
      category: 'Deep Work',
      timeOfDay: 'Morning',
      targetMinutes: 90,
      createdAt: new Date().toISOString(),
      completions: markDays([3, 4, 6, 7, 9, 10, 11, 12]),
    },
    {
      id: 'habit-movement',
      title: 'Walk or mobility session',
      category: 'Movement',
      timeOfDay: 'Afternoon',
      targetMinutes: 30,
      createdAt: new Date().toISOString(),
      completions: markDays([2, 5, 6, 8, 10, 11, 12]),
    },
    {
      id: 'habit-reading',
      title: 'Read 20 pages offline',
      category: 'Learning',
      timeOfDay: 'Evening',
      targetMinutes: 25,
      createdAt: new Date().toISOString(),
      completions: markDays([1, 4, 5, 7, 9, 11, 12]),
    },
  ];
}

function createInitialSessions(): FocusSession[] {
  const todayKey = toDateKey(new Date());
  return [
    {
      id: 'session-starter-1',
      habitId: 'habit-deep-work',
      habitTitle: '90-minute distraction-free block',
      durationMinutes: 25,
      completedAt: new Date().toISOString(),
      dateKey: todayKey,
      mode: 'focus',
    },
  ];
}

export function useCadenceStore() {
  const [habits, setHabits] = useState<Habit[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(HABITS_KEY);
      if (raw) return JSON.parse(raw) as Habit[];
      const seeded = createInitialHabits();
      localStorage.setItem(HABITS_KEY, JSON.stringify(seeded));
      return seeded;
    } catch {
      return createInitialHabits();
    }
  });

  const [sessions, setSessions] = useState<FocusSession[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (raw) return JSON.parse(raw) as FocusSession[];
      const seeded = createInitialSessions();
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(seeded));
      return seeded;
    } catch {
      return [];
    }
  });

  const [notes, setNotes] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem(HABITS_KEY, JSON.stringify(habits));
    } catch {
      // ignore storage quota errors
    }
  }, [habits]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    } catch {
      // ignore storage quota errors
    }
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    } catch {
      // ignore storage quota errors
    }
  }, [notes]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#090D16' : '#0F766E');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleHabitCompletion = useCallback((habitId: string, dateKey: string) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextCompletions = {...h.completions};
        if (nextCompletions[dateKey]) {
          delete nextCompletions[dateKey];
        } else {
          nextCompletions[dateKey] = true;
        }
        return {...h, completions: nextCompletions};
      })
    );
  }, []);

  const markHabitDone = useCallback((habitId: string, dateKey: string) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        return {
          ...h,
          completions: {...h.completions, [dateKey]: true},
        };
      })
    );
  }, []);

  const addHabit = useCallback(
    (payload: {
      title: string;
      category: HabitCategory;
      timeOfDay: TimeOfDay;
      targetMinutes: number;
    }) => {
      const newHabit: Habit = {
        id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: payload.title.trim(),
        category: payload.category,
        timeOfDay: payload.timeOfDay,
        targetMinutes: payload.targetMinutes,
        createdAt: new Date().toISOString(),
        completions: {},
      };
      setHabits((prev) => [newHabit, ...prev]);
      return newHabit;
    },
    []
  );

  const updateHabit = useCallback(
    (
      habitId: string,
      payload: {
        title: string;
        category: HabitCategory;
        timeOfDay: TimeOfDay;
        targetMinutes: number;
      }
    ) => {
      setHabits((prev) =>
        prev.map((h) =>
          h.id === habitId
            ? {
                ...h,
                title: payload.title.trim(),
                category: payload.category,
                timeOfDay: payload.timeOfDay,
                targetMinutes: payload.targetMinutes,
              }
            : h
        )
      );
    },
    []
  );

  const deleteHabit = useCallback((habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
  }, []);

  const addFocusSession = useCallback(
    (payload: {
      habitId: string | null;
      habitTitle: string | null;
      durationMinutes: number;
      mode: FocusMode;
    }) => {
      const now = new Date();
      const session: FocusSession = {
        id: `session-${Date.now()}`,
        habitId: payload.habitId,
        habitTitle: payload.habitTitle,
        durationMinutes: payload.durationMinutes,
        completedAt: now.toISOString(),
        dateKey: toDateKey(now),
        mode: payload.mode,
      };
      setSessions((prev) => [session, ...prev]);
      return session;
    },
    []
  );

  const updateDailyNote = useCallback((dateKey: string, text: string) => {
    setNotes((prev) => ({
      ...prev,
      [dateKey]: text,
    }));
  }, []);

  const exportBackup = useCallback((): CadenceBackup => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      habits,
      sessions,
      notes,
    };
  }, [habits, sessions, notes]);

  const importBackup = useCallback((data: unknown): boolean => {
    if (!data || typeof data !== 'object') return false;
    const candidate = data as Partial<CadenceBackup>;
    if (!Array.isArray(candidate.habits)) return false;
    setHabits(candidate.habits);
    if (Array.isArray(candidate.sessions)) {
      setSessions(candidate.sessions);
    }
    if (candidate.notes && typeof candidate.notes === 'object') {
      setNotes(candidate.notes);
    }
    return true;
  }, []);

  return {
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
  };
}
