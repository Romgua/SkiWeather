import type { ScoredStation, StationSummary } from "./types";

// Garde seulement ce que le classement affiche, pour une page légère
export function toSummary({ station, weather, dailyScores, tags, skiinfo }: ScoredStation): StationSummary {
    return {
        slug: station.slug,
        name: station.name,
        massif: station.massif,
        altitudeMin: station.altitudeMin,
        altitudeMax: station.altitudeMax,
        kmPistes: station.kmPistes,
        closed: skiinfo?.closed ?? false,
        tags: tags.slice(0, 2),
        days: weather.daily.map((d, i) => ({
            score: dailyScores[i].score,
            weatherCode: d.weatherCode,
            temperature: Math.round(d.temperatureMaxC),
            snowfallCm: d.snowfallCm,
            wind: Math.round(d.windSpeedMaxKmh),
        })),
    };
}
