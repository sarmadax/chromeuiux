import type { TradeRecord } from '../types/models';

export type InstrumentType = 'forex' | 'gold' | 'crypto' | 'stock';

export interface PositionSizeInput {
  balance: number;
  riskPercent: number;
  entry: number;
  stopLoss: number;
  takeProfit?: number;
  instrument: InstrumentType;
}

export interface PositionSizeResult {
  riskAmount: number;
  stopDistance: number;
  units: number;
  lots: number;
  rewardAmount: number | null;
  riskRewardRatio: number | null;
  direction: 'long' | 'short' | 'invalid';
}

/**
 * Pure function: calculates position size, lots/units, risk amount, reward, and R:R.
 * - Forex standard lot = 100,000 units
 * - Gold (XAU/USD) standard lot = 100 oz
 * - Crypto / Stock lots = units directly
 */
export function calculatePositionSize(input: PositionSizeInput): PositionSizeResult {
  const { balance, riskPercent, entry, stopLoss, takeProfit, instrument } = input;
  const riskAmount = Math.max(0, (balance * riskPercent) / 100);
  const stopDistance = Math.abs(entry - stopLoss);

  if (balance <= 0 || riskPercent <= 0 || entry <= 0 || stopDistance <= 0) {
    return {
      riskAmount,
      stopDistance,
      units: 0,
      lots: 0,
      rewardAmount: null,
      riskRewardRatio: null,
      direction: 'invalid',
    };
  }

  const direction: 'long' | 'short' = entry > stopLoss ? 'long' : 'short';
  const units = riskAmount / stopDistance;

  let lots = units;
  if (instrument === 'forex') {
    lots = units / 100_000;
  } else if (instrument === 'gold') {
    lots = units / 100;
  }

  let rewardAmount: number | null = null;
  let riskRewardRatio: number | null = null;

  if (takeProfit !== undefined && Number.isFinite(takeProfit) && takeProfit > 0) {
    const rewardDistance =
      direction === 'long' ? takeProfit - entry : entry - takeProfit;
    rewardAmount = units * rewardDistance;
    riskRewardRatio = rewardDistance / stopDistance;
  }

  return {
    riskAmount,
    stopDistance,
    units,
    lots,
    rewardAmount,
    riskRewardRatio,
    direction,
  };
}

/**
 * Pure function: calculates Forex pip value in quote/account currency.
 */
export function calculatePipValue(
  pair: string,
  lotSize: number,
  currentPrice: number,
  accountInQuoteCurrency = true
): { pipSize: number; pipValue: number; units: number } {
  const normalized = pair.toUpperCase().replace(/[^A-Z]/g, '');
  const isJpy = normalized.includes('JPY');
  const isGold = normalized.includes('XAU');
  const pipSize = isGold ? 0.1 : isJpy ? 0.01 : 0.0001;
  const units = lotSize * (isGold ? 100 : 100_000);
  let pipValue = units * pipSize;
  if (!accountInQuoteCurrency && currentPrice > 0) {
    pipValue = pipValue / currentPrice;
  }
  return { pipSize, pipValue, units };
}

/**
 * Pure function: computes net realized PnL for a single trade.
 */
export function calculateTradePnl(trade: TradeRecord): number {
  const raw =
    trade.side === 'long'
      ? (trade.exit - trade.entry) * trade.size
      : (trade.entry - trade.exit) * trade.size;
  return raw - (trade.fees || 0);
}

/**
 * Pure function: computes R-multiple for a trade when riskAmount > 0.
 */
export function calculateTradeR(trade: TradeRecord): number {
  const pnl = calculateTradePnl(trade);
  if (trade.riskAmount && trade.riskAmount > 0) {
    return pnl / trade.riskAmount;
  }
  return 0;
}

export interface JournalStats {
  totalTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number; // 0-100
  netPnl: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number; // Infinity represented as 99.99 or finite fallback
  expectancyR: number;
  avgWin: number;
  avgLoss: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
  disciplineScore: number; // 0-100
  dailyPnl: Array<{ date: string; pnl: number }>;
  equityCurve: Array<{ date: string; equity: number; pnl: number }>;
}

/**
 * Pure function: computes comprehensive trade journal statistics.
 */
