import type {
  BookmarkItem,
  ChecklistItem,
  DailyPlan,
  EconomicEvent,
  LayoutPreset,
  NoteItem,
  QuickLinkItem,
  Settings,
  TaskItem,
  WatchlistSymbol,
  WidgetId,
  WidgetLayoutItem,
} from '../types/models';

export const WIDGET_CATALOG: Array<{ id: WidgetId; labelKey: string }> = [
  { id: 'sessions', labelKey: 'widgetSessions' },
  { id: 'watchlist', labelKey: 'widgetWatchlist' },
  { id: 'economicCalendar', labelKey: 'widgetEconomicCalendar' },
  { id: 'calculator', labelKey: 'widgetCalculator' },
  { id: 'journal', labelKey: 'widgetJournal' },
  { id: 'riskGuard', labelKey: 'widgetRiskGuard' },
  { id: 'checklistPlan', labelKey: 'widgetChecklistPlan' },
  { id: 'pomodoro', labelKey: 'widgetPomodoro' },
  { id: 'quickLinks', labelKey: 'widgetQuickLinks' },
  { id: 'bookmarks', labelKey: 'widgetBookmarks' },
  { id: 'weather', labelKey: 'widgetWeather' },
  { id: 'calendar', labelKey: 'widgetCalendar' },
  { id: 'notes', labelKey: 'widgetNotes' },
  { id: 'tasks', labelKey: 'widgetTasks' },
];

export const LAYOUT_PRESETS: Record<LayoutPreset, WidgetLayoutItem[]> = {
  scalper: [
    { id: 'sessions', enabled: true, size: 'M', order: 0 },
    { id: 'riskGuard', enabled: true, size: 'M', order: 1 },
    { id: 'watchlist', enabled: true, size: 'M', order: 2 },
    { id: 'economicCalendar', enabled: true, size: 'M', order: 3 },
    { id: 'calculator', enabled: true, size: 'M', order: 4 },
    { id: 'checklistPlan', enabled: true, size: 'M', order: 5 },
    { id: 'quickLinks', enabled: true, size: 'S', order: 6 },
    { id: 'pomodoro', enabled: true, size: 'S', order: 7 },
    { id: 'weather', enabled: true, size: 'S', order: 8 },
    { id: 'journal', enabled: true, size: 'L', order: 9 },
    { id: 'bookmarks', enabled: true, size: 'M', order: 10 },
    { id: 'notes', enabled: true, size: 'M', order: 11 },
    { id: 'calendar', enabled: false, size: 'S', order: 12 },
    { id: 'tasks', enabled: false, size: 'S', order: 13 },
  ],
  swing: [
    { id: 'journal', enabled: true, size: 'L', order: 0 },
    { id: 'watchlist', enabled: true, size: 'M', order: 1 },
    { id: 'economicCalendar', enabled: true, size: 'M', order: 2 },
    { id: 'calculator', enabled: true, size: 'M', order: 3 },
    { id: 'checklistPlan', enabled: true, size: 'M', order: 4 },
    { id: 'sessions', enabled: true, size: 'M', order: 5 },
    { id: 'riskGuard', enabled: true, size: 'M', order: 6 },
    { id: 'calendar', enabled: true, size: 'S', order: 7 },
    { id: 'notes', enabled: true, size: 'S', order: 8 },
    { id: 'weather', enabled: true, size: 'S', order: 9 },
    { id: 'bookmarks', enabled: true, size: 'M', order: 10 },
    { id: 'quickLinks', enabled: true, size: 'M', order: 11 },
    { id: 'pomodoro', enabled: false, size: 'S', order: 12 },
    { id: 'tasks', enabled: true, size: 'S', order: 13 },
  ],
  analyst: [
    { id: 'economicCalendar', enabled: true, size: 'M', order: 0 },
    { id: 'sessions', enabled: true, size: 'M', order: 1 },
    { id: 'notes', enabled: true, size: 'M', order: 2 },
    { id: 'checklistPlan', enabled: true, size: 'M', order: 3 },
    { id: 'watchlist', enabled: true, size: 'M', order: 4 },
    { id: 'calendar', enabled: true, size: 'M', order: 5 },
    { id: 'tasks', enabled: true, size: 'S', order: 6 },
    { id: 'pomodoro', enabled: true, size: 'S', order: 7 },
    { id: 'weather', enabled: true, size: 'S', order: 8 },
    { id: 'bookmarks', enabled: true, size: 'M', order: 9 },
    { id: 'quickLinks', enabled: true, size: 'M', order: 10 },
    { id: 'calculator', enabled: false, size: 'M', order: 11 },
    { id: 'riskGuard', enabled: false, size: 'M', order: 12 },
    { id: 'journal', enabled: false, size: 'L', order: 13 },
  ],
};

