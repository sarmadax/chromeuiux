import type { QuoteSnapshot } from '../types/models';

const REST_BASE = 'https://api.binance.com/api/v3';
const WS_BASE = 'wss://stream.binance.com:9443/stream?streams=';

export async function fetchBinanceQuote(symbol: string): Promise<QuoteSnapshot | null> {
  const clean = symbol.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return null;

  try {
    const [tickerRes, klinesRes] = await Promise.all([
      fetch(`${REST_BASE}/ticker/24hr?symbol=${encodeURIComponent(clean)}`),
      fetch(`${REST_BASE}/klines?symbol=${encodeURIComponent(clean)}&interval=1h&limit=24`),
    ]);

    if (tickerRes.status === 429) {
      throw new Error('Binance rate limit reached. Retrying shortly.');
    }
    if (!tickerRes.ok) return null;

    const ticker = (await tickerRes.json()) as {
      lastPrice?: string;
      priceChangePercent?: string;
    };
    const price = Number(ticker.lastPrice);
    const changePercent = Number(ticker.priceChangePercent);
    if (!Number.isFinite(price)) return null;

    let sparkline: number[] = [price, price];
    if (klinesRes.ok) {
      const klines = (await klinesRes.json()) as Array<Array<string | number>>;
      const closes = klines.map((k) => Number(k[4])).filter((n) => Number.isFinite(n));
      if (closes.length >= 2) sparkline = closes;
    }

    return {
      symbol: clean,
      price,
      changePercent: Number.isFinite(changePercent) ? changePercent : 0,
      sparkline,
      updatedAt: Date.now(),
      direction: 'flat',
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('rate limit')) throw err;
    return null;
  }
}

export interface StreamHandlers {
  onTick: (symbol: string, price: number, changePercent: number) => void;
  onStatus?: (connected: boolean) => void;
}

/**
 * Opens a multiplexed Binance miniTicker WebSocket stream with automatic exponential reconnect
 * and per-symbol throttling (max ~4 updates/sec).
 */
export function subscribeBinanceStream(symbols: string[], handlers: StreamHandlers): () => void {
  const cleanSymbols = Array.from(
    new Set(
      symbols
        .map((s) => s.trim().toLowerCase().replace(/[^a-z0-9]/g, ''))
        .filter(Boolean)
    )
  );
  if (cleanSymbols.length === 0) return () => undefined;

  let ws: WebSocket | null = null;
  let closedByUser = false;
  let attempt = 0;
  let retryTimer: number | null = null;
  const lastEmitMap = new Map<string, number>();

  const connect = () => {
    if (closedByUser) return;
    const streams = cleanSymbols.map((s) => `${s}@ticker`).join('/');
    try {
      ws = new WebSocket(`${WS_BASE}${streams}`);
    } catch {
      scheduleReconnect();
      return;
    }

    ws.onopen = () => {
      attempt = 0;
      handlers.onStatus?.(true);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          data?: { s?: string; c?: string; P?: string };
        };
        const payload = msg.data;
        if (!payload?.s || !payload.c) return;
        const sym = payload.s.toUpperCase();
        const now = Date.now();
        // Throttle to max ~4 renders/sec per symbol (250ms)
        if (now - (lastEmitMap.get(sym) ?? 0) < 250) return;
        lastEmitMap.set(sym, now);
        const price = Number(payload.c);
        const pct = Number(payload.P ?? 0);
        if (Number.isFinite(price)) {
          handlers.onTick(sym, price, Number.isFinite(pct) ? pct : 0);
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      handlers.onStatus?.(false);
    };

    ws.onclose = () => {
      handlers.onStatus?.(false);
      if (!closedByUser) {
        scheduleReconnect();
      }
    };
  };

  const scheduleReconnect = () => {
    if (closedByUser) return;
    attempt += 1;
    const delay = Math.min(30000, 1500 * Math.pow(1.8, attempt));
    retryTimer = window.setTimeout(connect, delay);
  };

  connect();

  return () => {
    closedByUser = true;
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    if (ws) {
      ws.onclose = null;
      ws.close();
    }
  };
}
