import { useEffect, useMemo, useState } from 'react';
import { Bell, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import { Modal } from '../components/Modal';
import { fetchExternalEconomicEvents } from '../services/marketdata';
import { clearAlarm, scheduleNotificationAlarm } from '../lib/storage';
import { formatDurationCompact } from '../lib/sessions';
import type { ApiKeys, EconomicEvent, EconomicImpact, Language } from '../types/models';
import { getTranslator } from '../i18n';

interface EconomicCalendarWidgetProps {
  events: EconomicEvent[];
  onChange: (next: EconomicEvent[]) => void;
  apiKeys: ApiKeys;
  language: Language;
  onNotify: (title: string, message: string) => void;
}

export function EconomicCalendarWidget({
  events,
  onChange,
  apiKeys,
  language,
  onNotify,
}: EconomicCalendarWidgetProps) {
  const t = getTranslator(language);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [impact, setImpact] = useState<EconomicImpact>('high');
  const [datetime, setDatetime] = useState(() => {
    const d = new Date(Date.now() + 3600_000 * 3);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [forecast, setForecast] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const syncExternal = async () => {
    if (!apiKeys.economicCalendarUrl.trim()) return;
    setError(null);
    try {
      const ext = await fetchExternalEconomicEvents(
        apiKeys.economicCalendarUrl,
        apiKeys.economicCalendarKey
      );
      const manual = events.filter((e) => e.source === 'manual');
      onChange([...manual, ...ext]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calendar sync failed');
    }
  };

  const sorted = useMemo(
    () =>
      [...events].sort(
        (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
      ),
    [events]
  );

  const nextHigh = sorted.find(
    (e) => e.impact === 'high' && new Date(e.datetime).getTime() > now
  );

  const addEvent = async () => {
    if (!title.trim() || !datetime) return;
    const iso = new Date(datetime).toISOString();
    const id = `econ-${Date.now()}`;
    const item: EconomicEvent = {
      id,
      title: title.trim(),
      currency: currency.trim().toUpperCase() || 'USD',
      impact,
      datetime: iso,
      forecast: forecast.trim() || undefined,
      alertMinutesBefore: 15,
      source: 'manual',
    };
    onChange([...events, item]);
    const alertAt = new Date(iso).getTime() - 15 * 60_000;
    if (alertAt > Date.now()) {
      await scheduleNotificationAlarm(
        `econ-${id}`,
        alertAt,
        `Upcoming ${item.impact.toUpperCase()} event (${item.currency})`,
        `${item.title} in 15 minutes`
      );
    }
    setTitle('');
    setForecast('');
    setOpen(false);
  };

  const impactLabel = (imp: EconomicImpact) =>
    imp === 'high' ? t('impactHigh') : imp === 'medium' ? t('impactMedium') : t('impactLow');

  const impactColor = (imp: EconomicImpact) =>
    imp === 'high' ? 'var(--loss-text)' : imp === 'medium' ? 'var(--warning-text)' : 'var(--text-soft)';

  return (
    <GlassCard
      title={t('widgetEconomicCalendar')}
      actions={
        <>
          {apiKeys.economicCalendarUrl.trim() && (
            <IconButton label="Sync external calendar" size="sm" onClick={syncExternal}>
              <RefreshCw size={13} />
            </IconButton>
          )}
          <IconButton label={t('addEvent')} size="sm" onClick={() => setOpen(true)}>
            <Plus size={15} />
          </IconButton>
        </>
      }
    >
      {error && <div className="warning-banner" style={{ marginBottom: 8 }}>{error}</div>}

      {nextHigh && (
        <div
          className="warning-banner"
          style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {t('nextHighImpact')}: <strong>{nextHigh.currency}</strong> {nextHigh.title}
          </span>
          <span className="tabular" style={{ flexShrink: 0, fontWeight: 600 }}>
            {formatDurationCompact(Math.round((new Date(nextHigh.datetime).getTime() - now) / 60000))}
          </span>
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="empty-state">
          <span>{t('noEvents')}</span>
          <span className="soft-text">{t('configureCalendarApi')}</span>
          <button type="button" className="btn btn--sm" onClick={() => setOpen(true)}>
            <Plus size={13} />
            {t('addEvent')}
          </button>
        </div>
      ) : (
        <div className="list-stack" style={{ maxHeight: 220, overflowY: 'auto' }}>
          {sorted.slice(0, 12).map((ev) => {
            const d = new Date(ev.datetime);
            const timeStr = Number.isNaN(d.getTime())
              ? ev.datetime
              : d.toLocaleString(language === 'ar' ? 'ar' : 'en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });
            return (
              <div
                key={ev.id}
                className="row-between"
                style={{
                  padding: '6px 2px',
                  borderBottom: '1px solid rgba(31,45,39,0.05)',
                  fontSize: 12.5,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ev.title}
                  </div>
                  <div className="meta-line">
                    <span className="tabular">{timeStr}</span>
                    <span className="meta-sep">·</span>
                    <span>{ev.currency}</span>
                    <span className="meta-sep">·</span>
                    <span style={{ color: impactColor(ev.impact), fontWeight: 500 }}>
                      {impactLabel(ev.impact)}
                    </span>
                    {ev.forecast && (
                      <>
                        <span className="meta-sep">·</span>
                        <span className="tabular">F: {ev.forecast}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="row-gap" style={{ gap: 2 }}>
                  <IconButton
                    label="Schedule 15m alert"
                    size="sm"
                    onClick={async () => {
                      const at = new Date(ev.datetime).getTime() - 15 * 60_000;
                      if (at > Date.now()) {
                        await scheduleNotificationAlarm(
                          `econ-${ev.id}`,
                          at,
                          `${ev.currency} ${ev.title}`,
                          'Starts in 15 minutes'
                        );
                        onNotify(t('widgetEconomicCalendar'), `Alert set 15m before ${ev.title}`);
                      } else {
                        onNotify(t('widgetEconomicCalendar'), 'Event is already within 15 minutes or past.');
                      }
                    }}
                  >
                    <Bell size={12} />
                  </IconButton>
                  <IconButton
                    label={t('delete')}
                    size="sm"
                    onClick={async () => {
                      await clearAlarm(`econ-${ev.id}`);
                      onChange(events.filter((x) => x.id !== ev.id));
                    }}
                  >
                    <Trash2 size={12} />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        title={t('addEvent')}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn btn--primary" onClick={addEvent}>
              {t('save')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field__label">Event title</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="US CPI YoY" />
        </label>
        <div className="form-grid-2">
          <label className="field">
            <span className="field__label">Currency</span>
            <input className="input" value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="USD" />
          </label>
          <label className="field">
            <span className="field__label">Impact</span>
            <select
              className="select"
              value={impact}
              onChange={(e) => setImpact(e.target.value as EconomicImpact)}
            >
              <option value="low">{t('impactLow')}</option>
              <option value="medium">{t('impactMedium')}</option>
              <option value="high">{t('impactHigh')}</option>
            </select>
          </label>
        </div>
        <div className="form-grid-2">
          <label className="field">
            <span className="field__label">Date & time</span>
            <input
              type="datetime-local"
              className="input"
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">Forecast (optional)</span>
            <input className="input" value={forecast} onChange={(e) => setForecast(e.target.value)} placeholder="2.9%" />
          </label>
        </div>
      </Modal>
    </GlassCard>
  );
}
