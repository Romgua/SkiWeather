import type { SkiinfoData, Station } from "./types";

// Une page skiinfo par région contient toutes ses stations
const PAUSE_MS = 1000;
const JOURS_MAX = 7;
// 2 : fermée, 3 : fermée temporairement, 6 : fermée définitivement
const STATUTS_FERMES = [2, 3, 6];

interface Compteur {
    open: number | null;
    total: number | null;
    details: { status: number }[] | null;
}

interface StationSkiinfo {
    slug: string;
    updatedAt: string | null;
    status: { openFlag: number } | null;
    snow: Record<"base" | "middle" | "summit" | "last24" | "last48" | "last72", number | null>;
    lifts: Compteur;
    runs: Compteur;
}

// Retourne le texte d'un objet JSON complet qui commence à la position donnée
function extraireObjet(texte: string, debut: number): string {
    let niveau = 0;
    let dansTexte = false;
    for (let i = debut; i < texte.length; i++) {
        const c = texte[i];
        if (dansTexte) {
            if (c === "\\") i++;
            else if (c === '"') dansTexte = false;
        } else if (c === '"') dansTexte = true;
        else if (c === "{") niveau++;
        else if (c === "}" && --niveau === 0) return texte.slice(debut, i + 1);
    }
    throw new Error("Objet JSON incomplet");
}

// Lit les stations cachées dans les scripts de la page
export function lirePageRegion(html: string): StationSkiinfo[] {
    const morceaux = html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g);
    const texte = Array.from(morceaux, (m) => JSON.parse(m[1]) as string).join("");

    const cle = '"resorts":';
    const position = texte.indexOf(cle + '{"');
    if (position === -1) throw new Error("Liste des stations introuvable");

    const groupes = JSON.parse(extraireObjet(texte, position + cle.length)) as Record<
        string,
        { data?: StationSkiinfo[] }
    >;
    return Object.values(groupes).flatMap((groupe) => groupe.data ?? []);
}

// Compte ce qui est ouvert ou prévu à l'ouverture (statut 1).
// La nuit, un compteur en direct tombe presque à zéro : on répond alors "inconnu".
function compterOuverts({ open, total, details }: Compteur): number | null {
    if (!total) return null;
    if (!details) return open;
    const ouverts = Math.min(details.filter((d) => d.status === 1).length, total);
    return ouverts < total * 0.1 ? null : ouverts;
}

export function estRecent(date: string | null, maintenant = Date.now()): boolean {
    if (!date) return false;
    return maintenant - new Date(date).getTime() < JOURS_MAX * 24 * 3600 * 1000;
}

function estFermee(brut: StationSkiinfo): boolean {
    return STATUTS_FERMES.includes(brut.status?.openFlag ?? 0);
}

// Efface les mesures trop anciennes et garde le reste
function sansMesures(brut: StationSkiinfo): StationSkiinfo {
    const vide = { open: null, details: null };
    return {
        ...brut,
        snow: { base: null, middle: null, summit: null, last24: null, last48: null, last72: null },
        lifts: { ...brut.lifts, ...vide },
        runs: { ...brut.runs, ...vide },
    };
}

export function convertir(stationId: string, brut: StationSkiinfo): SkiinfoData {
    const { base, middle, summit, last24, last48, last72 } = brut.snow;
    const jour1 = last24 ?? 0;
    const jour2 = Math.max(0, (last48 ?? jour1) - jour1);
    const jour3 = Math.max(0, (last72 ?? jour1 + jour2) - jour1 - jour2);

    return {
        stationId,
        updatedAt: brut.updatedAt ?? "",
        closed: estFermee(brut),
        snowBase: base,
        snowMid: middle,
        snowTop: summit,
        recentSnowDays: [jour1, jour2, jour3],
        recentSnowTotal: jour1 + jour2 + jour3,
        liftsOpen: compterOuverts(brut.lifts),
        liftsTotal: brut.lifts.total ?? 0,
        runsOpen: compterOuverts(brut.runs),
        runsTotal: brut.runs.total ?? 0,
    };
}

// Lit les pages des régions, une par une pour ménager le site
export async function fetchSkiinfo(stations: Station[]): Promise<SkiinfoData[]> {
    const resultats: SkiinfoData[] = [];
    const regions = new Set(stations.map((s) => s.skiinfoRegion));

    for (const region of regions) {
        try {
            const reponse = await fetch(`https://www.skiinfo.fr/${region}/bulletin-neige`, {
                headers: { "User-Agent": "ski-meteo.vercel.app", "Accept-Language": "fr-FR" },
                signal: AbortSignal.timeout(20000),
            });
            if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);

            const parSlug = new Map(lirePageRegion(await reponse.text()).map((s) => [s.slug, s]));
            for (const station of stations.filter((s) => s.skiinfoRegion === region)) {
                const brut = parSlug.get(station.skiinfoSlug);
                if (!brut) console.warn(`[skiinfo] ${station.name} absente de la page ${region}`);
                else if (estRecent(brut.updatedAt)) resultats.push(convertir(station.id, brut));
                else if (estFermee(brut)) resultats.push(convertir(station.id, sansMesures(brut)));
                else console.warn(`[skiinfo] ${station.name} : relevé trop ancien (${brut.updatedAt})`);
            }
        } catch (erreur) {
            console.warn(`[skiinfo] Région ${region} ignorée : ${erreur}`);
        }
        await new Promise((suite) => setTimeout(suite, PAUSE_MS));
    }
    return resultats;
}
