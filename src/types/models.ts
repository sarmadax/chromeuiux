export type Language = 'en' | 'ar';
export type AccentPreset = 'mint' | 'sage' | 'sky' | 'sand';
export type ViewMode = 'trading' | 'calm';
export type LayoutPreset = 'scalper' | 'swing' | 'analyst';
export type WidgetSize = 'S' | 'M' | 'L';
export type SearchEngineId = 'google' | 'bing' | 'duckduckgo' | 'brave' | 'custom';
export type TemperatureUnit = 'C' | 'F';
export type WeekStart = 0 | 1 | 6; // 0=Sun, 1=Mon, 6=Sat

export type WidgetId =
  | 'sessions'
  | 'watchlist'
  | 'economicCalendar'
  | 'calculator'
  | 'journal'
  | 'riskGuard'
  | 'checklistPlan'
  | 'pomodoro'
  | 'quickLinks'
  | 'bookmarks'
  | 'weather'
  | 'calendar'
  | 'notes'
  | 'tasks';

export interface WidgetLayoutItem {
  id: WidgetId;
  enabled: boolean;
  size: WidgetSize;
  order: number;
}

export interface ApiKeys {
  twelveData: string;
  finnhub: string;
  economicCalendarUrl: string;
  economicCalendarKey: string;
}

export interface RiskDefaults {
  accountBalance: number;
  riskPercent: number;
  maxDailyLoss: number;
  maxDailyTrades: number;
  currency: string;
}

export interface FocusHours {
  enabled: boolean;
  startHour: number; // 0-23
  endHour: number; // 0-23
}

export interface Settings {
  onboardingDone: boolean;
  userName: string;
  language: Language;
  accent: AccentPreset;
  mode: ViewMode;
  activePreset: LayoutPreset | 'custom';
  timeFormat: '12h' | '24h';
  showSeconds: boolean;
  secondTimezone: string;
  searchEngine: SearchEngineId;
  customSearchUrl: string;
  backgroundId: string;
  useCustomBackground: boolean;
  backgroundBlur: number; // 0-20
  backgroundOverlay: number; // 0-0.75
  dailyAutoRotate: boolean;
  lastRotateDate: string;
  temperatureUnit: TemperatureUnit;
  weekStart: WeekStart;
  tradingTimezone: string;
  focusHours: FocusHours;
  riskDefaults: RiskDefaults;
  widgets: WidgetLayoutItem[];
  lastCelebratedDate: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  order: number;
}

export interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
  subtitle: string;
}

export interface LocalCalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  category: 'personal' | 'trading' | 'reminder';
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
  order: number;
  createdAt: number;
}

export type AssetSource = 'binance' | 'twelvedata' | 'finnhub';

export interface WatchlistSymbol {
  id: string;
  symbol: string; // e.g., BTCUSDT, EUR/USD, XAU/USD, AAPL
  label: string;
  source: AssetSource;
  decimals: number;
}

export interface QuoteSnapshot {
  symbol: string;
  price: number;
  changePercent: number;
  sparkline: number[];
  updatedAt: number;
  direction?: 'up' | 'down' | 'flat';
}

export type EconomicImpact = 'low' | 'medium' | 'high';

export interface EconomicEvent {
  id: string;
  title: string;
  currency: string;
  impact: EconomicImpact;
  datetime: string; // ISO string
  forecast?: string;
  previous?: string;
  alertMinutesBefore?: number;
  source: 'manual' | 'api';
}

export interface TradeRecord {
  id: string;
  symbol: string;
  side: 'long' | 'short';
  entry: number;
  exit: number;
  size: number;
  fees: number;
  riskAmount: number;
  date: string; // ISO string
  notes: string;
  tags: string[];
  followedPlan: boolean;
  screenshotId?: string; // IndexedDB key
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD
  goals: string;
  watchedPairs: string;
  ruleOfDay: string;
}

export interface PsychologyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood: 1 | 2 | 3 | 4 | 5;
  note: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  source: AssetSource;
  condition: 'above' | 'below';
  targetPrice: number;
  active: boolean;
  triggeredAt?: number;
  createdAt: number;
}

export interface WeatherCache {
  city: string;
  latitude: number;
  longitude: number;
  currentTempC: number;
  weatherCode: number;
  windKmh: number;
  humidity: number;
  daily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    weatherCode: number;
  }>;
  updatedAt: number;
}

export interface PomodoroState {
  mode: 'focus' | 'shortBreak' | 'longBreak';
  focusMinutes: number;
  breakMinutes: number;
  remainingSeconds: number;
  running: boolean;
  completedSessionsToday: number;
  lastDate: string;
}
