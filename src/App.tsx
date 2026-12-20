import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Command,
  GripVertical,
  LayoutGrid,
  Settings as SettingsIcon,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BackgroundEngine } from './components/BackgroundEngine';
import { ClockHero } from './components/ClockHero';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { GlassCard } from './components/GlassCard';
import { IconButton } from './components/IconButton';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { Tabs } from './components/Tabs';
import { BUNDLED_BACKGROUNDS } from './lib/backgrounds';
import {
  createDefaultSettings,
  DEFAULT_BOOKMARKS,
  DEFAULT_CHECKLIST,
  DEFAULT_ECONOMIC_EVENTS,
  DEFAULT_NOTES,
  DEFAULT_PLAN,
  DEFAULT_QUICK_LINKS,
  DEFAULT_TASKS,
  DEFAULT_WATCHLIST,
  getLocalIsoDate,
  LAYOUT_PRESETS,
  WIDGET_CATALOG,
} from './lib/defaults';
import { getImage } from './lib/idb';
import { storageClearAll } from './lib/storage';
import { calculateTradePnl, isWithinFocusHours } from './lib/trading';
import { useStorage } from './hooks/useStorage';
import { getTranslator, type I18nKey } from './i18n';
import { BookmarksWidget } from './widgets/BookmarksWidget';
import { CalendarWidget } from './widgets/CalendarWidget';
import { ChecklistPlanWidget } from './widgets/ChecklistPlanWidget';
import { EconomicCalendarWidget } from './widgets/EconomicCalendarWidget';
import { MarketSessionsWidget } from './widgets/MarketSessionsWidget';
import { NotesWidget } from './widgets/NotesWidget';
import { PomodoroWidget } from './widgets/PomodoroWidget';
import { QuickLinksWidget } from './widgets/QuickLinksWidget';
import { RiskGuardWidget } from './widgets/RiskGuardWidget';
import { TasksWidget } from './widgets/TasksWidget';
import { WatchlistWidget } from './widgets/WatchlistWidget';
import { WeatherWidget } from './widgets/WeatherWidget';
import type {
  ApiKeys,
  BookmarkItem,
  ChecklistItem,
  DailyPlan,
  EconomicEvent,
  LayoutPreset,
  LocalCalendarEvent,
  NoteItem,
  PomodoroState,
  PriceAlert,
  PsychologyEntry,
  QuickLinkItem,
  Settings,
  TaskItem,
  TradeRecord,
  WatchlistSymbol,
  WeatherCache,
  WidgetId,
  WidgetSize,
} from './types/models';

const TradeJournalWidget = lazy(() =>
  import('./widgets/TradeJournalWidget').then((m) => ({ default: m.TradeJournalWidget }))
);
const CalculatorWidget = lazy(() =>
  import('./widgets/CalculatorWidget').then((m) => ({ default: m.CalculatorWidget }))
);

interface ToastItem {
  id: string;
  title: string;
  message: string;
}

const DEFAULT_API_KEYS: ApiKeys = {
  twelveData: '',
  finnhub: '',
  economicCalendarUrl: '',
  economicCalendarKey: '',
};

const DEFAULT_POMODORO: PomodoroState = {
  mode: 'focus',
  focusMinutes: 25,
  breakMinutes: 5,
  remainingSeconds: 25 * 60,
  running: false,
  completedSessionsToday: 0,
  lastDate: getLocalIsoDate(),
};

