// Doit rester plus court que l'écart entre les deux collectes du jour (nuit et 10h)
const HEURES_VALIDES = 4;

function jourParis(date: Date): string {
    return date.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
}

// Données récentes et du même jour : inutile de tout redemander
export function encoreValide(generatedAt: string, maintenant = new Date()): boolean {
    const date = new Date(generatedAt);
    const ageHeures = (maintenant.getTime() - date.getTime()) / 3600000;
    return ageHeures < HEURES_VALIDES && jourParis(date) === jourParis(maintenant);
}
