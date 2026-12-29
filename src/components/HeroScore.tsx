"use client";

import type { DailyScore } from "@/lib/types";
import { useSelectedDay } from "@/lib/use-selected-day";
import { ScoreBadge } from "./ScoreBadge";

// Score du jour choisi dans le classement
export function HeroScore({ dailyScores }: { dailyScores: DailyScore[] }) {
    const [selectedDay] = useSelectedDay(dailyScores.length);
    return <ScoreBadge score={dailyScores[selectedDay].score} size="lg" showLabel onDark />;
}
