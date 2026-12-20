import { useEffect, useMemo, useState } from 'react';
import { GlassCard } from '../components/GlassCard';
import { computeSessionsTimeline, formatDurationCompact } from '../lib/sessions';
import type { Language } from '../types/models';
import { getTranslator } from '../i18n';

interface MarketSessionsWidgetProps {
  timeZone: string;
  language: Language;
}

export function MarketSessionsWidget({ timeZone, language }: MarketSessionsWidgetProps) {
  const t = getTranslator(language);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const timeline = useMemo(
    () => computeSessionsTimeline(now, timeZone),
    [now, timeZone]
  );

  const axisLabels = ['00', '06', '12', '18', '24'];

  return (
    <GlassCard
      title={t('widgetSessions')}
      actions={
        <span className="soft-text" style={{ fontSize: 11.5 }}>
          {timeZone}
        </span>
      }
    >
      <div className="sessions-list">
        {timeline.sessions.map((s) => (
          <div key={s.id} className="session-row">
            <div className="session-name-wrap">
              <span className="session-name">{language === 'ar' ? s.nameAr : s.nameEn}</span>
              <span className={`session-state ${s.isOpen ? 'session-state--open' : ''}`}>
                {s.isOpen ? t('open') : t('closed')}
              </span>
            </div>

            <div className="session-track" aria-hidden="true">
              {timeline.overlapSegments.map((ov, i) => (
                <div
                  key={`ov-${i}`}
                  className="session-overlap"
                  style={{ left: `${ov.startPct}%`, width: `${ov.widthPct}%` }}
                  title={t('overlapLabel')}
                />
              ))}
              {s.segments.map((seg, i) => (
                <div
                  key={i}
                  className={`session-bar ${s.isOpen ? 'session-bar--open' : ''}`}
                  style={{ left: `${seg.startPct}%`, width: `${seg.widthPct}%` }}
                />
              ))}
              <div className="session-now-line" style={{ left: `${timeline.nowPct}%` }} />
            </div>

            <div className="session-countdown tabular">
              {s.isOpen ? t('closesIn') : t('opensIn')} {formatDurationCompact(s.nextChangeMinutes)}
            </div>
          </div>
        ))}

        <div className="session-axis">
          <span />
          <div className="session-axis-ticks tabular">
            {axisLabels.map((lbl) => (
              <span key={lbl}>{lbl}</span>
            ))}
          </div>
          <span />
        </div>

        {timeline.overlapSegments.length > 0 && (
          <div className="meta-line" style={{ marginTop: 2 }}>
            <span
              style={{
                width: 10,
                height: 8,
                borderRadius: 2,
                background: 'rgba(63, 174, 140, 0.28)',
                border: '1px dashed rgba(45, 141, 112, 0.5)',
                display: 'inline-block',
              }}
              aria-hidden="true"
            />
            <span>{t('overlapLabel')}</span>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
