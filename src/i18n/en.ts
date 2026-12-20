export const en = {
  appName: 'Mint Breeze',
  edition: 'Trader Edition',
  disclaimer: 'Not financial advice. Market data may be delayed or inaccurate.',

  // Greetings
  goodMorning: 'Good morning',
  goodAfternoon: 'Good afternoon',
  goodEvening: 'Good evening',
  goodNight: 'Quiet evening',

  // Header & Modes
  modeTrading: 'Trading',
  modeCalm: 'Calm',
  editWidgets: 'Edit widgets',
  doneEditing: 'Done',
  settings: 'Settings',
  commandPalette: 'Commands',
  presetScalper: 'Scalper',
  presetSwing: 'Swing',
  presetAnalyst: 'Analyst',
  focusHiddenNote: 'Numbers softly hidden outside trading hours.',

  // Search
  searchPlaceholder: 'Search the web or type a URL...',
  searchCustomLabel: 'Custom',

  // Widgets
  widgetSessions: 'Market Sessions',
  widgetWatchlist: 'Watchlist',
  widgetEconomicCalendar: 'Economic Calendar',
  widgetCalculator: 'Risk & R:R Calculator',
  widgetJournal: 'Trade Journal',
  widgetRiskGuard: 'Daily Risk Guard',
  widgetChecklistPlan: 'Checklist & Daily Plan',
  widgetPomodoro: 'Focus Timer',
  widgetQuickLinks: 'Quick Links',
  widgetBookmarks: 'Bookmarks',
  widgetWeather: 'Weather',
  widgetCalendar: 'Calendar',
  widgetNotes: 'Notes',
  widgetTasks: 'Tasks',

  // Sessions
  open: 'Open',
  closed: 'Closed',
  overlapLabel: 'London / NY Overlap',
  closesIn: 'Closes in',
  opensIn: 'Opens in',

  // Watchlist
  addSymbol: 'Add symbol',
  symbolPlaceholder: 'BTCUSDT, EUR/USD, AAPL',
  noKeyHint: 'Add a Twelve Data or Finnhub key in Settings for forex, gold, and stocks. Crypto streams live without a key.',
  priceAlerts: 'Price Alerts',
  addAlert: 'Set Alert',

  // Economic Calendar
  addEvent: 'Add event',
  impactLow: 'Low',
  impactMedium: 'Medium',
  impactHigh: 'High',
  nextHighImpact: 'Next high-impact event',
  noEvents: 'No upcoming economic events logged yet.',
  configureCalendarApi: 'Add an optional calendar JSON endpoint in Settings, or enter events manually.',

  // Calculator
  tabPosition: 'Position Size',
  tabPip: 'Pip Value',
  tabConvert: 'Converter',
  balance: 'Balance',
  riskPct: 'Risk %',
  entry: 'Entry',
  stopLoss: 'Stop loss',
  takeProfit: 'Take profit',
  instrument: 'Instrument',
  units: 'Units',
  lots: 'Lots',
  riskAmt: 'Risk amount',
  rewardAmt: 'Reward',
  rrRatio: 'R:R ratio',

  // Journal
  addTrade: 'Add trade',
  exportCsv: 'CSV',
  exportJson: 'JSON',
  importData: 'Import',
  winRate: 'Win rate',
  expectancyR: 'Expectancy',
  profitFactor: 'Profit factor',
  avgWin: 'Avg win',
  avgLoss: 'Avg loss',
  maxDrawdown: 'Max drawdown',
  bestDay: 'Best day',
  worstDay: 'Worst day',
  discipline: 'Discipline',
  rangeDays: 'Days',
  rangeWeeks: 'Weeks',
  rangeMonths: 'Months',
  rangeAll: 'All',
  noTrades: 'Your journal is calm and clear. Log your first trade to unlock equity curve and statistics.',
  profitableDayTitle: 'Profitable day closed',
  profitableDayMsg: 'Well executed. Stay grounded and protect your focus.',

  // Risk Guard
  dailyLossLabel: 'Daily loss used',
  dailyTradesLabel: 'Trades taken today',
  riskGuardOk: 'Risk posture is calm and well within limits.',
  riskGuardWarn: 'Daily limit reached. Consider stepping back to preserve clarity and capital.',

  // Checklist & Plan
  tabChecklist: 'Checklist',
  tabPlan: 'Daily Plan',
  tabPsych: 'Psychology',
  allChecked: 'Ready — all pre-trade checks complete.',
  remainingChecks: 'checks remaining before execution',
  goalsLabel: 'Session goals',
  watchedPairsLabel: 'Watched pairs',
  ruleOfDayLabel: 'Rule of the day',
  moodPrompt: 'How centered do you feel before trading?',

  // Pomodoro
  start: 'Start',
  pause: 'Pause',
  reset: 'Reset',
  focusLabel: 'Focus',
  breakLabel: 'Break',

  // Bookmarks / Quick Links
  addBookmark: 'Add',
  importChromeBookmarks: 'Import browser bookmarks',
  noBookmarks: 'Add your favorite sites for quick access.',

  // Weather
  offlineWeather: 'Offline — showing last cached weather or search for a city.',
  searchCity: 'City name...',

  // Notes & Tasks
  newNote: 'New note',
  addTask: 'Add task',
  noTasks: 'No tasks for now. Enjoy the quiet.',

  // Settings sections
  secGeneral: 'General',
  secAppearance: 'Appearance',
  secWidgets: 'Widgets',
  secSearch: 'Search',
  secTrading: 'Trading',
  secData: 'Data',
  secAbout: 'About',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  close: 'Close',
  exportBackup: 'Export full backup (JSON)',
  importBackup: 'Import backup (JSON)',
  resetAll: 'Reset all data',

  // Onboarding
  welcomeTitle: 'Welcome to Mint Breeze',
  welcomeSubtitle: 'A calm, airy New Tab tailored for focused trading.',
  onboardingNameLabel: 'What should we call you?',
  onboardingNamePlaceholder: 'Your name',
  onboardingNext: 'Continue',
  onboardingFinish: 'Enter workspace',
  onboardingBack: 'Back',
};

export type I18nKey = keyof typeof en;
