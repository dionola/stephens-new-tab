/** Weather conditions for a point in time */
export interface Conditions {
  timestamp: number;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  weatherCode: number;
}

/** Find conditions for the current time */
export const findCurrent = (
  conditions: Conditions[],
  now: number,
): Conditions | null =>
  conditions
    .slice()
    .reverse()
    .find((condition) => now >= condition.timestamp) ?? null;

/** Map of weatherCodes to icons */
export const weatherCodes: Record<number, string> = {
  0: "sun", // clear sky // TODO: or moon
  1: "sun", // mainly clear // TODO: or moon
  2: "cloud", // party cloudy
  3: "cloud", // overcast
  45: "cloud-rain", // fog
  48: "cloud-rain", // depositing rime fog
  51: "cloud-rain", // light drizzle
  53: "cloud-rain", // moderate drizzle
  55: "cloud-rain", // heavy drizzle
  56: "cloud-rain", // light freezing drizzle
  57: "cloud-rain", // heavy freezing drizzle
  61: "cloud-rain", // light rain
  63: "cloud-rain", // moderate rain
  65: "cloud-rain", // heavy rain
  66: "cloud-rain", // light freezing rain
  67: "cloud-rain", // heavy freezing rain
  71: "cloud-snow", // light snow
  73: "cloud-snow", // moderate snow
  75: "cloud-snow", // heavy snow
  77: "cloud-snow", // snow grains
  80: "cloud-rain", // light rain showers
  81: "cloud-rain", // moderate rain showers
  82: "cloud-rain", // heavy rain showers
  85: "cloud-snow", // light snow showers
  86: "cloud-snow", // heavy snow showers
  95: "cloud-lightning", // thunderstorm
  96: "cloud-lightning", // thunderstorm light hail
  99: "cloud-lightning", // thunderstorm heavy hail
};

/** Plain-language description for a WMO weather code. */
export function describeWeather(code: number, isNight = false): string {
  if (code <= 1) return isNight ? "Clear night" : code === 0 ? "Clear skies" : "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code === 61 || code === 80) return "Light rain";
  if (code === 63 || code === 81) return "Rain";
  if (code === 65 || code === 82) return "Heavy rain";
  if (code === 66 || code === 67) return "Freezing rain";
  if (code === 71 || code === 85) return "Light snow";
  if (code === 73 || code === 77) return "Snow";
  if (code === 75 || code === 86) return "Heavy snow";
  if (code >= 95) return "Thunderstorms";
  return "Mild";
}

/**
 * One quiet sentence, Rainmeter "Elegance" style:
 * "Light rain and 7° in London — feels like 3°."
 */
export function weatherSentence(c: Pick<Conditions, "weatherCode" | "temperature" | "apparentTemperature">, place?: string, hour = new Date().getHours()): string {
  const night = hour < 6 || hour >= 20;
  const t = Math.round(c.temperature);
  const feels = Math.round(c.apparentTemperature);
  let s = `${describeWeather(c.weatherCode, night)} and ${t}°`;
  if (place) s += ` in ${place}`;
  if (Math.abs(feels - t) >= 3) s += `, feels like ${feels}°`;
  return s + ".";
}
