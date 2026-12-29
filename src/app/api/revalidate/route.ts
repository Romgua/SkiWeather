import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Appelé la nuit et vers 11h par le cron Vercel : lance une nouvelle construction du site
export async function GET(request: NextRequest) {
    const { CRON_SECRET, DEPLOY_HOOK_URL } = process.env;

    if (!CRON_SECRET || request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
        return NextResponse.json({ error: "Accès refusé" }, { status: 401 });
    }
    if (!DEPLOY_HOOK_URL) {
        console.error("[cron] La variable DEPLOY_HOOK_URL est absente");
        return NextResponse.json({ error: "DEPLOY_HOOK_URL absente" }, { status: 500 });
    }

    const reponse = await fetch(DEPLOY_HOOK_URL, { method: "POST" });
    if (!reponse.ok) {
        console.error(`[cron] Le déploiement a échoué : ${reponse.status}`);
        return NextResponse.json({ error: "Déploiement refusé" }, { status: 502 });
    }
    return NextResponse.json({ deploiement: "lancé" });
}
