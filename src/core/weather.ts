/** Tipo de tempo, para desenhar o céu. */
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'storm';

export type WeatherNow = { tempC: number; code: number; sky: Sky; label: string };

export function skyOfCode(c: number): Sky {
  if (c === 0) return 'clear';
  if (c === 1 || c === 2) return 'partly';
  if (c === 3) return 'cloudy';
  if (c === 45 || c === 48) return 'fog';
  if ([51, 53, 55, 56, 57].includes(c)) return 'drizzle';
  if (c >= 95) return 'storm';
  if (c >= 61 && c <= 82) return 'rain';
  return 'cloudy';
}

export function labelOfCode(c: number): string {
  if (c === 0) return 'céu limpo';
  if (c === 1) return 'poucas nuvens';
  if (c === 2) return 'parcialmente nublado';
  if (c === 3) return 'nublado';
  if (c === 45 || c === 48) return 'neblina';
  if ([51, 53, 55, 56, 57].includes(c)) return 'garoa';
  if ([61, 63, 80, 81].includes(c)) return 'chuva';
  if (c === 65 || c === 82) return 'chuva forte';
  if (c === 66 || c === 67) return 'chuva gelada';
  if (c >= 95) return 'tempestade';
  return 'nublado';
}

/**
 * Tempo agora em Bauru-SP (Open-Meteo, sem chave). Só baixa a previsão: nenhum
 * dado seu sai do celular. Devolve null sem internet.
 */
export async function fetchBauruWeather(): Promise<WeatherNow | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-22.3147&longitude=-49.0606&current=temperature_2m,weather_code&timezone=America%2FSao_Paulo',
      { signal: ctrl.signal },
    );
    if (!res.ok) return null;
    const cur = (await res.json())?.current;
    if (!cur) return null;
    const code = Number(cur.weather_code);
    return { tempC: Number(cur.temperature_2m), code, sky: skyOfCode(code), label: labelOfCode(code) };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
