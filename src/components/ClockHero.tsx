import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { SEARCH_ENGINES } from '../lib/defaults';
import type { SearchEngineId, Settings } from '../types/models';
import { getTranslator } from '../i18n';

interface ClockHeroProps {
  settings: Settings;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  calmMode: boolean;
}

export function ClockHero({ settings, onUpdateSettings, calmMode }: ClockHeroProps) {
  const t = getTranslator(settings.language);
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (e.key === '/' && !inEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const locale = settings.language === 'ar' ? 'ar' : 'en-US';
  const is12h = settings.timeFormat === '12h';

  const timeParts = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    ...(settings.showSeconds ? { second: '2-digit' } : {}),
    hour12: is12h,
  }).formatToParts(now);

  const dayPeriod = timeParts.find((p) => p.type === 'dayPeriod')?.value ?? '';
  const timeText = timeParts
    .filter((p) => p.type !== 'dayPeriod')
    .map((p) => p.value)
    .join('')
    .trim();

  const dateText = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now);

  let secondClock = '';
  if (settings.secondTimezone && settings.secondTimezone !== 'none') {
    try {
      const sc = new Intl.DateTimeFormat(locale, {
        timeZone: settings.secondTimezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: is12h,
      }).format(now);
      const label = settings.secondTimezone.split('/').pop()?.replace(/_/g, ' ') ?? settings.secondTimezone;
      secondClock = `${label} ${sc}`;
    } catch {
      secondClock = '';
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (/^https?:\/\//i.test(q) || (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(q) && !q.includes(' '))) {
      const url = /^https?:\/\//i.test(q) ? q : `https://${q}`;
      window.location.href = url;
      return;
    }
    const engine = SEARCH_ENGINES.find((s) => s.id === settings.searchEngine);
    const tpl =
      settings.searchEngine === 'custom' && settings.customSearchUrl.includes('%s')
        ? settings.customSearchUrl
        : engine?.template ?? SEARCH_ENGINES[0].template;
    window.location.href = tpl.replace('%s', encodeURIComponent(q));
  };

  return (
    <section className={`hero-section enter-stagger ${calmMode ? 'hero-section--calm' : ''}`}>
      <div className="clock-display">
        <div className="clock-time-row">
          <h1 className="clock-time tabular">{timeText}</h1>
          {is12h && dayPeriod && <span className="clock-period">{dayPeriod}</span>}
        </div>
        <div className="clock-meta">
          <span>{dateText}</span>
          {secondClock && (
            <>
              <span className="meta-sep">·</span>
              <span className="tabular">{secondClock}</span>
            </>
          )}
          <span className="meta-sep">·</span>
          <button
            type="button"
            className="clock-toggle-btn tabular"
            onClick={() =>
              onUpdateSettings({ timeFormat: is12h ? '24h' : '12h' })
            }
          >
            {is12h ? '12h' : '24h'}
          </button>
        </div>
      </div>

      <form className="search-wrap" onSubmit={handleSearch} role="search">
        <div className="search-pill">
          <Search size={18} color="var(--text-soft)" aria-hidden="true" style={{ flexShrink: 0 }} />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
          />
          <select
            className="search-engine-select"
            value={settings.searchEngine}
            aria-label="Search engine"
            onChange={(e) =>
              onUpdateSettings({ searchEngine: e.target.value as SearchEngineId })
            }
          >
            {SEARCH_ENGINES.map((eng) => (
              <option key={eng.id} value={eng.id}>
                {eng.name}
              </option>
            ))}
            <option value="custom">{t('searchCustomLabel')}</option>
          </select>
          <span className="search-kbd" aria-hidden="true">/</span>
        </div>
      </form>
    </section>
  );
}
