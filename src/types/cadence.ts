export type TabId = 'today' | 'focus' | 'insights' | 'publish';

export type HabitCategory =
  | 'Mindfulness'
  | 'Movement'
  | 'Deep Work'
  | 'Health'
  | 'Learning';

export type TimeOfDay = 'Morning' | 'Afternoon' | 'Evening' | 'Anytime';

export interface Habit {
  id: string;
  title: string;
  category: HabitCategory;
  timeOfDay: TimeOfDay;
  targetMinutes: number;
  createdAt: string;
  completions: Record<string, boolean>;
}

export type FocusMode = 'focus' | 'deep' | 'short-break' | 'long-break';

export interface FocusSession {
  id: string;
  habitId: string | null;
  habitTitle: string | null;
  durationMinutes: number;
  completedAt: string;
  dateKey: string;
  mode: FocusMode;
}

export interface CadenceBackup {
  version: 1;
  exportedAt: string;
  habits: Habit[];
  sessions: FocusSession[];
  notes: Record<string, string>;
}

export interface TWAConfig {
  packageId: string;
  appName: string;
  shortName: string;
  hostDomain: string;
  sha256Fingerprint: string;
}
