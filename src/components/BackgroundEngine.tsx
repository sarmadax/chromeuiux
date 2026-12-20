import { useEffect, useState } from 'react';
import { getBackgroundById } from '../lib/backgrounds';

interface BackgroundEngineProps {
  backgroundId: string;
  customBgUrl: string | null;
  useCustomBackground: boolean;
  blur: number;
  overlay: number;
}

export function BackgroundEngine({
  backgroundId,
  customBgUrl,
  useCustomBackground,
  blur,
  overlay,
}: BackgroundEngineProps) {
  const activeUrl =
    useCustomBackground && customBgUrl ? customBgUrl : getBackgroundById(backgroundId).url;

  const [layers, setLayers] = useState<{ prev: string | null; curr: string }>({
    prev: null,
    curr: activeUrl,
  });
  const [currOpacity, setCurrOpacity] = useState(1);

  useEffect(() => {
    if (activeUrl === layers.curr) return;
    setLayers({ prev: layers.curr, curr: activeUrl });
    setCurrOpacity(0);
    const raf = requestAnimationFrame(() => {
      setCurrOpacity(1);
    });
    const timer = window.setTimeout(() => {
      setLayers((state) => ({ prev: null, curr: state.curr }));
    }, 650);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [activeUrl, layers.curr]);

  useEffect(() => {
    document.documentElement.style.setProperty('--bg-blur', `${blur}px`);
    document.documentElement.style.setProperty('--bg-overlay', String(overlay));
  }, [blur, overlay]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let rafId = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * -12; // max ~6px each way (<=8px)
        const ny = (e.clientY / window.innerHeight - 0.5) * -12;
        document.documentElement.style.setProperty('--parallax-x', `${nx.toFixed(1)}px`);
        document.documentElement.style.setProperty('--parallax-y', `${ny.toFixed(1)}px`);
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  return (
    <>
      <div className="bg-stage" aria-hidden="true">
        {layers.prev && (
          <div
            className="bg-layer"
            style={{ backgroundImage: `url("${layers.prev}")`, opacity: 1 }}
          />
        )}
        <div
          className="bg-layer"
          style={{ backgroundImage: `url("${layers.curr}")`, opacity: currOpacity }}
        />
      </div>
      <div className="bg-overlay" aria-hidden="true" />
    </>
  );
}
