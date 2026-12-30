import { crons } from "../../vercel.json";

// Heures UTC des collectes, lues dans les crons ("0 3 * * *" donne 3)
const HEURES_COLLECTE = crons.map((cron) => Number(cron.schedule.split(" ")[1]));

function jourParis(date: Date): string {
    return date.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
}

// Données du même jour, sans collecte prévue depuis : inutile de tout redemander
export function encoreValide(generatedAt: string, maintenant = new Date()): boolean {
    const date = new Date(generatedAt);
    const collectePassee = HEURES_COLLECTE.some((heure) => {
        const collecte = new Date(maintenant).setUTCHours(heure, 0, 0, 0);
        return date.getTime() < collecte && collecte <= maintenant.getTime();
    });
    return !collectePassee && jourParis(date) === jourParis(maintenant);
}
