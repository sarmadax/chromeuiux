import { useMemo, useState } from 'react';
import { GlassCard } from '../components/GlassCard';
import { Tabs } from '../components/Tabs';
import {
  calculatePipValue,
  calculatePositionSize,
  formatMoney,
  type InstrumentType,
} from '../lib/trading';
import type { Language, RiskDefaults } from '../types/models';
import { getTranslator } from '../i18n';

interface CalculatorWidgetProps {
  defaults: RiskDefaults;
  language: Language;
}

type CalcTab = 'position' | 'pip' | 'convert';

export function CalculatorWidget({ defaults, language }: CalculatorWidgetProps) {
  const t = getTranslator(language);
  const [tab, setTab] = useState<CalcTab>('position');

  // Position Size
  const [balance, setBalance] = useState(String(defaults.accountBalance));
  const [riskPct, setRiskPct] = useState(String(defaults.riskPercent));
  const [entry, setEntry] = useState('1.0850');
  const [stop, setStop] = useState('1.0820');
  const [target, setTarget] = useState('1.0925');
  const [instrument, setInstrument] = useState<InstrumentType>('forex');

  // Pip Value
  const [pipPair, setPipPair] = useState('EURUSD');
  const [pipLots, setPipLots] = useState('1.0');
  const [pipPrice, setPipPrice] = useState('1.0850');

  // Converter
  const [convAmt, setConvAmt] = useState('1000');
  const [convRate, setConvRate] = useState('1.0850');
  const [convFrom, setConvFrom] = useState('EUR');
  const [convTo, setConvTo] = useState('USD');

  const posResult = useMemo(
    () =>
      calculatePositionSize({
        balance: Number(balance) || 0,
        riskPercent: Number(riskPct) || 0,
        entry: Number(entry) || 0,
        stopLoss: Number(stop) || 0,
        takeProfit: Number(target) || undefined,
        instrument,
      }),
    [balance, riskPct, entry, stop, target, instrument]
  );

  const pipResult = useMemo(
    () => calculatePipValue(pipPair, Number(pipLots) || 0, Number(pipPrice) || 1),
    [pipPair, pipLots, pipPrice]
  );

  const converted = (Number(convAmt) || 0) * (Number(convRate) || 0);

  return (
    <GlassCard
      title={t('widgetCalculator')}
      actions={
        <Tabs<CalcTab>
          value={tab}
          onChange={setTab}
          options={[
            { id: 'position', label: t('tabPosition') },
            { id: 'pip', label: t('tabPip') },
            { id: 'convert', label: t('tabConvert') },
          ]}
        />
      }
    >
      {tab === 'position' && (
        <div className="list-stack" style={{ gap: 12 }}>
          <div className="form-grid-3">
            <label className="field">
              <span className="field__label">{t('balance')}</span>
              <input type="number" className="input input--sm tabular" value={balance} onChange={(e) => setBalance(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">{t('riskPct')}</span>
              <input type="number" step="0.1" className="input input--sm tabular" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">{t('instrument')}</span>
              <select
                className="select select--sm"
                value={instrument}
                onChange={(e) => setInstrument(e.target.value as InstrumentType)}
              >
                <option value="forex">Forex</option>
                <option value="gold">Gold (XAU)</option>
                <option value="crypto">Crypto</option>
                <option value="stock">Stocks</option>
              </select>
            </label>
          </div>

          <div className="form-grid-3">
            <label className="field">
              <span className="field__label">{t('entry')}</span>
              <input type="number" step="any" className="input input--sm tabular" value={entry} onChange={(e) => setEntry(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">{t('stopLoss')}</span>
              <input type="number" step="any" className="input input--sm tabular" value={stop} onChange={(e) => setStop(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">{t('takeProfit')}</span>
              <input type="number" step="any" className="input input--sm tabular" value={target} onChange={(e) => setTarget(e.target.value)} />
            </label>
          </div>

          <div className="stat-strip">
            <div className="stat-cell">
              <span className="stat-label">{instrument === 'forex' || instrument === 'gold' ? t('lots') : t('units')}</span>
              <span className="stat-value tabular">
                {posResult.lots.toFixed(instrument === 'forex' || instrument === 'gold' ? 2 : 4)}
              </span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">{t('riskAmt')}</span>
              <span className="stat-value tabular loss-text">
                {formatMoney(posResult.riskAmount, defaults.currency)}
              </span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">{t('rewardAmt')}</span>
              <span className="stat-value tabular profit-text">
                {posResult.rewardAmount !== null
                  ? formatMoney(posResult.rewardAmount, defaults.currency)
                  : '—'}
              </span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">{t('rrRatio')}</span>
              <span className="stat-value tabular">
                {posResult.riskRewardRatio !== null
                  ? `1 : ${posResult.riskRewardRatio.toFixed(2)}`
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === 'pip' && (
        <div className="list-stack" style={{ gap: 12 }}>
          <div className="form-grid-3">
            <label className="field">
              <span className="field__label">Pair</span>
              <input className="input input--sm" value={pipPair} onChange={(e) => setPipPair(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">{t('lots')}</span>
              <input type="number" step="0.01" className="input input--sm tabular" value={pipLots} onChange={(e) => setPipLots(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Price</span>
              <input type="number" step="any" className="input input--sm tabular" value={pipPrice} onChange={(e) => setPipPrice(e.target.value)} />
            </label>
          </div>
          <div className="stat-strip">
            <div className="stat-cell">
              <span className="stat-label">Pip size</span>
              <span className="stat-value tabular">{pipResult.pipSize}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Pip value</span>
              <span className="stat-value tabular profit-text">
                {formatMoney(pipResult.pipValue, defaults.currency)}
              </span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">{t('units')}</span>
              <span className="stat-value tabular">{pipResult.units.toLocaleString('en-US')}</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'convert' && (
        <div className="list-stack" style={{ gap: 12 }}>
          <div className="form-grid-2">
            <label className="field">
              <span className="field__label">Amount</span>
              <input type="number" step="any" className="input input--sm tabular" value={convAmt} onChange={(e) => setConvAmt(e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Exchange rate</span>
              <input type="number" step="any" className="input input--sm tabular" value={convRate} onChange={(e) => setConvRate(e.target.value)} />
            </label>
          </div>
          <div className="form-grid-2">
            <label className="field">
              <span className="field__label">From</span>
              <input className="input input--sm" value={convFrom} onChange={(e) => setConvFrom(e.target.value.toUpperCase())} />
            </label>
            <label className="field">
              <span className="field__label">To</span>
              <input className="input input--sm" value={convTo} onChange={(e) => setConvTo(e.target.value.toUpperCase())} />
            </label>
          </div>
          <div className="stat-strip">
            <div className="stat-cell">
              <span className="stat-label">{convFrom} → {convTo}</span>
              <span className="stat-value tabular">
                {converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {convTo}
              </span>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
}
