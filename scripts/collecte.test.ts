import assert from "node:assert/strict";
import { test } from "node:test";
import { hasSnowReport } from "../src/lib/scoring";
import { encoreValide } from "../src/lib/fraicheur";
import { convertir, estRecent, lirePageRegion } from "../src/lib/skiinfo";
import { stations } from "../src/lib/stations";

const remontees = (ouvertes: number, total: number) =>
    Array.from({ length: total }, (_, i) => ({ status: i < ouvertes ? 1 : 2 }));

const station = {
    slug: "exemple",
    title: 'Nom avec "guillemets" et {accolade',
    updatedAt: "2026-12-29T08:00:00+00:00",
    status: { openFlag: 1 },
    snow: { base: 90, middle: null, summit: 160, last24: 2, last48: 5, last72: 5 },
    lifts: { open: 3, total: 4, details: null as { status: number }[] | null },
    runs: { open: null, total: 10, details: null },
};

// Même forme que les pages skiinfo : le texte est coupé en plusieurs scripts
function page(donnees: unknown): string {
    const texte = `1:{"resorts":${JSON.stringify({ "1": { data: donnees } })},"autre":1}`;
    const milieu = Math.floor(texte.length / 2);
    return [texte.slice(0, milieu), texte.slice(milieu)]
        .map((t) => `<script>self.__next_f.push([1,${JSON.stringify(t)}])</script>`)
        .join("");
}

test("lit les stations d'une page régionale", () => {
    const releve = convertir("exemple", lirePageRegion(page([station]))[0]);
    assert.equal(releve.snowTop, 160);
    assert.equal(releve.snowMid, null);
    assert.equal(releve.liftsOpen, 3);
    assert.equal(releve.runsOpen, null);
    assert.deepEqual(releve.recentSnowDays, [2, 3, 0]);
});

test("signale une page dont la structure a changé", () => {
    assert.throws(() => lirePageRegion("<html></html>"), /introuvable/);
});

test("la nuit, compte les remontées prévues", () => {
    const lifts = { open: 0, total: 10, details: remontees(8, 10) };
    assert.equal(convertir("exemple", { ...station, lifts }).liftsOpen, 8);
});

test("la nuit, un compteur presque vide devient inconnu", () => {
    const lifts = { open: 1, total: 26, details: remontees(1, 26) };
    assert.equal(convertir("exemple", { ...station, lifts }).liftsOpen, null);
});

test("ignore un relevé de plus de 7 jours", () => {
    const maintenant = Date.parse("2026-12-29T12:00:00Z");
    assert.equal(estRecent("2026-12-28T12:00:00Z", maintenant), true);
    assert.equal(estRecent("2026-04-14T12:00:00Z", maintenant), false);
    assert.equal(estRecent(null, maintenant), false);
});

test("un relevé à zéro partout ne compte pas", () => {
    const snow = { ...station.snow, base: 0, summit: null };
    assert.equal(hasSnowReport(convertir("exemple", { ...station, snow })), false);
});

test("reconnaît une station fermée", () => {
    assert.equal(convertir("exemple", station).closed, false);
    assert.equal(convertir("exemple", { ...station, status: { openFlag: 2 } }).closed, true);
});

test("chaque station est unique et bien placée", () => {
    assert.equal(new Set(stations.map((s) => s.id)).size, stations.length);
    assert.equal(new Set(stations.map((s) => s.slug)).size, stations.length);
    for (const s of stations) {
        assert.ok(s.lat > 42 && s.lat < 49 && s.lon > -1 && s.lon < 8, s.name);
        assert.ok(s.altitudeMin < s.altitudeMax, s.name);
    }
});

test("une collecte prévue a toujours lieu, même après un envoi de code récent", () => {
    // Code envoyé à 0h31, puis cron à 4h05 (heure de Paris)
    assert.equal(encoreValide("2026-12-29T23:31:00Z", new Date("2026-12-30T03:05:00Z")), false);
    // Collecte de nuit à 4h59, puis cron à 11h
    assert.equal(encoreValide("2026-12-30T03:59:00Z", new Date("2026-12-30T10:00:00Z")), false);
});

test("un envoi de code entre deux collectes réutilise les données", () => {
    assert.equal(encoreValide("2026-12-30T03:20:00Z", new Date("2026-12-30T08:00:00Z")), true);
});

test("un nouveau jour impose une nouvelle collecte", () => {
    // 23h30 puis 0h30 à Paris
    assert.equal(encoreValide("2026-12-30T22:30:00Z", new Date("2026-12-30T23:30:00Z")), false);
});
