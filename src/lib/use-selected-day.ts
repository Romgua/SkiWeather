"use client";

import { useCallback, useEffect, useState } from "react";

// Jour choisi, gardé dans l'adresse (?day=2).
// Il est lu dans le navigateur pour que la page reste statique.
export function useSelectedDay(nombreJours: number) {
    const [selectedDay, setSelectedDay] = useState(0);

    useEffect(() => {
        const jour = Number(new URLSearchParams(window.location.search).get("day"));
        if (Number.isInteger(jour) && jour > 0 && jour < nombreJours) setSelectedDay(jour);
    }, [nombreJours]);

    const selectDay = useCallback((jour: number) => {
        setSelectedDay(jour);
        const url = new URL(window.location.href);
        if (jour === 0) url.searchParams.delete("day");
        else url.searchParams.set("day", String(jour));
        window.history.replaceState(null, "", url);
    }, []);

    return [selectedDay, selectDay] as const;
}
