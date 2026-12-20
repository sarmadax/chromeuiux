import { GlassCard } from '../components/GlassCard';
import { calculateTradePnl, formatMoney } from '../lib/trading';
import { getLocalIsoDate } from '../lib/defaults';
import type { Language, RiskDefaults, TradeRecord } from '../types/models';
import { getTranslator } from '../i18n';

interface RiskGuardWidgetProps {
  trades: TradeRecord[];
  defaults: RiskDefaults;
  language: Language;
  masked: boolean;
}

export function RiskGuardWidget({ trades, defaults, language, masked }: RiskGuardWidgetProps) {
  const t = getTranslator(language);
  const today = getLocalIsoDate();
  const todayTrades = trades.filter((tr) => tr.date.slice(0, 10) === today);
  const todayPnl = todayTrades.reduce((acc, tr) => acc + calculateTradePnl(tr), 0);

  const lossUsed = todayPnl < 0 ? Math.abs(todayPnl) : 0;
  const lossPct = defaults.maxDailyLoss > 0 ? Math.min(100, (lossUsed / defaults.maxDailyLoss) * 100) : 0;
  const tradesPct =
    defaults.maxDailyTrades > 0
      ? Math.min(100, (todayTrades.length / defaults.maxDailyTrades) * 100)
      : 0;

  const exceededLoss = lossUsed >= defaults.maxDailyLoss && defaults.maxDailyLoss > 0;
  const exceededTrades = todayTrades.length >= defaults.maxDailyTrades && defaults.maxDailyTrades > 0;
  const isWarning = exceededLoss || exceededTrades;

  return (
    <GlassCard
      title={t('widgetRiskGuard')}
      tone={isWarning ? 'warning' : 'default'}
      actions={
        <span className={`tabular ${todayPnl >= 0 ? 'profit-text' : 'loss-text'} ${masked ? 'focus-masked' : ''}`} style={{ fontSize: 13, fontWeight: 600 }}>
          {todayPnl >= 0 ? '+' : ''}
          {formatMoney(todayPnl, defaults.currency)}
        </span>
      }
    >
      <div className={`list-stack ${masked ? 'focus-masked' : ''}`} style={{ gap: 14 }}>
        <div className="list-stack" style={{ gap: 6 }}>
          <div className="row-between" style={{ fontSize: 12.5 }}>
            <span className="muted-text">{t('dailyLossLabel')}</span>
            <span className="tabular">
              {formatMoney(lossUsed, defaults.currency)} / {formatMoney(defaults.maxDailyLoss, defaults.currency)}
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${exceededLoss ? 'progress-fill--warning' : lossPct > 70 ? 'progress-fill--warning' : ''}`}
              style={{ width: `${lossPct}%` }}
            />
          </div>
        </div>

        <div className="list-stack" style={{ gap: 6 }}>
          <div className="row-between" style={{ fontSize: 12.5 }}>
            <span className="muted-text">{t('dailyTradesLabel')}</span>
            <span className="tabular">
              {todayTrades.length} / {defaults.maxDailyTrades}
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${exceededTrades ? 'progress-fill--warning' : ''}`}
              style={{ width: `${tradesPct}%` }}
            />
          </div>
        </div>

        <div className={isWarning ? 'warning-banner' : 'muted-text'}>
          {isWarning ? t('riskGuardWarn') : t('riskGuardOk')}
        </div>
      </div>
    </GlassCard>
  );
}