export default function App() {
  const [settings, setSettings, settingsReady] = useStorage<Settings>(
    'sync',
    'settings',
    createDefaultSettings()
  );
  const [apiKeys, setApiKeys] = useStorage<ApiKeys>('local', 'apiKeys', DEFAULT_API_KEYS);
  const [bookmarks, setBookmarks] = useStorage<BookmarkItem[]>('local', 'bookmarks', DEFAULT_BOOKMARKS);
  const [quickLinks, setQuickLinks] = useStorage<QuickLinkItem[]>('local', 'quickLinks', DEFAULT_QUICK_LINKS);
  const [events, setEvents] = useStorage<LocalCalendarEvent[]>('local', 'calendarEvents', []);
  const [notes, setNotes] = useStorage<NoteItem[]>('local', 'notes', DEFAULT_NOTES);
  const [tasks, setTasks] = useStorage<TaskItem[]>('local', 'tasks', DEFAULT_TASKS);
  const [watchlist, setWatchlist] = useStorage<WatchlistSymbol[]>('local', 'watchlist', DEFAULT_WATCHLIST);
  const [econEvents, setEconEvents] = useStorage<EconomicEvent[]>('local', 'economicEvents', DEFAULT_ECONOMIC_EVENTS);
  const [trades, setTrades] = useStorage<TradeRecord[]>('local', 'trades', []);
  const [checklist, setChecklist] = useStorage<ChecklistItem[]>('local', 'checklist', DEFAULT_CHECKLIST);
  const [dailyPlan, setDailyPlan] = useStorage<DailyPlan>('local', 'dailyPlan', DEFAULT_PLAN);
  const [psych, setPsych] = useStorage<PsychologyEntry[]>('local', 'psychology', []);
  const [priceAlerts, setPriceAlerts] = useStorage<PriceAlert[]>('local', 'priceAlerts', []);
  const [weatherCache, setWeatherCache] = useStorage<WeatherCache | null>('local', 'weatherCache', null);
  const [pomodoro, setPomodoro] = useStorage<PomodoroState>('local', 'pomodoro', DEFAULT_POMODORO);

  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tradeAddSignal, setTradeAddSignal] = useState(0);
  const [dragWidgetId, setDragWidgetId] = useState<WidgetId | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<WidgetId | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [celebrating, setCelebrating] = useState(false);

  const t = getTranslator(settings.language);

  const notify = useCallback((title: string, message: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [setSettings]
  );

  // Sync RTL/LTR dir & accent preset onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    root.lang = settings.language;
    root.setAttribute('data-accent', settings.accent);
  }, [settings.language, settings.accent]);

  // Load custom background from IndexedDB
  useEffect(() => {
    getImage('custom-background')
      .then((url) => {
        if (url) setCustomBgUrl(url);
      })
      .catch(() => undefined);
  }, []);

  // Daily auto-rotate background
  useEffect(() => {
    if (!settings.dailyAutoRotate) return;
    const today = getLocalIsoDate();
    if (settings.lastRotateDate === today) return;
    const idx = BUNDLED_BACKGROUNDS.findIndex((b) => b.id === settings.backgroundId);
    const nextBg = BUNDLED_BACKGROUNDS[(idx + 1) % BUNDLED_BACKGROUNDS.length];
    updateSettings({ backgroundId: nextBg.id, lastRotateDate: today, useCustomBackground: false });
  }, [settings.dailyAutoRotate, settings.lastRotateDate, settings.backgroundId, updateSettings]);

  // Keyboard shortcut: Ctrl+K / Cmd+K for Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Subtle profitable day glow celebration (once per profitable day)
  useEffect(() => {
    const today = getLocalIsoDate();
    const todayTrades = trades.filter((tr) => tr.date.slice(0, 10) === today);
    if (todayTrades.length === 0) return;
    const todayPnl = todayTrades.reduce((acc, tr) => acc + calculateTradePnl(tr), 0);
    if (todayPnl > 0 && settings.lastCelebratedDate !== today) {
      setCelebrating(true);
      updateSettings({ lastCelebratedDate: today });
      notify(t('profitableDayTitle'), t('profitableDayMsg'));
      const timer = window.setTimeout(() => setCelebrating(false), 7500);
      return () => window.clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trades]);

  const greetingText = useMemo(() => {
    const h = new Date().getHours();
    const base =
      h < 5
        ? t('goodNight')
        : h < 12
          ? t('goodMorning')
          : h < 18
            ? t('goodAfternoon')
            : t('goodEvening');
    return settings.userName ? `${base}, ${settings.userName}` : base;
  }, [settings.userName, t]);

  const isFocusMasked = useMemo(() => {
    if (!settings.focusHours.enabled) return false;
    const hour = new Date().getHours();
    return !isWithinFocusHours(hour, settings.focusHours.startHour, settings.focusHours.endHour);
  }, [settings.focusHours]);

  const applyPreset = useCallback(
    (preset: LayoutPreset) => {
      updateSettings({
        activePreset: preset,
        mode: 'trading',
        widgets: LAYOUT_PRESETS[preset].map((w) => ({ ...w })),
      });
    },
    [updateSettings]
  );

  const visibleWidgets = useMemo(
    () =>
      [...settings.widgets]
        .filter((w) => w.enabled)
        .sort((a, b) => a.order - b.order),
    [settings.widgets]
  );

  const handleWidgetDrop = (targetId: WidgetId) => {
    if (!dragWidgetId || dragWidgetId === targetId) {
      setDragWidgetId(null);
      setDragOverWidgetId(null);
      return;
    }
    const sorted = [...settings.widgets].sort((a, b) => a.order - b.order);
    const fromIdx = sorted.findIndex((w) => w.id === dragWidgetId);
    const toIdx = sorted.findIndex((w) => w.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = sorted.splice(fromIdx, 1);
    sorted.splice(toIdx, 0, moved);
    updateSettings({
      activePreset: 'custom',
      widgets: sorted.map((w, idx) => ({ ...w, order: idx })),
    });
    setDragWidgetId(null);
    setDragOverWidgetId(null);
  };

  const setWidgetSize = (id: WidgetId, size: WidgetSize) => {
    updateSettings({
      activePreset: 'custom',
      widgets: settings.widgets.map((w) => (w.id === id ? { ...w, size } : w)),
    });
  };

  const renderWidget = (id: WidgetId) => {
    switch (id) {
      case 'sessions':
        return (
          <MarketSessionsWidget timeZone={settings.tradingTimezone} language={settings.language} />
        );
      case 'watchlist':
        return (
          <WatchlistWidget
            symbols={watchlist}
            onChangeSymbols={setWatchlist}
            apiKeys={apiKeys}
            alerts={priceAlerts}
            onChangeAlerts={setPriceAlerts}
            language={settings.language}
            masked={isFocusMasked}
            onNotify={notify}
          />
        );
      case 'economicCalendar':
        return (
          <EconomicCalendarWidget
            events={econEvents}
            onChange={setEconEvents}
            apiKeys={apiKeys}
            language={settings.language}
            onNotify={notify}
          />
        );
      case 'calculator':
        return (
          <Suspense fallback={<GlassCard title={t('widgetCalculator')}><span className="soft-text">Loading…</span></GlassCard>}>
            <CalculatorWidget defaults={settings.riskDefaults} language={settings.language} />
          </Suspense>
        );
      case 'journal':
        return (
          <Suspense fallback={<GlassCard title={t('widgetJournal')}><span className="soft-text">Loading…</span></GlassCard>}>
            <TradeJournalWidget
              trades={trades}
              onChange={setTrades}
              defaults={settings.riskDefaults}
              language={settings.language}
              masked={isFocusMasked}
              openAddSignal={tradeAddSignal}
              onNotify={notify}
            />
          </Suspense>
        );
      case 'riskGuard':
        return (
          <RiskGuardWidget
            trades={trades}
            defaults={settings.riskDefaults}
            language={settings.language}
            masked={isFocusMasked}
          />
        );
      case 'checklistPlan':
        return (
          <ChecklistPlanWidget
            checklist={checklist}
            onChangeChecklist={setChecklist}
            plan={dailyPlan}
            onChangePlan={setDailyPlan}
            psych={psych}
            onChangePsych={setPsych}
            trades={trades}
            language={settings.language}
          />
        );
      case 'pomodoro':
        return (
          <PomodoroWidget
            state={pomodoro}
            onChange={setPomodoro}
            language={settings.language}
            onNotify={notify}
          />
        );
      case 'quickLinks':
        return (
          <QuickLinksWidget
            links={quickLinks}
            onChange={setQuickLinks}
            language={settings.language}
          />
        );
      case 'bookmarks':
        return (
          <BookmarksWidget
            bookmarks={bookmarks}
            onChange={setBookmarks}
            language={settings.language}
            onNotify={notify}
          />
        );
      case 'weather':
        return (
          <WeatherWidget
            cache={weatherCache}
            onCacheChange={setWeatherCache}
            unit={settings.temperatureUnit}
            onUnitChange={(u) => updateSettings({ temperatureUnit: u })}
            language={settings.language}
          />
        );
      case 'calendar':
        return (
          <CalendarWidget
            events={events}
            onChange={setEvents}
            weekStart={settings.weekStart}
            language={settings.language}
          />
        );
      case 'notes':
        return <NotesWidget notes={notes} onChange={setNotes} language={settings.language} />;
      case 'tasks':
        return <TasksWidget tasks={tasks} onChange={setTasks} language={settings.language} />;
    }
  };

  const commands: CommandItem[] = useMemo(() => {
    const items: CommandItem[] = [
      {
        id: 'cmd-add-trade',
        label: t('addTrade'),
        group: 'Journal',
        keywords: 'log trade buy sell position',
        run: () => {
          updateSettings({
            mode: 'trading',
            widgets: settings.widgets.map((w) =>
              w.id === 'journal' ? { ...w, enabled: true } : w
            ),
          });
          setTradeAddSignal((n) => n + 1);
        },
      },
      {
        id: 'cmd-mode-trading',
        label: `Switch to ${t('modeTrading')} Mode`,
        group: 'Mode',
        run: () => updateSettings({ mode: 'trading' }),
      },
      {
        id: 'cmd-mode-calm',
        label: `Switch to ${t('modeCalm')} Mode`,
        group: 'Mode',
        run: () => updateSettings({ mode: 'calm' }),
      },
      {
        id: 'cmd-preset-scalper',
        label: `Apply preset: ${t('presetScalper')}`,
        group: 'Preset',
        run: () => applyPreset('scalper'),
      },
      {
        id: 'cmd-preset-swing',
        label: `Apply preset: ${t('presetSwing')}`,
        group: 'Preset',
        run: () => applyPreset('swing'),
      },
      {
        id: 'cmd-preset-analyst',
        label: `Apply preset: ${t('presetAnalyst')}`,
        group: 'Preset',
        run: () => applyPreset('analyst'),
      },
      {
        id: 'cmd-settings',
        label: t('settings'),
        group: 'System',
        run: () => setSettingsOpen(true),
      },
      {
        id: 'cmd-edit-grid',
        label: editMode ? t('doneEditing') : t('editWidgets'),
        group: 'Layout',
        run: () => setEditMode((v) => !v),
      },
    ];

    for (const bg of BUNDLED_BACKGROUNDS) {
      items.push({
        id: `cmd-bg-${bg.id}`,
        label: `Background: ${settings.language === 'ar' ? bg.nameAr : bg.nameEn}`,
        group: 'Appearance',
        run: () => updateSettings({ backgroundId: bg.id, useCustomBackground: false }),
      });
    }

    for (const meta of WIDGET_CATALOG) {
      const cfg = settings.widgets.find((w) => w.id === meta.id);
      items.push({
        id: `cmd-wg-${meta.id}`,
        label: `${cfg?.enabled ? 'Hide' : 'Show'} ${t(meta.labelKey as I18nKey)}`,
        group: 'Widget',
        run: () =>
          updateSettings({
            activePreset: 'custom',
            widgets: settings.widgets.map((w) =>
              w.id === meta.id ? { ...w, enabled: !w.enabled } : w
            ),
          }),
      });
    }

    for (const sym of watchlist) {
      items.push({
        id: `cmd-sym-${sym.id}`,
        label: `${sym.label} (${sym.symbol})`,
        group: 'Watchlist',
        run: () => {
          updateSettings({ mode: 'trading' });
          notify(t('widgetWatchlist'), `Viewing ${sym.label}`);
        },
      });
    }

    return items;
  }, [settings.widgets, settings.language, watchlist, editMode, t, applyPreset, updateSettings, notify]);

  const handleExportAll = () => {
    const payload = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      settings,
      bookmarks,
      quickLinks,
      calendarEvents: events,
      notes,
      tasks,
      watchlist,
      economicEvents: econEvents,
      trades,
      checklist,
      dailyPlan,
      psychology: psych,
      priceAlerts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mint-breeze-backup-${getLocalIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportAll = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Record<string, unknown>;
      if (data.settings) setSettings(data.settings as Settings);
      if (Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks as BookmarkItem[]);
      if (Array.isArray(data.quickLinks)) setQuickLinks(data.quickLinks as QuickLinkItem[]);
      if (Array.isArray(data.calendarEvents)) setEvents(data.calendarEvents as LocalCalendarEvent[]);
      if (Array.isArray(data.notes)) setNotes(data.notes as NoteItem[]);
      if (Array.isArray(data.tasks)) setTasks(data.tasks as TaskItem[]);
      if (Array.isArray(data.watchlist)) setWatchlist(data.watchlist as WatchlistSymbol[]);
      if (Array.isArray(data.economicEvents)) setEconEvents(data.economicEvents as EconomicEvent[]);
      if (Array.isArray(data.trades)) setTrades(data.trades as TradeRecord[]);
      if (Array.isArray(data.checklist)) setChecklist(data.checklist as ChecklistItem[]);
      if (data.dailyPlan) setDailyPlan(data.dailyPlan as DailyPlan);
      if (Array.isArray(data.psychology)) setPsych(data.psychology as PsychologyEntry[]);
      if (Array.isArray(data.priceAlerts)) setPriceAlerts(data.priceAlerts as PriceAlert[]);
      notify(t('secData'), 'Backup restored successfully.');
    } catch {
      notify(t('secData'), 'Invalid backup JSON file.');
    }
  };

  const handleResetAll = async () => {
    await storageClearAll();
    setSettings(createDefaultSettings());
    setApiKeys(DEFAULT_API_KEYS);
    setBookmarks(DEFAULT_BOOKMARKS);
    setQuickLinks(DEFAULT_QUICK_LINKS);
    setEvents([]);
    setNotes(DEFAULT_NOTES);
    setTasks(DEFAULT_TASKS);
    setWatchlist(DEFAULT_WATCHLIST);
    setEconEvents(DEFAULT_ECONOMIC_EVENTS);
    setTrades([]);
    setChecklist(DEFAULT_CHECKLIST);
    setDailyPlan(DEFAULT_PLAN);
    setPsych([]);
    setPriceAlerts([]);
    setWeatherCache(null);
    setPomodoro(DEFAULT_POMODORO);
    notify(t('secData'), 'All local data has been reset.');
  };

  return (
    <div className="app-shell">
      <BackgroundEngine
        backgroundId={settings.backgroundId}
        customBgUrl={customBgUrl}
        useCustomBackground={settings.useCustomBackground}
        blur={settings.backgroundBlur}
        overlay={settings.backgroundOverlay}
      />

      {celebrating && <div className="celebration-aura" aria-hidden="true" />}

      <div className="app-content">
        <header className="top-header">
          <div className="greeting-block">
            <h2 className="greeting-title">{greetingText}</h2>
            <span className="greeting-sub">
              {t('appName')} · {t('edition')}
            </span>
          </div>

          <div className="header-actions">
            <Tabs<'trading' | 'calm'>
              value={settings.mode}
              onChange={(m) => updateSettings({ mode: m })}
              ariaLabel="Workspace mode"
              options={[
                { id: 'trading', label: t('modeTrading') },
                { id: 'calm', label: t('modeCalm') },
              ]}
            />
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setPaletteOpen(true)}
              aria-label={t('commandPalette')}
            >
              <Command size={14} />
              <span>Ctrl+K</span>
            </button>
            {settings.mode === 'trading' && (
              <button
                type="button"
                className={`btn btn--sm ${editMode ? 'btn--primary' : ''}`}
                onClick={() => setEditMode((v) => !v)}
              >
                <LayoutGrid size={14} />
                <span>{editMode ? t('doneEditing') : t('editWidgets')}</span>
              </button>
            )}
            <IconButton
              label={t('settings')}
              bordered
              onClick={() => setSettingsOpen(true)}
            >
              <SettingsIcon size={16} />
            </IconButton>
          </div>
        </header>

        <ClockHero
          settings={settings}
          onUpdateSettings={updateSettings}
          calmMode={settings.mode === 'calm'}
        />

        {settings.mode === 'trading' && (
          <>
            <div className="workspace-toolbar">
              <div className="preset-group">
                <SlidersHorizontal size={14} color="var(--text-soft)" aria-hidden="true" />
                {(['scalper', 'swing', 'analyst'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`btn btn--sm ${settings.activePreset === preset ? 'btn--primary' : ''}`}
                    onClick={() => applyPreset(preset)}
                  >
                    {preset === 'scalper'
                      ? t('presetScalper')
                      : preset === 'swing'
                        ? t('presetSwing')
                        : t('presetAnalyst')}
                  </button>
                ))}
              </div>
              {isFocusMasked && (
                <span className="muted-text">{t('focusHiddenNote')}</span>
              )}
            </div>

            {editMode && (
              <div className="edit-banner">
                <span>Drag widgets to reorder, choose S / M / L size, or toggle visibility in Settings.</span>
                <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditMode(false)}>
                  {t('doneEditing')}
                </button>
              </div>
            )}

            <main className="widget-grid" aria-label="Workspace widgets">
              {visibleWidgets.map((w) => (
                <div
                  key={w.id}
                  className={[
                    'widget-slot',
                    `widget-slot--${w.size}`,
                    dragWidgetId === w.id ? 'widget-slot--dragging' : '',
                    dragOverWidgetId === w.id ? 'widget-slot--drag-over' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  draggable={editMode}
                  onDragStart={() => setDragWidgetId(w.id)}
                  onDragOver={(e) => {
                    if (!editMode) return;
                    e.preventDefault();
                    setDragOverWidgetId(w.id);
                  }}
                  onDragLeave={() => setDragOverWidgetId(null)}
                  onDrop={() => editMode && handleWidgetDrop(w.id)}
                  onDragEnd={() => {
                    setDragWidgetId(null);
                    setDragOverWidgetId(null);
                  }}
                >
                  {editMode && (
                    <div className="widget-edit-bar">
                      <span className="widget-drag-handle">
                        <GripVertical size={14} />
                        {w.id}
                      </span>
                      <div className="row-gap" style={{ gap: 4 }}>
                        {(['S', 'M', 'L'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            className={`btn btn--sm ${w.size === sz ? 'btn--primary' : ''}`}
                            style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                            onClick={() => setWidgetSize(w.id, sz)}
                          >
                            {sz}
                          </button>
                        ))}
                        <IconButton
                          label="Hide widget"
                          size="sm"
                          onClick={() =>
                            updateSettings({
                              activePreset: 'custom',
                              widgets: settings.widgets.map((item) =>
                                item.id === w.id ? { ...item, enabled: false } : item
                              ),
                            })
                          }
                        >
                          <X size={13} />
                        </IconButton>
                      </div>
                    </div>
                  )}
                  {renderWidget(w.id)}
                </div>
              ))}
            </main>

            <footer className="app-footer">{t('disclaimer')}</footer>
          </>
        )}
      </div>

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        apiKeys={apiKeys}
        onChangeApiKeys={setApiKeys}
        onCustomBgUploaded={setCustomBgUrl}
        onExportAll={handleExportAll}
        onImportAll={handleImportAll}
        onResetAll={handleResetAll}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
      />

      <OnboardingModal
        open={settingsReady && !settings.onboardingDone}
        onComplete={({ userName, language, mode }) =>
          updateSettings({ onboardingDone: true, userName, language, mode })
        }
      />

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast">
              <div>
                <div className="toast__title">{toast.title}</div>
                <div className="toast__msg">{toast.message}</div>
              </div>
              <IconButton
                label="Dismiss"
                size="sm"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
              >
                <X size={13} />
              </IconButton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
