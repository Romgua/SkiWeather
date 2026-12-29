// Prépare public/data/stations.json avant la construction du site.
// Les visiteurs lisent ce fichier : ils n'attendent jamais les sources.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SITE_URL } from "../src/lib/site";
import { estRecent, fetchSkiinfo } from "../src/lib/skiinfo";
import { stations } from "../src/lib/stations";
import type { StationsData } from "../src/lib/types";
import { fetchWeather } from "../src/lib/weather";

const DOSSIER = "public/data";
const FICHIER = `${DOSSIER}/stations.json`;
const HEURES_VALIDES = 6;

function jourParis(date: Date): string {
    return date.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
}

// Données du même jour et de moins de 6 heures : inutile de tout redemander
function encoreValide(donnees: StationsData): boolean {
    const date = new Date(donnees.generatedAt);
    const ageHeures = (Date.now() - date.getTime()) / 3600000;
    return ageHeures < HEURES_VALIDES && jourParis(date) === jourParis(new Date());
}

// Vrai si chaque station a sa météo
function estComplet(donnees: StationsData | null): boolean {
    const connues = new Set(donnees?.weather.map((w) => w.stationId));
    return stations.every((s) => connues.has(s.id));
}

// Données actuellement en ligne, si elles existent
async function lireDonneesEnLigne(): Promise<StationsData | null> {
    try {
        const reponse = await fetch(`${SITE_URL}/data/stations.json`, {
            signal: AbortSignal.timeout(10000),
        });
        return reponse.ok ? ((await reponse.json()) as StationsData) : null;
    } catch {
        return null;
    }
}

function lireDonneesLocales(): StationsData | null {
    return existsSync(FICHIER) ? (JSON.parse(readFileSync(FICHIER, "utf8")) as StationsData) : null;
}

function enregistrer(donnees: StationsData) {
    mkdirSync(DOSSIER, { recursive: true });
    writeFileSync(FICHIER, JSON.stringify(donnees));
}

async function collecter() {
    // En développement, un fichier complet suffit
    const locales = lireDonneesLocales();
    if (process.argv.includes("--si-absent") && estComplet(locales)) return;

    const precedentes = locales ?? (await lireDonneesEnLigne());
    if (precedentes && estComplet(precedentes) && encoreValide(precedentes) && !process.argv.includes("--forcer")) {
        console.log(`[collecte] Données du ${precedentes.generatedAt} réutilisées`);
        enregistrer(precedentes);
        return;
    }

    const [weather, releves] = await Promise.all([fetchWeather(stations), fetchSkiinfo(stations)]);

    // Station sans nouveau relevé : on garde l'ancien s'il est récent
    const recus = new Set(releves.map((r) => r.stationId));
    const gardes = (precedentes?.skiinfo ?? []).filter(
        (r) => !recus.has(r.stationId) && estRecent(r.updatedAt)
    );

    enregistrer({
        generatedAt: new Date().toISOString(),
        weather,
        skiinfo: [...releves, ...gardes],
    });
    console.log(
        `[collecte] ${weather.length} météos, ${releves.length} relevés reçus, ${gardes.length} relevés gardés`
    );
}

// En cas d'échec, la construction s'arrête et l'ancien site reste en ligne
collecter().catch((erreur) => {
    console.error("[collecte] Échec :", erreur);
    process.exit(1);
});
