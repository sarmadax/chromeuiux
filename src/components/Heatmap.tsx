import { formatMoney } from '../lib/trading';
import { getLocalIsoDate } from '../lib/defaults';

interface HeatmapProps {
  dailyPnl: Array<{ date: string; pnl: number }>;
  currency: string;
  days?: number;
}

export function Heatmap({ dailyPnl, currency, days = 30 }: HeatmapProps) {
  const map = new Map(dailyPnl.map((d) => [d.date, d.pnl]));
  const maxAbs = Math.max(1, ...dailyPnl.map((d) => Math.abs(d.pnl)));

  const cells: Array<{ date: string; pnl: number | null }> = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = getLocalIsoDate(d);
    cells.push({ date: key, pnl: map.has(key) ? (map.get(key) ?? 0) : null });
  }

  return (
    <div className="heatmap-grid" role="grid" aria-label="Daily PnL heatmap">
      {cells.map((c) => {
        let bg = 'rgba(255,255,255,0.34)';
        if (c.pnl !== null && c.pnl > 0) {
          const alpha = 0.22 + (Math.abs(c.pnl) / maxAbs) * 0.56;
          bg = `rgba(63, 174, 140, ${alpha.toFixed(2)})`;
        } else if (c.pnl !== null && c.pnl < 0) {
          const alpha = 0.22 + (Math.abs(c.pnl) / maxAbs) * 0.56;
          bg = `rgba(217, 140, 140, ${alpha.toFixed(2)})`;
        }
        const label =
          c.pnl === null ? `${c.date}: —` : `${c.date}: ${formatMoney(c.pnl, currency)}`;
        return (
          <div
            key={c.date}
            className="heatmap-cell"
            title={label}
            aria-label={label}
            style={{ backgroundColor: bg }}
          />
        );
      })}
    </div>
  );
}
