import type { ApiKeys, EconomicEvent, QuoteSnapshot, WatchlistSymbol } from '../types/models';
import { fetchBinanceQuote } from './binance';

export async function fetchQuoteBySource(
  item: WatchlistSymbol,
  keys: ApiKeys
): Promise<QuoteSnapshot | null> {
  if (item.source === 'binance') {
    return fetchBinanceQuote(item.symbol);
  }

  if (item.source === 'twelvedata') {
    if (!keys.twelveData.trim()) return null;
    const sym = encodeURIComponent(item.symbol.trim().toUpperCase());
    const key = encodeURIComponent(keys.twelveData.trim());
    const resp = await fetch(`https://api.twelvedata.com/time_series?symbol=${sym}&interval=1h&outputsize=24&apikey=${key}`);
    if (!resp.ok) throw new Error('Twelve Data request failed');
    const data = (await resp.json()) as {
      status?: string;
      message?: string;
      values?: Array<{ close: string }>;
    };
    if (data.status === 'error') {
      throw new Error(data.message || 'Invalid Twelve Data API key or symbol');
    }
    const closes = (data.values ?? [])
      .map((v) => Number(v.close))
      .filter((n) => Number.isFinite(n))
      .reverse();
    if (closes.length === 0) return null;
    const price = closes[closes.length - 1];
    const first = closes[0];
    const pct = first > 0 ? ((price - first) / first) * 100 : 0;
    return {
      symbol: item.symbol.toUpperCase(),
      price,
      changePercent: pct,
      sparkline: closes.length >= 2 ? closes : [price, price],
      updatedAt: Date.now(),
      direction: 'flat',
    };
  }

  if (item.source === 'finnhub') {
    if (!keys.finnhub.trim()) return null;
    const sym = encodeURIComponent(item.symbol.trim().toUpperCase());
    const key = encodeURIComponent(keys.finnhub.trim());
    const resp = await fetch(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${key}`);
    if (!resp.ok) {
      if (resp.status === 401 || resp.status === 403) {
        throw new Error('Invalid Finnhub API key');
      }
      if (resp.status === 429) {
        throw new Error('Finnhub rate limit reached');
      }
      throw new Error('Finnhub request failed');
    }
    const data = (await resp.json()) as { c?: number; dp?: number; pc?: number; h?: number; l?: number; o?: number };
    if (!data.c || !Number.isFinite(data.c)) return null;
    const spark = [data.pc || data.c, data.o || data.c, data.l || data.c, data.h || data.c, data.c];
    return {
      symbol: item.symbol.toUpperCase(),
      price: data.c,
      changePercent: Number.isFinite(data.dp) ? Number(data.dp) : 0,
      sparkline: spark,
      updatedAt: Date.now(),
      direction: 'flat',
    };
  }

  return null;
}

export async function fetchExternalEconomicEvents(
  endpoint: string,
  apiKey: string
): Promise<EconomicEvent[]> {
  const url = endpoint.trim();
  if (!url || !/^https:\/\//i.test(url)) return [];
  const fullUrl = apiKey.trim()
    ? `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(apiKey.trim())}`
    : url;
  const resp = await fetch(fullUrl);
  if (!resp.ok) throw new Error('Economic calendar endpoint unavailable');
  const raw = (await resp.json()) as unknown;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && raw !== null && 'economicCalendar' in raw
      ? ((raw as { economicCalendar: unknown[] }).economicCalendar ?? [])
      : [];

  return list.slice(0, 30).map((entry, idx) => {
    const e = entry as Record<string, unknown>;
    const impactStr = String(e.impact ?? 'low').toLowerCase();
    const impact: EconomicEvent['impact'] =
      impactStr.includes('high') || impactStr === '3'
        ? 'high'
        : impactStr.includes('med') || impactStr === '2'
          ? 'medium'
          : 'low';
    return {
      id: `api-ev-${idx}-${String(e.time ?? e.date ?? Date.now())}`,
      title: String(e.event ?? e.title ?? 'Economic release'),
      currency: String(e.country ?? e.currency ?? 'USD').slice(0, 5).toUpperCase(),
      impact,
      datetime: String(e.time ?? e.date ?? new Date().toISOString()),
      forecast: e.estimate !== undefined ? String(e.estimate) : e.forecast ? String(e.forecast) : undefined,
      previous: e.prev !== undefined ? String(e.prev) : e.previous ? String(e.previous) : undefined,
      source: 'api',
    };
  });
}
