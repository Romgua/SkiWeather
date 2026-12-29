import type { MetadataRoute } from "next";
import { generatedAt } from "@/lib/data-service";
import { SITE_URL } from "@/lib/site";
import { stations } from "@/lib/stations";

export default function sitemap(): MetadataRoute.Sitemap {
    const stationEntries: MetadataRoute.Sitemap = stations.map((station) => ({
        url: `${SITE_URL}/station/${station.slug}`,
        lastModified: generatedAt,
        changeFrequency: "daily",
        priority: 0.8,
    }));

    return [
        {
            url: SITE_URL,
            lastModified: generatedAt,
            changeFrequency: "daily",
            priority: 1.0,
        },
        ...stationEntries,
    ];
}