export function getLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultSettings(): Settings {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  return {
    onboardingDone: false,
    userName: '',
    language: 'en',
    accent: 'mint',
    mode: 'trading',
    activePreset: 'scalper',
    timeFormat: '24h',
    showSeconds: false,
    secondTimezone: 'UTC',
    searchEngine: 'google',
    customSearchUrl: 'https://www.google.com/search?q=%s',
    backgroundId: 'morning-mist',
    useCustomBackground: false,
    backgroundBlur: 0,
    backgroundOverlay: 0.22,
    dailyAutoRotate: false,
    lastRotateDate: getLocalIsoDate(),
    temperatureUnit: 'C',
    weekStart: 1,
    tradingTimezone: tz,
    focusHours: {
      enabled: false,
      startHour: 8,
      endHour: 17,
    },
    riskDefaults: {
      accountBalance: 25000,
      riskPercent: 1,
      maxDailyLoss: 500,
      maxDailyTrades: 4,
      currency: 'USD',
    },
    widgets: LAYOUT_PRESETS.scalper.map((w) => ({ ...w })),
    lastCelebratedDate: '',
  };
}

export const DEFAULT_WATCHLIST: WatchlistSymbol[] = [
  { id: 'w-btc', symbol: 'BTCUSDT', label: 'BTC / USDT', source: 'binance', decimals: 2 },
  { id: 'w-eth', symbol: 'ETHUSDT', label: 'ETH / USDT', source: 'binance', decimals: 2 },
  { id: 'w-sol', symbol: 'SOLUSDT', label: 'SOL / USDT', source: 'binance', decimals: 2 },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { id: 'b-1', title: 'TradingView', url: 'https://www.tradingview.com', order: 0 },
  { id: 'b-2', title: 'Forex Factory', url: 'https://www.forexfactory.com', order: 1 },
  { id: 'b-3', title: 'Binance', url: 'https://www.binance.com', order: 2 },
  { id: 'b-4', title: 'Investing', url: 'https://www.investing.com', order: 3 },
  { id: 'b-5', title: 'Fred Data', url: 'https://fred.stlouisfed.org', order: 4 },
  { id: 'b-6', title: 'CME Group', url: 'https://www.cmegroup.com', order: 5 },
];

export const DEFAULT_QUICK_LINKS: QuickLinkItem[] = [
  { id: 'ql-1', title: 'TradingView', url: 'https://www.tradingview.com', subtitle: 'Charts' },
  { id: 'ql-2', title: 'Forex Factory', url: 'https://www.forexfactory.com', subtitle: 'News' },
  { id: 'ql-3', title: 'Interactive Brokers', url: 'https://www.interactivebrokers.com', subtitle: 'Broker' },
  { id: 'ql-4', title: 'Myfxbook', url: 'https://www.myfxbook.com', subtitle: 'Analytics' },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'cl-1', text: 'Higher-timeframe bias confirmed', checked: false },
  { id: 'cl-2', text: 'Checked high-impact news calendar', checked: false },
  { id: 'cl-3', text: 'Position size respects daily risk limit', checked: false },
  { id: 'cl-4', text: 'Invalidation stop & target clearly placed', checked: false },
];

export const DEFAULT_PLAN: DailyPlan = {
  date: getLocalIsoDate(),
  goals: '',
  watchedPairs: 'EUR/USD, XAU/USD, BTC/USDT',
  ruleOfDay: 'Wait for clean confirmation before committing risk.',
};

export const DEFAULT_NOTES: NoteItem[] = [
  {
    id: 'n-welcome',
    title: 'Weekly Market Notes',
    content: '• Track liquidity sweeps around London open.\n• Keep risk flat ahead of major central bank releases.',
    updatedAt: Date.now(),
  },
];

export const DEFAULT_TASKS: TaskItem[] = [
  { id: 't-1', title: 'Review yesterday’s trade journal', completed: false, priority: 'high', order: 0, createdAt: Date.now() },
  { id: 't-2', title: 'Mark key daily support & resistance', completed: false, priority: 'medium', order: 1, createdAt: Date.now() },
];

export const DEFAULT_ECONOMIC_EVENTS: EconomicEvent[] = [];

export const SEARCH_ENGINES = [
  { id: 'google', name: 'Google', template: 'https://www.google.com/search?q=%s' },
  { id: 'bing', name: 'Bing', template: 'https://www.bing.com/search?q=%s' },
  { id: 'duckduckgo', name: 'DuckDuckGo', template: 'https://duckduckgo.com/?q=%s' },
  { id: 'brave', name: 'Brave', template: 'https://search.brave.com/search?q=%s' },
] as const;

export const POPULAR_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Frankfurt',
  'Asia/Dubai',
  'Asia/Riyadh',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
];
