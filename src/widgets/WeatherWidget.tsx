import { useEffect, useState } from 'react';
import { Cloud, CloudRain, LocateFixed, RefreshCw, Search, Sun } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { IconButton } from '../components/IconButton';
import {
  describeWeatherCode,
  fetchWeather,
  searchCities,
  toTempUnit,
  type CityResult,
} from '../services/openmeteo';
import type { Language, TemperatureUnit, WeatherCache } from '../types/models';
import { getTranslator } from '../i18n';

interface WeatherWidgetProps {
  cache: WeatherCache | null;
  onCacheChange: (next: WeatherCache) => void;
  unit: TemperatureUnit;
  onUnitChange: (next: TemperatureUnit) => void;
  language: Language;
}

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function WeatherIcon({ code, size = 28 }: { code: number; size?: number }) {
  if (code === 0) return <Sun size={size} strokeWidth={1.5} color="var(--sage-deep)" />;
  if (code >= 51 && code <= 82) return <CloudRain size={size} strokeWidth={1.5} color="var(--sage-deep)" />;
  return <Cloud size={size} strokeWidth={1.5} color="var(--sage-deep)" />;
}

export function WeatherWidget({
  cache,
  onCacheChange,
  unit,
  onUnitChange,
  language,
}: WeatherWidgetProps) {
  const t = getTranslator(language);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadForCoords = async (lat: number, lon: number, city: string) => {
    setLoading(true);
    setError(null);
    try {
      const fresh = await fetchWeather(lat, lon, city);
      onCacheChange(fresh);
    } catch {
      setError(t('offlineWeather'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (cache && Date.now() - cache.updatedAt < CACHE_TTL_MS) return;
    if (cache) {
      loadForCoords(cache.latitude, cache.longitude, cache.city);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is unavailable in this browser.');
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        loadForCoords(pos.coords.latitude, pos.coords.longitude, 'Local');
      },
      () => {
        setLoading(false);
        setError('Location permission denied. Search for a city manually.');
        setSearchOpen(true);
      },
      { timeout: 8000 }
    );
  };

  const handleSearch = async () => {
    if (query.trim().length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const found = await searchCities(query);
      setResults(found);
      if (found.length === 0) setError('No matching cities found.');
    } catch {
      setError(t('offlineWeather'));
    } finally {
      setLoading(false);
    }
  };

  const formatDayName = (isoDate: string) => {
    try {
      const d = new Date(`${isoDate}T12:00:00`);
      return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en-US', {
        weekday: 'short',
      }).format(d);
    } catch {
      return isoDate.slice(5);
    }
  };

  return (
    <GlassCard
      title={t('widgetWeather')}
      actions={
        <>
          <button
            type="button"
            className="clock-toggle-btn tabular"
            onClick={() => onUnitChange(unit === 'C' ? 'F' : 'C')}
            aria-label="Toggle Celsius / Fahrenheit"
          >
            °{unit}
          </button>
          <IconButton label="Use current location" size="sm" onClick={handleGeolocate}>
            <LocateFixed size={14} />
          </IconButton>
          <IconButton label="Search city" size="sm" onClick={() => setSearchOpen((v) => !v)}>
            <Search size={14} />
          </IconButton>
          {cache && (
            <IconButton
              label="Refresh weather"
              size="sm"
              onClick={() => loadForCoords(cache.latitude, cache.longitude, cache.city)}
            >
              <RefreshCw size={13} />
            </IconButton>
          )}
        </>
      }
    >
      {searchOpen && (
        <div style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="row-gap">
            <input
              className="input input--sm"
              placeholder={t('searchCity')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearch();
              }}
            />
            <button type="button" className="btn btn--sm" onClick={handleSearch} disabled={loading}>
              Go
            </button>
          </div>
          {results.length > 0 && (
            <div className="list-stack" style={{ gap: 3 }}>
              {results.map((r) => (
                <button
                  key={`${r.latitude}-${r.longitude}`}
                  type="button"
                  className="note-item-btn"
                  style={{ background: 'rgba(255,255,255,0.52)' }}
                  onClick={() => {
                    loadForCoords(r.latitude, r.longitude, r.name);
                    setSearchOpen(false);
                    setResults([]);
                    setQuery('');
                  }}
                >
                  {r.name}
                  {r.admin1 ? `, ${r.admin1}` : ''} · {r.country}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && <div className="warning-banner" style={{ marginBottom: 10 }}>{error}</div>}

      {!cache ? (
        <div className="empty-state">
          <span>{loading ? 'Loading weather…' : 'Set a city or enable location for local forecasts.'}</span>
          <div className="row-gap">
            <button type="button" className="btn btn--sm" onClick={handleGeolocate}>
              <LocateFixed size={13} />
              Locate
            </button>
            <button type="button" className="btn btn--sm" onClick={() => setSearchOpen(true)}>
              <Search size={13} />
              Search city
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="weather-main">
            <div>
              <div className="weather-temp tabular">
                {toTempUnit(cache.currentTempC, unit)}°
              </div>
              <div className="meta-line" style={{ marginTop: 4 }}>
                <span style={{ fontWeight: 500, color: 'var(--text)' }}>{cache.city}</span>
                <span className="meta-sep">·</span>
                <span>{describeWeatherCode(cache.weatherCode, language)}</span>
              </div>
              <div className="meta-line" style={{ marginTop: 2 }}>
                <span className="tabular">{Math.round(cache.windKmh)} km/h</span>
                <span className="meta-sep">·</span>
                <span className="tabular">{Math.round(cache.humidity)}%</span>
              </div>
            </div>
            <WeatherIcon code={cache.weatherCode} size={38} />
          </div>

          <div className="weather-forecast">
            {cache.daily.map((d) => (
              <div key={d.date} className="weather-day">
                <span className="soft-text">{formatDayName(d.date)}</span>
                <WeatherIcon code={d.weatherCode} size={18} />
                <span className="tabular" style={{ fontSize: 12 }}>
                  <strong>{toTempUnit(d.tempMaxC, unit)}°</strong>{' '}
                  <span className="soft-text">{toTempUnit(d.tempMinC, unit)}°</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </GlassCard>
  );
}
