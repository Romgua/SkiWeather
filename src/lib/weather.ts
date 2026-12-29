import type { Station, StationWeather } from "./types";

const BASE_URL = "https://api.open-meteo.com/v1/forecast";
const ESSAIS = 3;

const DAILY_PARAMS = [
    "temperature_2m_max",
    "temperature_2m_min",
    "weather_code",
    "snowfall_sum",
    "precipitation_sum",
    "precipitation_probability_max",
    "wind_speed_10m_max",
    "wind_gusts_10m_max",
    "sunshine_duration",
] as const;

export interface OpenMeteoResponse {
    elevation: number;
    current: { snow_depth: number | null };
    daily: { time: string[] } & Record<(typeof DAILY_PARAMS)[number], number[]>;
}

export function convertirMeteo(station: Station, data: OpenMeteoResponse): StationWeather {
    const { daily } = data;
    const neige = data.current.snow_depth;

    return {
        stationId: station.id,
        elevation: data.elevation,
        // Mètres vers centimètres
        modelSnowDepthCm: neige === null ? null : Math.round(neige * 100),
        daily: daily.time.map((date, i) => ({
            date,
            temperatureMaxC: daily.temperature_2m_max[i],
            temperatureMinC: daily.temperature_2m_min[i],
            weatherCode: daily.weather_code[i],
            snowfallCm: daily.snowfall_sum[i],
            precipitationMm: daily.precipitation_sum[i],
            windSpeedMaxKmh: daily.wind_speed_10m_max[i],
            windGustsMaxKmh: daily.wind_gusts_10m_max[i],
            precipitationProbability: daily.precipitation_probability_max[i],
            // Secondes vers heures
            sunshineDurationH: Math.round(daily.sunshine_duration[i] / 360) / 10,
        })),
    };
}

// Une seule requête suffit pour toutes les stations
export async function fetchWeather(stations: Station[]): Promise<StationWeather[]> {
    const url = new URL(BASE_URL);
    url.searchParams.set("latitude", stations.map((s) => s.lat).join(","));
    url.searchParams.set("longitude", stations.map((s) => s.lon).join(","));
    url.searchParams.set("elevation", stations.map((s) => s.openMeteoElevation).join(","));
    url.searchParams.set("daily", DAILY_PARAMS.join(","));
    url.searchParams.set("current", "snow_depth");
    url.searchParams.set("timezone", "Europe/Paris");
    url.searchParams.set("forecast_days", "7");

    for (let essai = 1; ; essai++) {
        try {
            const reponse = await fetch(url, { signal: AbortSignal.timeout(30000) });
            if (!reponse.ok) throw new Error(`Open-Meteo a répondu ${reponse.status}`);

            const data = (await reponse.json()) as OpenMeteoResponse[];
            if (data.length !== stations.length) throw new Error("Réponse Open-Meteo incomplète");
            return stations.map((station, i) => convertirMeteo(station, data[i]));
        } catch (erreur) {
            if (essai === ESSAIS) throw erreur;
            console.warn(`[météo] Essai ${essai} raté : ${erreur}`);
            await new Promise((suite) => setTimeout(suite, essai * 5000));
        }
    }
}
