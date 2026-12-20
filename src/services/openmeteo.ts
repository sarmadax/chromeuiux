import type { WeatherCache } from '../types/models';

export interface CityResult {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('City search failed');
  const data = (await resp.json()) as {
    results?: Array<{
      name: string;
      country?: string;
      admin1?: string;
      latitude: number;
      longitude: number;
    }>;
  };
  return (data.results ?? []).map((r) => ({
    name: r.name,
    country: r.country ?? '',
    admin1: r.admin1,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  city: string
): Promise<WeatherCache> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(latitude))}` +
    `&longitude=${encodeURIComponent(String(longitude))}` +
    `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&forecast_days=4&timezone=auto`;

  const resp = await fetch(url);
  if (!resp.ok) throw new Error('Weather fetch failed');
  const data = (await resp.json()) as {
    current: {
      temperature_2m: number;
      relative_humidity_2m: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
    };
  };

  const daily = data.daily.time.slice(1, 4).map((date, i) => ({
    date,
    weatherCode: data.daily.weather_code[i + 1] ?? 0,
    tempMaxC: data.daily.temperature_2m_max[i + 1] ?? 0,
    tempMinC: data.daily.temperature_2m_min[i + 1] ?? 0,
  }));

  return {
    city,
    latitude,
    longitude,
    currentTempC: data.current.temperature_2m,
    weatherCode: data.current.weather_code,
    windKmh: data.current.wind_speed_10m,
    humidity: data.current.relative_humidity_2m,
    daily,
    updatedAt: Date.now(),
  };
}

export function describeWeatherCode(code: number, lang: 'en' | 'ar'): string {
  const isAr = lang === 'ar';
  if (code === 0) return isAr ? 'صافٍ' : 'Clear';
  if (code <= 3) return isAr ? 'غائم جزئياً' : 'Partly cloudy';
  if (code <= 48) return isAr ? 'ضباب' : 'Fog';
  if (code <= 57) return isAr ? 'رذاذ' : 'Drizzle';
  if (code <= 67) return isAr ? 'مطر' : 'Rain';
  if (code <= 77) return isAr ? 'ثلج' : 'Snow';
  if (code <= 82) return isAr ? 'زخات مطر' : 'Showers';
  if (code <= 99) return isAr ? 'عاصفة رعدية' : 'Thunderstorm';
  return isAr ? 'معتدل' : 'Mild';
}

export function toTempUnit(tempC: number, unit: 'C' | 'F'): number {
  return unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
}
