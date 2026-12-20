// Mint Breeze (Trader Edition) — Manifest V3 Background Service Worker
// Handles scheduled economic calendar alerts and price alerts via chrome.alarms & chrome.notifications.

interface AlarmMeta {
  title: string;
  message: string;
}

interface PriceAlertRecord {
  id: string;
  symbol: string;
  source: 'binance' | 'twelvedata' | 'finnhub';
  condition: 'above' | 'below';
  targetPrice: number;
  active: boolean;
  triggeredAt?: number;
}

const PRICE_CHECK_ALARM = 'mb-price-alert-check';

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(PRICE_CHECK_ALARM, { periodInMinutes: 2 });
});

async function checkBinancePriceAlerts(): Promise<void> {
  try {
    const res = await chrome.storage.local.get('priceAlerts');
    const alerts = Array.isArray(res.priceAlerts) ? (res.priceAlerts as PriceAlertRecord[]) : [];
    const activeBinance = alerts.filter((a) => a.active && a.source === 'binance');
    if (activeBinance.length === 0) return;

    const updated = [...alerts];
    let dirty = false;

    for (const alert of activeBinance) {
      const sym = encodeURIComponent(alert.symbol.toUpperCase());
      const resp = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${sym}`);
      if (!resp.ok) continue;
      const data = (await resp.json()) as { price?: string };
      const price = Number(data.price);
      if (!Number.isFinite(price)) continue;

      const hit =
        (alert.condition === 'above' && price >= alert.targetPrice) ||
        (alert.condition === 'below' && price <= alert.targetPrice);

      if (hit) {
        const idx = updated.findIndex((item) => item.id === alert.id);
        if (idx >= 0) {
          updated[idx] = { ...updated[idx], active: false, triggeredAt: Date.now() };
          dirty = true;
        }
        await chrome.notifications.create(`price-${alert.id}`, {
          type: 'basic',
          iconUrl: 'icons/icon128.png',
          title: `Mint Breeze — ${alert.symbol}`,
          message: `${alert.symbol} reached ${price} (${alert.condition} ${alert.targetPrice})`,
          priority: 1,
        });
      }
    }

    if (dirty) {
      await chrome.storage.local.set({ priceAlerts: updated });
    }
  } catch {
    // Offline or API rate limit — retry on next alarm tick
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === PRICE_CHECK_ALARM) {
    await checkBinancePriceAlerts();
    return;
  }

  const metaKey = `alarmMeta:${alarm.name}`;
  const stored = await chrome.storage.local.get(metaKey);
  const meta = stored[metaKey] as AlarmMeta | undefined;
  if (meta) {
    await chrome.notifications.create(`notif-${alarm.name}`, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: meta.title,
      message: meta.message,
      priority: 1,
    });
    await chrome.storage.local.remove(metaKey);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    (message as { type: string }).type === 'CHECK_ALERTS_NOW'
  ) {
    checkBinancePriceAlerts()
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  return false;
});
