import { useEffect, useMemo, useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import { Modal } from '../components/Modal';
import { Sparkline } from '../components/Sparkline';
import { subscribeBinanceStream } from '../services/binance';
import { fetchQuoteBySource } from '../services/marketdata';
import { fireLocalNotification } from '../lib/storage';
import type {
  ApiKeys,
  AssetSource,
  Language,
  PriceAlert,
  QuoteSnapshot,
  WatchlistSymbol,
} from '../types/models';
import { getTranslator } from '../i18n';

interface WatchlistWidgetProps {
  symbols: WatchlistSymbol[];
  onChangeSymbols: (next: WatchlistSymbol[]) => void;
  apiKeys: ApiKeys;
  alerts: PriceAlert[];
  onChangeAlerts: (next: PriceAlert[]) => void;
  language: Language;
  masked: boolean;
  onNotify: (title: string, message: string) => void;
}

export function WatchlistWidget({
  symbols,
  onChangeSymbols,
  apiKeys,
  alerts,
  onChangeAlerts,
  language,
  masked,
  onNotify,
}: WatchlistWidgetProps) {
  const t = getTranslator(language);
  const [quotes, setQuotes] = useState<Record<string, QuoteSnapshot>>({});
  const [error, setError] = useState<string | null>(null);
  const [wsLive, setWsLive] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [newSym, setNewSym] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newSource, setNewSource] = useState<AssetSource>('binance');

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertSym, setAlertSym] = useState('BTCUSDT');
  const [alertCond, setAlertCond] = useState<'above' | 'below'>('above');
  const [alertPrice, setAlertPrice] = useState('');

  const binanceSymbols = useMemo(
    () => symbols.filter((s) => s.source === 'binance').map((s) => s.symbol),
    [symbols]
  );

  const hasNonCryptoWithoutKey = useMemo(
    () =>
      symbols.some(
        (s) =>
          (s.source === 'twelvedata' && !apiKeys.twelveData.trim()) ||
          (s.source === 'finnhub' && !apiKeys.finnhub.trim())
      ),
    [symbols, apiKeys]
  );

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setError(null);
      const next: Record<string, QuoteSnapshot> = {};
      for (const s of symbols) {
        try {
          const snap = await fetchQuoteBySource(s, apiKeys);
          if (snap && active) next[s.symbol.toUpperCase()] = snap;
        } catch (err) {
          if (active && err instanceof Error) setError(err.message);
        }
      }
      if (active && Object.keys(next).length > 0) {
        setQuotes((prev) => ({ ...prev, ...next }));
      }
    };
    loadAll();
    const pollId = window.setInterval(loadAll, 60000);
    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, [symbols, apiKeys]);

  // Live Binance WebSocket with per-symbol throttling & reconnect
  useEffect(() => {
    if (binanceSymbols.length === 0) return;
    const cleanup = subscribeBinanceStream(binanceSymbols, {
      onStatus: setWsLive,
      onTick: (sym, price, changePercent) => {
        setQuotes((prev) => {
          const existing = prev[sym];
          const dir: 'up' | 'down' | 'flat' =
            !existing || existing.price === price
              ? 'flat'
              : price > existing.price
                ? 'up'
                : 'down';
          const spark = existing ? [...existing.sparkline.slice(-23), price] : [price, price];
          return {
            ...prev,
            [sym]: {
              symbol: sym,
              price,
              changePercent,
              sparkline: spark,
              updatedAt: Date.now(),
              direction: dir,
            },
          };
        });
      },
    });
    return cleanup;
  }, [binanceSymbols]);

  // Client-side immediate trigger for active alerts while tab is open
  useEffect(() => {
    const activeAlerts = alerts.filter((a) => a.active);
    if (activeAlerts.length === 0) return;
    let changed = false;
    const next = alerts.map((a) => {
      if (!a.active) return a;
      const q = quotes[a.symbol.toUpperCase()];
      if (!q) return a;
      const hit =
        (a.condition === 'above' && q.price >= a.targetPrice) ||
        (a.condition === 'below' && q.price <= a.targetPrice);
      if (hit) {
        changed = true;
        const msg = `${a.symbol} hit ${q.price} (${a.condition} ${a.targetPrice})`;
        onNotify(t('priceAlerts'), msg);
        fireLocalNotification(`Mint Breeze — ${a.symbol}`, msg);
        return { ...a, active: false, triggeredAt: Date.now() };
      }
      return a;
    });
    if (changed) onChangeAlerts(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quotes]);

  const addSymbol = () => {
    const clean = newSym.trim().toUpperCase();
    if (!clean) return;
    const dec = clean.includes('JPY') ? 3 : clean.includes('/') && !clean.includes('XAU') ? 5 : 2;
    onChangeSymbols([
      ...symbols,
      {
        id: `wl-${Date.now()}`,
        symbol: clean,
        label: newLabel.trim() || clean,
        source: newSource,
        decimals: dec,
      },
    ]);
    setNewSym('');
    setNewLabel('');
    setAddOpen(false);
  };

  const addPriceAlert = () => {
    const priceNum = Number(alertPrice);
    if (!alertSym.trim() || !Number.isFinite(priceNum) || priceNum <= 0) return;
    const matched = symbols.find((s) => s.symbol.toUpperCase() === alertSym.toUpperCase());
    onChangeAlerts([
      ...alerts,
      {
        id: `pa-${Date.now()}`,
        symbol: alertSym.toUpperCase(),
        source: matched?.source ?? 'binance',
        condition: alertCond,
        targetPrice: priceNum,
        active: true,
        createdAt: Date.now(),
      },
    ]);
    setAlertPrice('');
    onNotify(t('priceAlerts'), `Alert set: ${alertSym.toUpperCase()} ${alertCond} ${priceNum}`);
  };

  return (
    <GlassCard
      title={t('widgetWatchlist')}
      actions={
        <>
          <span className="soft-text" style={{ fontSize: 11 }}>
            {wsLive ? 'Live' : 'REST'}
          </span>
          <IconButton label={t('priceAlerts')} size="sm" onClick={() => setAlertOpen(true)}>
            <Bell size={14} />
          </IconButton>
          <IconButton label={t('addSymbol')} size="sm" onClick={() => setAddOpen(true)}>
            <Plus size={15} />
          </IconButton>
        </>
      }
    >
      {error && <div className="warning-banner" style={{ marginBottom: 8 }}>{error}</div>}

      {hasNonCryptoWithoutKey && (
        <div className="warning-banner" style={{ marginBottom: 8 }}>
          {t('noKeyHint')}
        </div>
      )}

      {symbols.length === 0 ? (
        <div className="empty-state">
          <span>{t('noKeyHint')}</span>
          <button type="button" className="btn btn--sm" onClick={() => setAddOpen(true)}>
            <Plus size={13} />
            {t('addSymbol')}
          </button>
        </div>
      ) : (
        <div className={`watchlist-rows ${masked ? 'focus-masked' : ''}`}>
          {symbols.map((s) => {
            const q = quotes[s.symbol.toUpperCase()];
            const pos = (q?.changePercent ?? 0) >= 0;
            const flashClass =
              q?.direction === 'up' ? 'tick-up' : q?.direction === 'down' ? 'tick-down' : '';
            const missingKey =
              (s.source === 'twelvedata' && !apiKeys.twelveData.trim()) ||
              (s.source === 'finnhub' && !apiKeys.finnhub.trim());

            return (
              <div key={s.id} className={`watchlist-row ${flashClass}`}>
                <div style={{ minWidth: 0 }}>
                  <div className="watchlist-sym">{s.label}</div>
                  <div className="watchlist-src">
                    {s.source === 'binance' ? 'Binance' : s.source === 'twelvedata' ? 'Twelve Data' : 'Finnhub'}
                  </div>
                </div>

                <Sparkline values={q?.sparkline ?? []} positive={pos} />

                <div className="watchlist-price-col tabular">
                  {missingKey ? (
                    <span className="soft-text">Key needed</span>
                  ) : q ? (
                    <>
                      <div className="watchlist-price">
                        {q.price.toLocaleString('en-US', {
                          minimumFractionDigits: s.decimals,
                          maximumFractionDigits: s.decimals,
                        })}
                      </div>
                      <div className={`watchlist-chg ${pos ? 'profit-text' : 'loss-text'}`}>
                        {pos ? '+' : ''}
                        {q.changePercent.toFixed(2)}%
                      </div>
                    </>
                  ) : (
                    <span className="soft-text">—</span>
                  )}
                </div>

                <IconButton
                  label={t('delete')}
                  size="sm"
                  onClick={() => onChangeSymbols(symbols.filter((item) => item.id !== s.id))}
                >
                  <Trash2 size={13} />
                </IconButton>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={addOpen}
        title={t('addSymbol')}
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setAddOpen(false)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn btn--primary" onClick={addSymbol}>
              {t('save')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field__label">Source</span>
          <select
            className="select"
            value={newSource}
            onChange={(e) => setNewSource(e.target.value as AssetSource)}
          >
            <option value="binance">Binance (Crypto, free live)</option>
            <option value="twelvedata">Twelve Data (Forex / Gold / Stocks — key required)</option>
            <option value="finnhub">Finnhub (Stocks / Forex — key required)</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">Symbol</span>
          <input
            className="input"
            value={newSym}
            onChange={(e) => setNewSym(e.target.value)}
            placeholder={t('symbolPlaceholder')}
          />
        </label>
        <label className="field">
          <span className="field__label">Display label (optional)</span>
          <input
            className="input"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="BTC / USDT"
          />
        </label>
      </Modal>

      <Modal
        open={alertOpen}
        title={t('priceAlerts')}
        onClose={() => setAlertOpen(false)}
      >
        <div className="form-grid-3">
          <label className="field">
            <span className="field__label">Symbol</span>
            <input className="input input--sm" value={alertSym} onChange={(e) => setAlertSym(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Condition</span>
            <select
              className="select select--sm"
              value={alertCond}
              onChange={(e) => setAlertCond(e.target.value as 'above' | 'below')}
            >
              <option value="above">Above</option>
              <option value="below">Below</option>
            </select>
          </label>
          <label className="field">
            <span className="field__label">Target</span>
            <input
              type="number"
              className="input input--sm tabular"
              value={alertPrice}
              onChange={(e) => setAlertPrice(e.target.value)}
            />
          </label>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={addPriceAlert}>
          {t('addAlert')}
        </button>

        <hr className="divider-line" />

        {alerts.length === 0 ? (
          <div className="soft-text">No alerts configured yet.</div>
        ) : (
          <div className="list-stack" style={{ gap: 6 }}>
            {alerts.map((a) => (
              <div key={a.id} className="row-between" style={{ fontSize: 12.5 }}>
                <span className="tabular">
                  <strong>{a.symbol}</strong> {a.condition} {a.targetPrice}{' '}
                  <span className="soft-text">· {a.active ? 'Active' : 'Triggered'}</span>
                </span>
                <IconButton
                  label={t('delete')}
                  size="sm"
                  onClick={() => onChangeAlerts(alerts.filter((x) => x.id !== a.id))}
                >
                  <Trash2 size={12} />
                </IconButton>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </GlassCard>
  );
}
