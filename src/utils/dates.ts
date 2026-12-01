export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export interface WeekDayItem {
  dateKey: string;
  dayShort: string;
  dayNum: number;
  isToday: boolean;
  fullLabel: string;
}

export function getCurrentWeekDays(referenceDate: Date = new Date()): WeekDayItem[] {
  const todayKey = toDateKey(new Date());
  const start = new Date(referenceDate);
  const dayOfWeek = start.getDay(); // 0 Sun .. 6 Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + diffToMonday);

  const dayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const fullFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const days: WeekDayItem[] = [];
  for (let i = 0; i < 7; i++) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);
    const key = toDateKey(current);
    days.push({
      dateKey: key,
      dayShort: dayNames[i],
      dayNum: current.getDate(),
      isToday: key === todayKey,
      fullLabel: fullFormatter.format(current),
    });
  }
  return days;
}

export function getPastDateKeys(count: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}

export function calculateStreak(
  completions: Record<string, boolean>,
  referenceKey: string = toDateKey(new Date())
): number {
  let streak = 0;
  const cursor = parseDateKey(referenceKey);

  // If today is not yet checked off, check starting from yesterday
  if (!completions[toDateKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (completions[toDateKey(cursor)]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function playCompletionChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 gentle triad

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + index * 0.09);

      gain.gain.setValueAtTime(0.0001, now + index * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.09 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + index * 0.09);
      osc.stop(now + index * 0.09 + 0.5);
    });
  } catch {
    // Audio playback blocked or unavailable; silently ignore
  }
}