export function calculateJournalStats(
  trades: TradeRecord[],
  startingBalance = 10000
): JournalStats {
  if (trades.length === 0) {
    return {
      totalTrades: 0,
      wins: 0,
      losses: 0,
      breakeven: 0,
      winRate: 0,
      netPnl: 0,
      grossProfit: 0,
      grossLoss: 0,
      profitFactor: 0,
      expectancyR: 0,
      avgWin: 0,
      avgLoss: 0,
      maxDrawdown: 0,
      maxDrawdownPercent: 0,
      bestDay: null,
      worstDay: null,
      disciplineScore: 0,
      dailyPnl: [],
      equityCurve: [],
    };
  }

  const sorted = [...trades].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let wins = 0;
  let losses = 0;
  let breakeven = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let totalR = 0;
  let followedCount = 0;
  let runningEquity = startingBalance;
  let peakEquity = startingBalance;
  let maxDrawdown = 0;
  let maxDrawdownPercent = 0;

  const dayMap = new Map<string, number>();
  const equityCurve: Array<{ date: string; equity: number; pnl: number }> = [];

  for (const t of sorted) {
    const pnl = calculateTradePnl(t);
    const r = calculateTradeR(t);
    totalR += r;
    if (t.followedPlan) followedCount += 1;

    if (pnl > 0.0001) {
      wins += 1;
      grossProfit += pnl;
    } else if (pnl < -0.0001) {
      losses += 1;
      grossLoss += Math.abs(pnl);
    } else {
      breakeven += 1;
    }

    runningEquity += pnl;
    if (runningEquity > peakEquity) {
      peakEquity = runningEquity;
    }
    const dd = peakEquity - runningEquity;
    if (dd > maxDrawdown) {
      maxDrawdown = dd;
      maxDrawdownPercent = peakEquity > 0 ? (dd / peakEquity) * 100 : 0;
    }

    const dayKey = t.date.slice(0, 10);
    dayMap.set(dayKey, (dayMap.get(dayKey) ?? 0) + pnl);
    equityCurve.push({ date: t.date, equity: runningEquity, pnl });
  }

  const netPnl = grossProfit - grossLoss;
  const winRate = (wins / sorted.length) * 100;
  const avgWin = wins > 0 ? grossProfit / wins : 0;
  const avgLoss = losses > 0 ? grossLoss / losses : 0;
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.99 : 0;
  const expectancyR = totalR / sorted.length;
  const disciplineScore = (followedCount / sorted.length) * 100;

  const dailyPnl = Array.from(dayMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, pnl]) => ({ date, pnl }));

  let bestDay: { date: string; pnl: number } | null = null;
  let worstDay: { date: string; pnl: number } | null = null;
  for (const d of dailyPnl) {
    if (!bestDay || d.pnl > bestDay.pnl) bestDay = d;
    if (!worstDay || d.pnl < worstDay.pnl) worstDay = d;
  }

  return {
    totalTrades: sorted.length,
    wins,
    losses,
    breakeven,
    winRate,
    netPnl,
    grossProfit,
    grossLoss,
    profitFactor,
    expectancyR,
    avgWin,
    avgLoss,
    maxDrawdown,
    maxDrawdownPercent,
    bestDay,
    worstDay,
    disciplineScore,
    dailyPnl,
    equityCurve,
  };
}

/**
 * Pure helper: checks whether current hour is within configured focus trading hours.
 */
export function isWithinFocusHours(
  nowHour: number,
  startHour: number,
  endHour: number
): boolean {
  if (startHour === endHour) return true;
  if (startHour < endHour) {
    return nowHour >= startHour && nowHour < endHour;
  }
  // Overnight window (e.g. 22 -> 06)
  return nowHour >= startHour || nowHour < endHour;
}

/**
 * Pure helper: converts trades array to RFC-4180 CSV string.
 */
export function tradesToCsv(trades: TradeRecord[]): string {
  const headers = [
    'id',
    'date',
    'symbol',
    'side',
    'entry',
    'exit',
    'size',
    'fees',
    'riskAmount',
    'pnl',
    'followedPlan',
    'tags',
    'notes',
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = trades.map((t) =>
    [
      t.id,
      t.date,
      t.symbol,
      t.side,
      t.entry,
      t.exit,
      t.size,
      t.fees,
      t.riskAmount,
      calculateTradePnl(t).toFixed(2),
      t.followedPlan ? 'true' : 'false',
      t.tags.join(';'),
      t.notes,
    ]
      .map(esc)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

/**
 * Pure helper: parses CSV exported by Mint Breeze into TradeRecord[].
 */
export function parseTradesCsv(csv: string): TradeRecord[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const results: TradeRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let j = 0; j < lines[i].length; j++) {
      const ch = lines[i][j];
      if (ch === '"') {
        if (inQuotes && lines[i][j + 1] === '"') {
          cur += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    if (cols.length < 9) continue;
    results.push({
      id: cols[0] || `tr-${Date.now()}-${i}`,
      date: cols[1] || new Date().toISOString(),
      symbol: (cols[2] || 'EURUSD').toUpperCase(),
      side: cols[3] === 'short' ? 'short' : 'long',
      entry: Number(cols[4]) || 0,
      exit: Number(cols[5]) || 0,
      size: Number(cols[6]) || 0,
      fees: Number(cols[7]) || 0,
      riskAmount: Number(cols[8]) || 0,
      followedPlan: cols[10] !== 'false',
      tags: cols[11] ? cols[11].split(';').filter(Boolean) : [],
      notes: cols[12] || '',
    });
  }
  return results;
}

export function formatMoney(value: number, currency = 'USD', decimals = 2): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  try {
    return (
      sign +
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(abs)
    );
  } catch {
    return `${sign}${abs.toFixed(decimals)} ${currency}`;
  }
}
