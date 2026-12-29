import donneesBrutes from "../../public/data/stations.json";
import { scoreStation } from "./scoring";
import { stations } from "./stations";
import type { ScoredStation, StationsData } from "./types";

// Fichier préparé par scripts/collecte.ts
const donnees = donneesBrutes as StationsData;

const meteos = new Map(donnees.weather.map((m) => [m.stationId, m]));
const releves = new Map(donnees.skiinfo.map((r) => [r.stationId, r]));

const stationsNotees: ScoredStation[] = stations
    .flatMap((station) => {
        const meteo = meteos.get(station.id);
        return meteo ? [scoreStation(station, meteo, releves.get(station.id) ?? null)] : [];
    })
    // Stations fermées à la fin
    .sort(
        (a, b) =>
            Number(a.skiinfo?.closed ?? false) - Number(b.skiinfo?.closed ?? false) ||
            b.score.total - a.score.total
    );

export const generatedAt = donnees.generatedAt;

export function getScoredStations(): ScoredStation[] {
    return stationsNotees;
}

export function getScoredStationBySlug(slug: string): ScoredStation | null {
    return stationsNotees.find((s) => s.station.slug === slug) ?? null;
}
