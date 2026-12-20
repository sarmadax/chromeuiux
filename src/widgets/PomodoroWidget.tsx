import { useEffect } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { Gauge } from '../components/Gauge';
import { getLocalIsoDate } from '../lib/defaults';
import { fireLocalNotification } from '../lib/storage';
import type { Language, PomodoroState } from '../types/models';
import { getTranslator } from '../i18n';

interface PomodoroWidgetProps {
  state: PomodoroState;
  onChange: (next: PomodoroState) => void;
  language: Language;
  onNotify: (title: string, message: string) => void;
}

export function PomodoroWidget({ state, onChange, language, onNotify }: PomodoroWidgetProps) {
  const t = getTranslator(language);

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      if (state.remainingSeconds <= 1) {
        const nextMode = state.mode === 'focus' ? 'shortBreak' : 'focus';
        const nextSeconds = (nextMode === 'focus' ? state.focusMinutes : state.breakMinutes) * 60;
        const today = getLocalIsoDate();
        const count =
          state.mode === 'focus'
            ? (state.lastDate === today ? state.completedSessionsToday : 0) + 1
            : state.completedSessionsToday;
        const msg = nextMode === 'shortBreak' ? 'Analysis block complete. Take a quiet break.' : 'Break finished. Ready for focus.';
        onNotify(t('widgetPomodoro'), msg);
        fireLocalNotification('Mint Breeze — Focus Timer', msg);
        onChange({
          ...state,
          mode: nextMode,
          remainingSeconds: nextSeconds,
          running: false,
          completedSessionsToday: count,
          lastDate: today,
        });
      } else {
        onChange({ ...state, remainingSeconds: state.remainingSeconds - 1 });
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.running, state.remainingSeconds, state.mode]);

  const totalSec =
    (state.mode === 'focus' ? state.focusMinutes : state.breakMinutes) * 60;
  const pct = totalSec > 0 ? ((totalSec - state.remainingSeconds) / totalSec) * 100 : 0;
  const mm = String(Math.floor(state.remainingSeconds / 60)).padStart(2, '0');
  const ss = String(state.remainingSeconds % 60).padStart(2, '0');

  return (
    <GlassCard
      title={t('widgetPomodoro')}
      actions={
        <span className="soft-text tabular" style={{ fontSize: 11.5 }}>
          {state.lastDate === getLocalIsoDate() ? state.completedSessionsToday : 0} today
        </span>
      }
    >
      <div className="pomodoro-center">
        <Gauge
          value={pct}
          size={112}
          strokeWidth={6}
          label={`${mm}:${ss}`}
          sublabel={state.mode === 'focus' ? t('focusLabel') : t('breakLabel')}
        />
        <div className="row-gap">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => onChange({ ...state, running: !state.running })}
          >
            {state.running ? <Pause size={13} /> : <Play size={13} />}
            {state.running ? t('pause') : t('start')}
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() =>
              onChange({
                ...state,
                running: false,
                remainingSeconds:
                  (state.mode === 'focus' ? state.focusMinutes : state.breakMinutes) * 60,
              })
            }
          >
            <RotateCcw size={13} />
            {t('reset')}
          </button>
        </div>
        <div className="row-gap" style={{ gap: 6 }}>
          {[25, 45, 5].map((mins) => (
            <button
              key={mins}
              type="button"
              className="clock-toggle-btn tabular"
              onClick={() =>
                onChange({
                  ...state,
                  mode: mins === 5 ? 'shortBreak' : 'focus',
                  focusMinutes: mins === 5 ? state.focusMinutes : mins,
                  breakMinutes: mins === 5 ? 5 : state.breakMinutes,
                  remainingSeconds: mins * 60,
                  running: false,
                })
              }
            >
              {mins}m
            </button>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
