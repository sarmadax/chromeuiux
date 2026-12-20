import { useCallback, useEffect, useState } from 'react';
import {
  storageGet,
  storageGetSync,
  storageSet,
  subscribeStorage,
  type StorageArea,
} from '../lib/storage';

/**
 * Typed storage hook with instant cached first paint and cross-tab sync.
 */
export function useStorage<T>(
  area: StorageArea,
  key: string,
  fallback: T
): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(() => storageGetSync(area, key, fallback));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    storageGet(area, key, fallback).then((stored) => {
      if (active) {
        setValue(stored);
        setReady(true);
      }
    });
    const unsub = subscribeStorage((changedKey, newVal, changedArea) => {
      if (changedArea === area && changedKey === key && newVal !== undefined) {
        setValue(newVal as T);
      }
    });
    return () => {
      active = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, key]);

  const setStoredValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        storageSet(area, key, resolved).catch(() => undefined);
        return resolved;
      });
    },
    [area, key]
  );

  return [value, setStoredValue, ready];
}
