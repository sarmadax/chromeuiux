import { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import { Tabs } from '../components/Tabs';
import { LineChart } from '../components/LineChart';
import { getLocalIsoDate } from '../lib/defaults';
import { calculateTradePnl } from '../lib/trading';
import type {
  ChecklistItem,
  DailyPlan,
  Language,
  PsychologyEntry,
  TradeRecord,
} from '../types/models';
import { getTranslator } from '../i18n';

interface ChecklistPlanWidgetProps {
  checklist: ChecklistItem[];
  onChangeChecklist: (next: ChecklistItem[]) => void;
  plan: DailyPlan;
  onChangePlan: (next: DailyPlan) => void;
  psych: PsychologyEntry[];
  onChangePsych: (next: PsychologyEntry[]) => void;
  trades: TradeRecord[];
  language: Language;
}

type InnerTab = 'checklist' | 'plan' | 'psych';

export function ChecklistPlanWidget({
  checklist,
  onChangeChecklist,
  plan,
  onChangePlan,
  psych,
  onChangePsych,
  trades,
  language,
}: ChecklistPlanWidgetProps) {
  const t = getTranslator(language);
  const [tab, setTab] = useState<InnerTab>('checklist');
  const [newCheck, setNewCheck] = useState('');
  const [moodNote, setMoodNote] = useState('');

  const today = getLocalIsoDate();
  const checkedCount = checklist.filter((i) => i.checked).length;
  const allReady = checklist.length > 0 && checkedCount === checklist.length;
  const todayMood = psych.find((p) => p.date === today);

  const moodChartData = useMemo(() => {
    const pnlByDate = new Map<string, number>();
    for (const tr of trades) {
      const k = tr.date.slice(0, 10);
      pnlByDate.set(k, (pnlByDate.get(k) ?? 0) + calculateTradePnl(tr));
    }
    const grouped: Record<number, number[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const entry of psych) {
      const dayPnl = pnlByDate.get(entry.date);
      if (dayPnl !== undefined) grouped[entry.mood].push(dayPnl);
    }
    return ([1, 2, 3, 4, 5] as const).map((m) => {
      const arr = grouped[m];
      const avg = arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
      return { label: `Mood ${m}`, value: avg };
    });
  }, [psych, trades]);

  const setMood = (m: 1 | 2 | 3 | 4 | 5) => {
    const rest = psych.filter((p) => p.date !== today);
    onChangePsych([
      ...rest,
      { id: `psy-${today}`, date: today, mood: m, note: moodNote.trim() },
    ]);
    setMoodNote('');
  };

  return (
    <GlassCard
      title={t('widgetChecklistPlan')}
      actions={
        <Tabs<InnerTab>
          value={tab}
          onChange={setTab}
          options={[
            { id: 'checklist', label: t('tabChecklist') },
            { id: 'plan', label: t('tabPlan') },
            { id: 'psych', label: t('tabPsych') },
          ]}
        />
      }
    >
      {tab === 'checklist' && (
        <div className="list-stack" style={{ gap: 8 }}>
          <div className={allReady ? 'profit-text' : 'muted-text'} style={{ fontSize: 12.5, fontWeight: 500 }}>
            {allReady
              ? t('allChecked')
              : `${checklist.length - checkedCount} ${t('remainingChecks')}`}
          </div>

          <div className="row-gap">
            <input
              className="input input--sm"
              placeholder="Add pre-trade check..."
              value={newCheck}
              onChange={(e) => setNewCheck(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newCheck.trim()) {
                  onChangeChecklist([
                    ...checklist,
                    { id: `cl-${Date.now()}`, text: newCheck.trim(), checked: false },
                  ]);
                  setNewCheck('');
                }
              }}
            />
            <IconButton
              label="Add item"
              size="sm"
              bordered
              onClick={() => {
                if (!newCheck.trim()) return;
                onChangeChecklist([
                  ...checklist,
                  { id: `cl-${Date.now()}`, text: newCheck.trim(), checked: false },
                ]);
                setNewCheck('');
              }}
            >
              <Plus size={14} />
            </IconButton>
          </div>

          <div className="list-stack" style={{ gap: 5, maxHeight: 190, overflowY: 'auto' }}>
            {checklist.map((item) => (
              <div key={item.id} className={`task-row ${item.checked ? 'task-row--done' : ''}`}>
                <button
                  type="button"
                  aria-label={`Toggle ${item.text}`}
                  onClick={() =>
                    onChangeChecklist(
                      checklist.map((c) => (c.id === item.id ? { ...c, checked: !c.checked } : c))
                    )
                  }
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 6,
                    border: item.checked ? '1px solid var(--accent-strong)' : '1px solid rgba(31,45,39,0.28)',
                    background: item.checked ? 'var(--accent)' : 'rgba(255,255,255,0.6)',
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                    padding: 0,
                  }}
                >
                  {item.checked && <Check size={12} />}
                </button>
                <span className="task-title">{item.text}</span>
                <IconButton
                  label={t('delete')}
                  size="sm"
                  onClick={() => onChangeChecklist(checklist.filter((c) => c.id !== item.id))}
                >
                  <Trash2 size={12} />
                </IconButton>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'plan' && (
        <div className="list-stack" style={{ gap: 10 }}>
          <label className="field">
            <span className="field__label">{t('ruleOfDayLabel')}</span>
            <input
              className="input input--sm"
              value={plan.ruleOfDay}
              onChange={(e) => onChangePlan({ ...plan, date: today, ruleOfDay: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="field__label">{t('watchedPairsLabel')}</span>
            <input
              className="input input--sm"
              value={plan.watchedPairs}
              onChange={(e) => onChangePlan({ ...plan, date: today, watchedPairs: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="field__label">{t('goalsLabel')}</span>
            <textarea
              className="textarea"
              style={{ minHeight: 68 }}
              value={plan.goals}
              onChange={(e) => onChangePlan({ ...plan, date: today, goals: e.target.value })}
              placeholder="A+ setups only, protect morning gains..."
            />
          </label>
        </div>
      )}

      {tab === 'psych' && (
        <div className="list-stack" style={{ gap: 10 }}>
          <span className="muted-text">{t('moodPrompt')}</span>
          <div className="row-gap">
            {([1, 2, 3, 4, 5] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={`mood-btn tabular ${todayMood?.mood === m ? 'mood-btn--active' : ''}`}
                onClick={() => setMood(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <input
            className="input input--sm"
            placeholder="Brief note on mindset..."
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
          />
          <div className="soft-text">Avg PnL correlation by mood (1–5)</div>
          <LineChart points={moodChartData} height={110} positive={true} valueFormatter={(v) => v.toFixed(0)} />
        </div>
      )}
    </GlassCard>
  );
}
