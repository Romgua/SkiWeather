"use client";

import { useState, useMemo, useCallback } from "react";
import type { StationSummary } from "@/lib/types";
import { useSelectedDay } from "@/lib/use-selected-day";
import { StationCard } from "./StationCard";
import { Filters, type FilterState } from "./Filters";
import { DateSelector } from "./DateSelector";
import { RecommendationBanner } from "./RecommendationBanner";
import { CompareBar } from "./CompareBar";

interface StationListProps {
    stations: StationSummary[];
    dates: string[];
}

// Ignore les accents, les tirets et les majuscules
function simplifier(texte: string): string {
    return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function StationList({ stations, dates }: StationListProps) {
    const [selectedDay, selectDay] = useSelectedDay(dates.length);
    const [compareList, setCompareList] = useState<string[]>([]);
    const [filters, setFilters] = useState<FilterState>({
        search: "",
        massif: null,
        minAltitude: null,
    });
    const [showAll, setShowAll] = useState(false);

    const massifs = useMemo(() => {
        const set = new Set(stations.map((s) => s.massif));
        return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
    }, [stations]);

    // Re-trier par score du jour sélectionné + filtrer
    const filtered = useMemo(() => {
        const search = simplifier(filters.search);
        return stations
            .filter((s) => {
                if (search && !simplifier(s.name).includes(search)) return false;
                if (filters.massif && s.massif !== filters.massif) return false;
                if (filters.minAltitude && s.altitudeMax < filters.minAltitude) return false;
                return true;
            })
            .sort(
                (a, b) =>
                    Number(a.closed) - Number(b.closed) || b.days[selectedDay].score - a.days[selectedDay].score
            );
    }, [stations, filters, selectedDay]);

    const displayed = showAll ? filtered : filtered.slice(0, 15);

    const onFilterChange = useCallback((f: FilterState) => {
        setFilters(f);
        setShowAll(false);
    }, []);

    const handleCompareToggle = useCallback((slug: string) => {
        setCompareList((prev) =>
            prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug].slice(0, 3)
        );
    }, []);

    const compareStations = useMemo(
        () => compareList.map((slug) => stations.find((s) => s.slug === slug)!).filter(Boolean),
        [compareList, stations]
    );

    return (
        <div className="space-y-4 pb-24">
            {/* Sélecteur de date */}
            <DateSelector
                selectedDay={selectedDay}
                onSelectDay={(day) => {
                    selectDay(day);
                    setShowAll(false);
                }}
                dates={dates}
            />

            {/* Bandeau recommandation */}
            <RecommendationBanner stations={stations} dates={dates} selectedDay={selectedDay} />

            {/* Filtres */}
            <Filters massifs={massifs} onFilterChange={onFilterChange} />

            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                    {filtered.length} station{filtered.length > 1 ? "s" : ""}
                    {filters.massif ? ` · ${filters.massif}` : ""}
                </p>
                {compareList.length > 0 && (
                    <p className="text-xs text-blue-600 font-medium">
                        {compareList.length} sélectionné{compareList.length > 1 ? "s" : ""} pour comparaison
                    </p>
                )}
            </div>

            {/* Liste */}
            <div className="space-y-2.5">
                {displayed.map((scored, i) => (
                    <StationCard
                        key={scored.slug}
                        station={scored}
                        rank={i + 1}
                        dayIndex={selectedDay}
                        isComparing={compareList.includes(scored.slug)}
                        canAddToCompare={compareList.length < 3}
                        onCompareToggle={handleCompareToggle}
                    />
                ))}
            </div>

            {!showAll && filtered.length > 15 && (
                <div className="flex justify-center pt-2">
                    <button
                        onClick={() => setShowAll(true)}
                        className="rounded-xl px-6 py-3 text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all"
                    >
                        Voir les {filtered.length - 15} stations restantes
                    </button>
                </div>
            )}

            {filtered.length === 0 && (
                <div className="card p-12 text-center">
                    <p className="text-4xl mb-3">🏔️</p>
                    <p className="text-slate-500">Aucune station ne correspond aux filtres sélectionnés</p>
                </div>
            )}

            {/* Barre de comparaison flottante */}
            <CompareBar
                selected={compareStations}
                onRemove={(slug) => setCompareList((prev) => prev.filter((s) => s !== slug))}
                onClear={() => setCompareList([])}
            />
        </div>
    );
}
