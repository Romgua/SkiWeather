"use client";

import { useEffect, useState } from "react";

const HEURES_MAX = 36;

// Prévient le visiteur si la mise à jour de nuit n'a pas eu lieu
export function StaleDataNotice({ generatedAt }: { generatedAt: string }) {
    const [ancien, setAncien] = useState(false);

    useEffect(() => {
        const ageHeures = (Date.now() - new Date(generatedAt).getTime()) / 3600000;
        setAncien(ageHeures > HEURES_MAX);
    }, [generatedAt]);

    if (!ancien) return null;
    return (
        <p role="status" className="mt-3 inline-block rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900">
            La dernière mise à jour de nuit a échoué : ces prévisions ne sont plus à jour.
        </p>
    );
}
