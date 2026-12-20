import { useMemo, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { Gauge } from '../components/Gauge';
import { Heatmap } from '../components/Heatmap';
import { IconButton } from '../components/IconButton';
import { LineChart } from '../components/LineChart';
import { Modal } from '../components/Modal';
import { Tabs } from '../components/Tabs';
import {
  calculateJournalStats,
  calculateTradePnl,
  calculateTradeR,
  formatMoney,
  parseTradesCsv,
  tradesToCsv,
} from '../lib/trading';
import { deleteImage, fileToDataUrl, getImage, saveImage } from '../lib/idb';
import type { Language, RiskDefaults, TradeRecord } from '../types/models';
import { getTranslator } from '../i18n';

interface TradeJournalWidgetProps {
  trades: TradeRecord[];
  onChange: (next: TradeRecord[]) => void;
  defaults: RiskDefaults;
  language: Language;
  masked: boolean;
  openAddSignal: number;
  onNotify: (title: string, message: string) => void;
}

type RangeKey = 'days' | 'weeks' | 'months' | 'all';

function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function TradeJournalWidget({
  trades,
  onChange,
  defaults,
  language,
  masked,
  openAddSignal,
  onNotify,
}: TradeJournalWidgetProps) {
  const t = getTranslator(language);
  const [range, setRange] = useState<RangeKey>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  // Form state
  const [symbol, setSymbol] = useState('EURUSD');
  const [side, setSide] = useState<'long' | 'short'>('long');
  const [entry, setEntry] = useState('');
  const [exit, setExit] = useState('');
  const [size, setSize] = useState('10000');
  const [fees, setFees] = useState('0');
  const [riskAmount, setRiskAmount] = useState(String((defaults.accountBalance * defaults.riskPercent) / 100));
  const [date, setDate] = useState(() => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [followedPlan, setFollowedPlan] = useState(true);
  const [screenshotId, setScreenshotId] = useState<string | undefined>(undefined);
  const [lastSignal, setLastSignal] = useState(openAddSignal);

  if (openAddSignal !== lastSignal) {
    setLastSignal(openAddSignal);
    setEditingId(null);
    setModalOpen(true);
  }

  const stats = useMemo(
    () => calculateJournalStats(trades, defaults.accountBalance),
    [trades, defaults.accountBalance]
  );

  const equityPoints = useMemo(() => {
    const curve = stats.equityCurve;
    if (curve.length === 0) return [];
    const now = Date.now();
    const cutoffMs =
      range === 'days'
        ? now - 7 * 86400_000
        : range === 'weeks'
          ? now - 30 * 86400_000
          : range === 'months'
            ? now - 180 * 86400_000
            : 0;
    const filtered = curve.filter((pt) => new Date(pt.date).getTime() >= cutoffMs);
    const list = filtered.length >= 2 ? filtered : curve;
    return [
      { label: 'Start', value: defaults.accountBalance },
      ...list.map((p) => ({ label: p.date.slice(5, 10), value: p.equity })),
    ];
  }, [stats.equityCurve, range, defaults.accountBalance]);

  const openAdd = () => {
    setEditingId(null);
    setSymbol('EURUSD');
    setSide('long');
    setEntry('');
    setExit('');
    setSize('10000');
    setFees('0');
    setRiskAmount(String(Math.round((defaults.accountBalance * defaults.riskPercent) / 100)));
    setTags('');
    setNotes('');
    setFollowedPlan(true);
    setScreenshotId(undefined);
    setModalOpen(true);
  };

  const openEdit = (tr: TradeRecord) => {
    setEditingId(tr.id);
    setSymbol(tr.symbol);
    setSide(tr.side);
    setEntry(String(tr.entry));
    setExit(String(tr.exit));
    setSize(String(tr.size));
    setFees(String(tr.fees));
    setRiskAmount(String(tr.riskAmount));
    const d = new Date(tr.date);
    setDate(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
    setTags(tr.tags.join(', '));
    setNotes(tr.notes);
    setFollowedPlan(tr.followedPlan);
    setScreenshotId(tr.screenshotId);
    setModalOpen(true);
  };

  const handleSave = () => {
    const e = Number(entry);
    const x = Number(exit);
    const sz = Number(size);
    if (!symbol.trim() || !Number.isFinite(e) || !Number.isFinite(x) || !Number.isFinite(sz) || sz <= 0) {
      return;
    }
    const record: TradeRecord = {
      id: editingId ?? `tr-${Date.now()}`,
      symbol: symbol.trim().toUpperCase(),
      side,
      entry: e,
      exit: x,
      size: sz,
      fees: Number(fees) || 0,
      riskAmount: Number(riskAmount) || 0,
      date: new Date(date).toISOString(),
      notes: notes.trim(),
      tags: tags.split(',').map((s) => s.trim()).filter(Boolean),
      followedPlan,
      screenshotId,
    };
    if (editingId) {
      onChange(trades.map((tr) => (tr.id === editingId ? record : tr)));
    } else {
      onChange([record, ...trades]);
    }
    setModalOpen(false);
  };

  const handleAttachImage = async (file: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file, 1400);
      const key = `trade-img-${Date.now()}`;
      await saveImage(key, dataUrl);
      setScreenshotId(key);
      onNotify(t('widgetJournal'), 'Chart screenshot attached locally.');
    } catch {
      onNotify(t('widgetJournal'), 'Could not store screenshot.');
    }
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    try {
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text) as unknown;
        if (Array.isArray(parsed)) {
          onChange([...(parsed as TradeRecord[]), ...trades]);
          onNotify(t('widgetJournal'), `Imported ${parsed.length} trades.`);
        }
      } else {
        const parsed = parseTradesCsv(text);
        onChange([...parsed, ...trades]);
        onNotify(t('widgetJournal'), `Imported ${parsed.length} trades from CSV.`);
      }
    } catch {
      onNotify(t('widgetJournal'), 'Import failed — invalid file format.');
    }
  };

  return (
    <GlassCard
      title={t('widgetJournal')}
      actions={
        <>
          <Tabs<RangeKey>
            value={range}
            onChange={setRange}
            options={[
              { id: 'days', label: t('rangeDays') },
              { id: 'weeks', label: t('rangeWeeks') },
              { id: 'months', label: t('rangeMonths') },
              { id: 'all', label: t('rangeAll') },
            ]}
          />
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => downloadText('mint-breeze-trades.csv', tradesToCsv(trades), 'text/csv')}
          >
            <Download size={13} />
            {t('exportCsv')}
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() =>
              downloadText('mint-breeze-trades.json', JSON.stringify(trades, null, 2), 'application/json')
            }
          >
            {t('exportJson')}
          </button>
          <button type="button" className="btn btn--sm" onClick={() => importRef.current?.click()}>
            <Upload size={13} />
            {t('importData')}
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".csv,.json"
            style={{ display: 'none' }}
            onChange={(e) => handleImportFile(e.target.files?.[0] ?? null)}
          />
          <button type="button" className="btn btn--primary btn--sm" onClick={openAdd}>
            <Plus size={13} />
            {t('addTrade')}
          </button>
        </>
      }
    >
      {trades.length === 0 ? (
        <div className="empty-state" style={{ padding: '28px 16px' }}>
          <span>{t('noTrades')}</span>
          <button type="button" className="btn btn--primary btn--sm" onClick={openAdd}>
            <Plus size={13} />
            {t('addTrade')}
          </button>
        </div>
      ) : (
        <div className={`list-stack ${masked ? 'focus-masked' : ''}`} style={{ gap: 16 }}>
          {/* Stats Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <Gauge
              value={stats.disciplineScore}
              size={78}
              strokeWidth={6}
              label={`${Math.round(stats.disciplineScore)}%`}
              sublabel={t('discipline')}
            />
            <div className="stat-strip" style={{ flex: 1, border: 0, padding: 0 }}>
              <div className="stat-cell">
                <span className="stat-label">{t('winRate')}</span>
                <span className="stat-value tabular">{stats.winRate.toFixed(1)}%</span>
              </div>
              <div className="stat-cell">
                <span className="stat-label">{t('expectancyR')}</span>
                <span className={`stat-value tabular ${stats.expectancyR >= 0 ? 'profit-text' : 'loss-text'}`}>
                  {stats.expectancyR >= 0 ? '+' : ''}
                  {stats.expectancyR.toFixed(2)}R
                </span>
              </div>
              <div className="stat-cell">
                <span className="stat-label">{t('profitFactor')}</span>
                <span className="stat-value tabular">{stats.profitFactor.toFixed(2)}</span>
              </div>
              <div className="stat-cell">
                <span className="stat-label">{t('avgWin')} / {t('avgLoss')}</span>
                <span className="tabular" style={{ fontSize: 13.5, fontWeight: 600 }}>
                  <span className="profit-text">{formatMoney(stats.avgWin, defaults.currency, 0)}</span>
                  <span className="meta-sep"> / </span>
                  <span className="loss-text">{formatMoney(stats.avgLoss, defaults.currency, 0)}</span>
                </span>
              </div>
              <div className="stat-cell">
                <span className="stat-label">{t('maxDrawdown')}</span>
                <span className="stat-value tabular loss-text">
                  {formatMoney(stats.maxDrawdown, defaults.currency, 0)}
                </span>
              </div>
              <div className="stat-cell">
                <span className="stat-label">{t('bestDay')} / {t('worstDay')}</span>
                <span className="tabular" style={{ fontSize: 13, fontWeight: 500 }}>
                  <span className="profit-text">
                    {stats.bestDay ? formatMoney(stats.bestDay.pnl, defaults.currency, 0) : '—'}
                  </span>
                  <span className="meta-sep"> / </span>
                  <span className="loss-text">
                    {stats.worstDay ? formatMoney(stats.worstDay.pnl, defaults.currency, 0) : '—'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Equity Curve & Heatmap */}
          <div className="form-grid-2" style={{ gap: 18, alignItems: 'start' }}>
            <div>
              <div className="soft-text" style={{ marginBottom: 6 }}>Equity curve</div>
              <LineChart
                points={equityPoints}
                height={145}
                positive={stats.netPnl >= 0}
                valueFormatter={(v) => formatMoney(v, defaults.currency, 0)}
              />
            </div>
            <div>
              <div className="soft-text" style={{ marginBottom: 6 }}>30-day PnL heatmap</div>
              <Heatmap dailyPnl={stats.dailyPnl} currency={defaults.currency} days={30} />
            </div>
          </div>

          {/* Trades Table */}
          <div className="table-scroll">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Symbol</th>
                  <th>Side</th>
                  <th className="num">Entry</th>
                  <th className="num">Exit</th>
                  <th className="num">Size</th>
                  <th className="num">PnL</th>
                  <th className="num">R</th>
                  <th>Tags</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...trades]
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 15)
                  .map((tr) => {
                    const pnl = calculateTradePnl(tr);
                    const r = calculateTradeR(tr);
                    return (
                      <tr key={tr.id}>
                        <td className="tabular soft-text">{tr.date.slice(0, 10)}</td>
                        <td style={{ fontWeight: 600 }}>{tr.symbol}</td>
                        <td className={tr.side === 'long' ? 'profit-text' : 'loss-text'}>
                          {tr.side === 'long' ? 'Long' : 'Short'}
                        </td>
                        <td className="num tabular">{tr.entry}</td>
                        <td className="num tabular">{tr.exit}</td>
                        <td className="num tabular">{tr.size}</td>
                        <td className={`num tabular ${pnl >= 0 ? 'profit-text' : 'loss-text'}`} style={{ fontWeight: 600 }}>
                          {pnl >= 0 ? '+' : ''}
                          {formatMoney(pnl, defaults.currency)}
                        </td>
                        <td className="num tabular">{tr.riskAmount > 0 ? `${r >= 0 ? '+' : ''}${r.toFixed(2)}R` : '—'}</td>
                        <td className="soft-text">{tr.tags.join(' · ') || '—'}</td>
                        <td className="num">
                          <div className="row-gap" style={{ justifyContent: 'flex-end', gap: 2 }}>
                            {tr.screenshotId && (
                              <IconButton
                                label="View chart"
                                size="sm"
                                onClick={async () => {
                                  const img = await getImage(tr.screenshotId!);
                                  if (img) setPreviewUrl(img);
                                }}
                              >
                                <ImageIcon size={13} />
                              </IconButton>
                            )}
                            <IconButton label="Edit" size="sm" onClick={() => openEdit(tr)}>
                              <Pencil size={13} />
                            </IconButton>
                            <IconButton
                              label={t('delete')}
                              size="sm"
                              onClick={async () => {
                                if (tr.screenshotId) await deleteImage(tr.screenshotId).catch(() => undefined);
                                onChange(trades.filter((x) => x.id !== tr.id));
                              }}
                            >
                              <Trash2 size={13} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit trade' : t('addTrade')}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setModalOpen(false)}>
              {t('cancel')}
            </button>
            <button type="button" className="btn btn--primary" onClick={handleSave}>
              {t('save')}
            </button>
          </>
        }
      >
        <div className="form-grid-3">
          <label className="field">
            <span className="field__label">Symbol</span>
            <input className="input" value={symbol} onChange={(e) => setSymbol(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Side</span>
            <select className="select" value={side} onChange={(e) => setSide(e.target.value as 'long' | 'short')}>
              <option value="long">Long</option>
              <option value="short">Short</option>
            </select>
          </label>
          <label className="field">
            <span className="field__label">Date & time</span>
            <input type="datetime-local" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>

        <div className="form-grid-3">
          <label className="field">
            <span className="field__label">{t('entry')}</span>
            <input type="number" step="any" className="input tabular" value={entry} onChange={(e) => setEntry(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Exit</span>
            <input type="number" step="any" className="input tabular" value={exit} onChange={(e) => setExit(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Size (units)</span>
            <input type="number" step="any" className="input tabular" value={size} onChange={(e) => setSize(e.target.value)} />
          </label>
        </div>

        <div className="form-grid-3">
          <label className="field">
            <span className="field__label">Fees</span>
            <input type="number" step="any" className="input tabular" value={fees} onChange={(e) => setFees(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Initial risk ({defaults.currency})</span>
            <input type="number" step="any" className="input tabular" value={riskAmount} onChange={(e) => setRiskAmount(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">Tags (comma separated)</span>
            <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="breakout, london" />
          </label>
        </div>

        <label className="field">
          <span className="field__label">Notes</span>
          <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Execution notes, emotions, setup quality..." />
        </label>

        <div className="row-between wrap">
          <label className="row-gap" style={{ fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={followedPlan}
              onChange={(e) => setFollowedPlan(e.target.checked)}
            />
            <span>Followed trading plan</span>
          </label>
          <label className="btn btn--sm" style={{ cursor: 'pointer' }}>
            <ImageIcon size={13} />
            {screenshotId ? 'Screenshot attached' : 'Attach chart image'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => handleAttachImage(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
      </Modal>

      <Modal open={Boolean(previewUrl)} title="Trade chart" onClose={() => setPreviewUrl(null)} wide>
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Trade chart screenshot"
            style={{ width: '100%', borderRadius: 12, display: 'block' }}
          />
        )}
      </Modal>
    </GlassCard>
  );
}
