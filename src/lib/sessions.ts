export interface MarketSessionConfig {
  id: 'sydney' | 'tokyo' | 'london' | 'newyork';
  nameEn: string;
  nameAr: string;
  timeZone: string;
  openHour: number; // local hour in session's IANA zone
  closeHour: number;
}

export const MARKET_SESSIONS: MarketSessionConfig[] = [
  { id: 'sydney', nameEn: 'Sydney', nameAr: 'سيدني', timeZone: 'Australia/Sydney', openHour: 8, closeHour: 17 },
  { id: 'tokyo', nameEn: 'Tokyo', nameAr: 'طوكيو', timeZone: 'Asia/Tokyo', openHour: 9, closeHour: 18 },
  { id: 'london', nameEn: 'London', nameAr: 'لندن', timeZone: 'Europe/London', openHour: 8, closeHour: 17 },
  { id: 'newyork', nameEn: 'New York', nameAr: 'نيويورك', timeZone: 'America/New_York', openHour: 8, closeHour: 17 },
];

export interface SessionStatus {
  id: MarketSessionConfig['id'];
  nameEn: string;
  nameAr: string;
  isOpen: boolean;
  /** Bar segments in 0..100 percentages of the user's current local day */
  segments: Array<{ startPct: number; widthPct: number }>;
  nextChangeMinutes: number; // minutes until close (if open) or next open (if closed)
}

function getZoneParts(date: Date, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number; weekday: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const wkMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    weekday: wkMap[map.weekday] ?? 0,
  };
}

/**
 * Evaluates a market session at a specific instant using DST-aware IANA Intl formatting.
 */
function isSessionOpenAt(date: Date, session: MarketSessionConfig): boolean {
  const p = getZoneParts(date, session.timeZone);
  if (p.weekday === 0 || p.weekday === 6) return false;
  return p.hour >= session.openHour && p.hour < session.closeHour;
}

/**
 * Computes DST-aware market sessions timeline mapped onto the user's local 24h day.
 */
export function computeSessionsTimeline(
  now: Date,
  userTimeZone: string
): {
  sessions: SessionStatus[];
  nowPct: number;
  overlapSegments: Array<{ startPct: number; widthPct: number }>;
} {
  const userParts = getZoneParts(now, userTimeZone);
  const nowMinutes = userParts.hour * 60 + userParts.minute;
  const nowPct = (nowMinutes / 1440) * 100;

  // Approximate local midnight by subtracting elapsed local minutes from now
  const localMidnightMs = now.getTime() - (nowMinutes * 60 + now.getSeconds()) * 1000;

  // Sample in 15-minute increments across user's 24h day (96 slots)
  const STEP_MIN = 15;
  const SLOTS = 1440 / STEP_MIN;

  const openGrid: Record<string, boolean[]> = {};
  for (const s of MARKET_SESSIONS) {
    openGrid[s.id] = [];
    for (let i = 0; i < SLOTS; i++) {
      const sample = new Date(localMidnightMs + i * STEP_MIN * 60 * 1000);
      openGrid[s.id].push(isSessionOpenAt(sample, s));
    }
  }

  const compressSegments = (flags: boolean[]) => {
    const segs: Array<{ startPct: number; widthPct: number }> = [];
    let start: number | null = null;
    for (let i = 0; i < flags.length; i++) {
      if (flags[i] && start === null) start = i;
      if (!flags[i] && start !== null) {
        segs.push({
          startPct: (start / flags.length) * 100,
          widthPct: ((i - start) / flags.length) * 100,
        });
        start = null;
      }
    }
    if (start !== null) {
      segs.push({
        startPct: (start / flags.length) * 100,
        widthPct: ((flags.length - start) / flags.length) * 100,
      });
    }
    return segs;
  };

  // London & New York overlap
  const overlapFlags = openGrid.london.map((v, i) => v && openGrid.newyork[i]);
  const overlapSegments = compressSegments(overlapFlags);

  const sessions: SessionStatus[] = MARKET_SESSIONS.map((s) => {
    const isOpen = isSessionOpenAt(now, s);
    // Walk forward up to 72 hours in 5-min increments to find exact next state flip
    let nextChangeMinutes = 0;
    for (let m = 5; m <= 72 * 60; m += 5) {
      const probe = new Date(now.getTime() + m * 60 * 1000);
      if (isSessionOpenAt(probe, s) !== isOpen) {
        nextChangeMinutes = m;
        break;
      }
    }
    return {
      id: s.id,
      nameEn: s.nameEn,
      nameAr: s.nameAr,
      isOpen,
      segments: compressSegments(openGrid[s.id]),
      nextChangeMinutes,
    };
  });

  return { sessions, nowPct, overlapSegments };
}

export function formatDurationCompact(minutes: number): string {
  if (minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const rh = h % 24;
    return `${d}d ${rh}h`;
  }
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}
