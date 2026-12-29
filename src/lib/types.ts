// ============================================================
// TYPES — OùSkier
// ============================================================

export type Massif =
  | "Mont-Blanc"
  | "Tarentaise"
  | "Vanoise"
  | "Beaufortain"
  | "Aravis"
  | "Chablais"
  | "Giffre"
  | "Belledonne"
  | "Grandes Rousses"
  | "Oisans"
  | "Serre Chevalier"
  | "Écrins"
  | "Queyras"
  | "Ubaye" 
  | "Maurienne"
  | "Mercantour"
  | "Vercors"
  | "Chartreuse"
  | "Dévoluy"
  | "Pyrénées Centrales"
  | "Pyrénées Orientales"
  | "Pyrénées Atlantiques"
  | "Jura"
  | "Vosges"
  | "Massif Central";

export type Region =
  | "Auvergne-Rhône-Alpes"
  | "Provence-Alpes-Côte d'Azur"
  | "Occitanie"
  | "Nouvelle-Aquitaine"
  | "Bourgogne-Franche-Comté"
  | "Grand Est";

export interface Station {
  id: string;
  name: string;
  slug: string;
  massif: string;
  region: string;
  lat: number;
  lon: number;
  altitudeMin: number;
  altitudeMax: number;
  // null : longueur inconnue
  kmPistes: number | null;
  openMeteoElevation: number;
  skiinfoSlug: string;
  skiinfoRegion: string;
}

export interface DailyForecast {
  date: string;
  temperatureMaxC: number;
  temperatureMinC: number;
  weatherCode: number;
  snowfallCm: number;
  precipitationMm: number;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number;
  precipitationProbability: number;
  sunshineDurationH: number;
}

export interface StationWeather {
  stationId: string;
  daily: DailyForecast[];
  elevation: number;
  // Hauteur de neige estimée par le modèle météo
  modelSnowDepthCm: number | null;
}

export type WeatherCategory =
  | "clear"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "thunderstorm";

export interface WeatherDescription {
  label: string;
  icon: string;
  category: WeatherCategory;
}

export interface ScoreBreakdown {
  total: number;
  snow: number;
  snowpack: number;
  weather: number;
  wind: number;
  // null : ouverture inconnue
  opening: number | null;
}

export interface DailyScore {
  date: string;
  score: number;
  snowScore: number;
  weatherScore: number;
  windScore: number;
}

export interface StationTag {
  id: string;
  label: string;
  emoji: string;
  color: string;
  priority: number;
}

export interface ScoredStation {
  station: Station;
  weather: StationWeather;
  score: ScoreBreakdown;
  dailyScores: DailyScore[];
  tags: StationTag[];
  skiinfo: SkiinfoData | null;
}

// Version légère d'une station, pour le classement
export interface StationSummary {
  slug: string;
  name: string;
  massif: string;
  altitudeMin: number;
  altitudeMax: number;
  kmPistes: number | null;
  closed: boolean;
  tags: StationTag[];
  days: {
    score: number;
    weatherCode: number;
    temperature: number;
    snowfallCm: number;
    wind: number;
  }[];
}

// Relevé publié par la station. null : valeur non communiquée
export interface SkiinfoData {
    stationId: string;
    updatedAt: string;
    closed: boolean;
    // Hauteurs de neige en cm
    snowBase: number | null;
    snowMid: number | null;
    snowTop: number | null;
    // Neige tombée hier, avant-hier et le jour d'avant
    recentSnowDays: number[];
    recentSnowTotal: number;
    liftsOpen: number | null;
    liftsTotal: number;
    runsOpen: number | null;
    runsTotal: number;
}

// Contenu de public/data/stations.json
export interface StationsData {
    generatedAt: string;
    weather: StationWeather[];
    skiinfo: SkiinfoData[];
}
