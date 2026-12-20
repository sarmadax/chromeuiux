import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import { getLocalIsoDate } from '../lib/defaults';
import type { Language, LocalCalendarEvent, WeekStart } from '../types/models';
import { getTranslator } from '../i18n';

interface CalendarWidgetProps {
  events: LocalCalendarEvent[];
  onChange: (next: LocalCalendarEvent[]) => void;
  weekStart: WeekStart;
  language: Language;
}

export function CalendarWidget({ events, onChange, weekStart, language }: CalendarWidgetProps) {
  const t = getTranslator(language);
  const todayIso = getLocalIsoDate();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');

  const locale = language === 'ar' ? 'ar' : 'en-US';

  const monthLabel = useMemo(() => {
    const d = new Date(cursor.year, cursor.month, 1);
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(d);
  }, [cursor, locale]);

  const weekdays = useMemo(() => {
    const base = new Date(2024, 0, 7); // Sunday
    const labels: string[] = [];
    for (let i = 0; i < 7; i++) {
      const idx = (weekStart + i) % 7;
      const d = new Date(base);
      d.setDate(base.getDate() + idx);
      labels.push(new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(d));
    }
    return labels;
  }, [weekStart, locale]);

  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startOffset = (first.getDay() - weekStart + 7) % 7;
    const gridStart = new Date(cursor.year, cursor.month, 1 - startOffset);
    const list: Array<{ iso: string; day: number; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      list.push({
        iso: getLocalIsoDate(d),
        day: d.getDate(),
        inMonth: d.getMonth() === cursor.month,
      });
    }
    return list;
  }, [cursor, weekStart]);

  const eventDateSet = useMemo(() => new Set(events.map((e) => e.date)), [events]);
  const selectedEvents = events.filter((e) => e.date === selectedDate);

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const addEvent = () => {
    if (!newTitle.trim()) return;
    onChange([
      ...events,
      {
        id: `ev-${Date.now()}`,
        title: newTitle.trim(),
        date: selectedDate,
        time: newTime || undefined,
        category: 'trading',
      },
    ]);
    setNewTitle('');
    setNewTime('');
  };

  return (
    <GlassCard
      title={monthLabel}
      actions={
        <>
          <IconButton label="Previous month" size="sm" onClick={() => shiftMonth(-1)}>
            <ChevronLeft size={15} />
          </IconButton>
          <IconButton label="Next month" size="sm" onClick={() => shiftMonth(1)}>
            <ChevronRight size={15} />
          </IconButton>
        </>
      }
    >
      <div className="cal-weekdays">
        {weekdays.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      <div className="cal-grid">
        {cells.map((c) => {
          const isToday = c.iso === todayIso;
          const isSelected = c.iso === selectedDate;
          return (
            <button
              key={c.iso}
              type="button"
              className={[
                'cal-cell tabular',
                !c.inMonth ? 'cal-cell--outside' : '',
                isToday ? 'cal-cell--today' : '',
                isSelected ? 'cal-cell--selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setSelectedDate(c.iso)}
              aria-label={c.iso}
            >
              {c.day}
              {eventDateSet.has(c.iso) && <span className="cal-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <hr className="divider-line" />

      <div className="list-stack" style={{ gap: 6 }}>
        <div className="meta-line">
          <span className="tabular" style={{ fontWeight: 500, color: 'var(--text)' }}>
            {selectedDate}
          </span>
          <span className="meta-sep">·</span>
          <span>{selectedEvents.length} events</span>
        </div>

        <div className="row-gap">
          <input
            className="input input--sm"
            placeholder="Event title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addEvent();
            }}
          />
          <input
            type="time"
            className="input input--sm"
            style={{ width: 100, flexShrink: 0 }}
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
          />
          <IconButton label={t('addEvent')} size="sm" bordered onClick={addEvent}>
            <Plus size={14} />
          </IconButton>
        </div>

        {selectedEvents.map((ev) => (
          <div key={ev.id} className="row-between" style={{ fontSize: 12.5, padding: '3px 2px' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {ev.time ? <span className="soft-text tabular">{ev.time} · </span> : null}
              {ev.title}
            </span>
            <IconButton
              label={t('delete')}
              size="sm"
              onClick={() => onChange(events.filter((item) => item.id !== ev.id))}
            >
              <Trash2 size={12} />
            </IconButton>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
