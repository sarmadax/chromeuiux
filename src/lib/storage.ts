export type StorageArea = 'sync' | 'local';

type ChangeListener = (key: string, newValue: unknown, area: StorageArea) => void;

const localListeners = new Set<ChangeListener>();

export function hasChromeStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.storage) &&
    Boolean(chrome.storage.local) &&
    Boolean(chrome.storage.sync)
  );
}

function lsKey(area: StorageArea, key: string): string {
  return `mb:${area}:${key}`;
}

export async function storageGet<T>(area: StorageArea, key: string, fallback: T): Promise<T> {
  try {
    if (hasChromeStorage()) {
      const res = await chrome.storage[area].get(key);
      if (res[key] !== undefined) {
        return res[key] as T;
      }
      return fallback;
    }
    const raw = localStorage.getItem(lsKey(area, key));
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function storageGetSync<T>(area: StorageArea, key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(lsKey(area, key));
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function storageSet<T>(area: StorageArea, key: string, value: T): Promise<void> {
  try {
    // Mirror a fast cache copy in localStorage for instant first paint
    localStorage.setItem(lsKey(area, key), JSON.stringify(value));
  } catch {
    // Ignore quota errors on mirror cache
  }
  if (hasChromeStorage()) {
    await chrome.storage[area].set({ [key]: value });
  }
  localListeners.forEach((fn) => fn(key, value, area));
}

export async function storageRemove(area: StorageArea, key: string): Promise<void> {
  try {
    localStorage.removeItem(lsKey(area, key));
  } catch {
    // ignore
  }
  if (hasChromeStorage()) {
    await chrome.storage[area].remove(key);
  }
  localListeners.forEach((fn) => fn(key, undefined, area));
}

export async function storageClearAll(): Promise<void> {
  if (hasChromeStorage()) {
    await Promise.all([chrome.storage.sync.clear(), chrome.storage.local.clear()]);
  }
  const toRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('mb:')) {
      toRemove.push(k);
    }
  }
  toRemove.forEach((k) => localStorage.removeItem(k));
}

export function subscribeStorage(listener: ChangeListener): () => void {
  localListeners.add(listener);

  const onStorageEvent = (e: StorageEvent) => {
    if (!e.key || !e.key.startsWith('mb:')) return;
    const parts = e.key.split(':');
    const area = parts[1] as StorageArea;
    const key = parts.slice(2).join(':');
    if (area !== 'sync' && area !== 'local') return;
    try {
      const parsed = e.newValue === null ? undefined : JSON.parse(e.newValue);
      listener(key, parsed, area);
    } catch {
      // ignore malformed
    }
  };

  window.addEventListener('storage', onStorageEvent);

  const onChromeChange = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string
  ) => {
    if (areaName !== 'sync' && areaName !== 'local') return;
    for (const [key, change] of Object.entries(changes)) {
      listener(key, change.newValue, areaName);
    }
  };

  if (hasChromeStorage()) {
    chrome.storage.onChanged.addListener(onChromeChange);
  }

  return () => {
    localListeners.delete(listener);
    window.removeEventListener('storage', onStorageEvent);
    if (hasChromeStorage()) {
      chrome.storage.onChanged.removeListener(onChromeChange);
    }
  };
}

export function hasChromeAlarms(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.alarms) && Boolean(chrome.notifications);
}

export async function scheduleNotificationAlarm(
  name: string,
  whenMs: number,
  title: string,
  message: string
): Promise<void> {
  if (hasChromeAlarms()) {
    const metaKey = `alarmMeta:${name}`;
    await storageSet('local', metaKey, { title, message });
    await chrome.alarms.create(name, { when: Math.max(Date.now() + 1000, whenMs) });
  }
}

export async function clearAlarm(name: string): Promise<void> {
  if (hasChromeAlarms()) {
    await chrome.alarms.clear(name);
    await storageRemove('local', `alarmMeta:${name}`);
  }
}

export function fireLocalNotification(title: string, message: string): void {
  if (hasChromeAlarms()) {
    chrome.notifications
      .create(`mb-${Date.now()}`, {
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title,
        message,
        priority: 1,
      })
      .catch(() => undefined);
    return;
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, { body: message });
  }
}

export function getFaviconUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function') {
      const extUrl = chrome.runtime.getURL('/_favicon/');
      if (extUrl.startsWith('chrome-extension://')) {
        return `${extUrl}?pageUrl=${encodeURIComponent(parsed.origin)}&size=64`;
      }
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

export function safeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}
