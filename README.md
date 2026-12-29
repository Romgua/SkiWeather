# OùSkier

Application web de classement et de prévisions des stations de ski françaises. Agrège les données météo, l'enneigement et l'état des remontées mécaniques pour produire un score global (0–100) par station, mis à jour chaque nuit et vers 10h.

## Fonctionnalités

- **Classement** de 181 stations françaises par score de conditions
- **Sélection de date** : re-classe les stations par les conditions prévues sur les 7 prochains jours
- **Comparaison** : vue côte à côte de jusqu'à 3 stations
- **Page de station** : score détaillé, prévisions 7 jours, enneigement, remontées ouvertes, neige récente
- **Tags automatiques** : Jackpot Poudreuse, Grosse Neige, Grand Beau, Vent Fort, etc.
- **SEO** : sitemap dynamique, Open Graph, Twitter Card par station
- **Sécurité** : headers HTTP stricts (X-Frame-Options, X-Content-Type-Options, etc.)

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Framework | Next.js 16 (App Router, pages statiques) |
| Langage | TypeScript 5 |
| CSS | Tailwind CSS 3 |
| Collecte | Script TypeScript lancé avant la construction |
| Déploiement | Vercel (Hobby) |

## Sources de données

| Source | Données | Méthode |
|--------|---------|---------|
| [Open-Meteo](https://open-meteo.com) | Météo 7 jours et hauteur de neige estimée | API REST, une requête pour toutes les stations |
| [skiinfo.fr](https://www.skiinfo.fr) | Hauteur de neige, neige récente, remontées et pistes | Lecture de 6 pages régionales |

## Algorithme de scoring

Le score (0–100) combine 5 critères pondérés :

| Critère | Poids | Description |
|---------|-------|-------------|
| Météo | 30% | Qualité des 3 meilleures journées (ciel + température idéale) |
| Enneigement frais | 25% | Cumul de neige sur 3 jours |
| Manteau neigeux | 25% | Relevé de la station, sinon estimation du modèle météo |
| Remontées | 10% | % de remontées ouvertes, ignoré si inconnu |
| Vent | 10% | Vitesse de vent sur les meilleures journées |

## Stations couvertes (181)

- **Alpes du Nord** : Val Thorens, Tignes, Val d'Isère, Les Arcs, La Plagne, Courchevel, Méribel, Les Menuires, Avoriaz, Chamonix, Flaine, Chamrousse, Les 7 Laux, Les Saisies, Valmorel, Val Cenis...
- **Alpes du Sud** : Serre Chevalier, Alpe d'Huez, Les 2 Alpes, Montgenèvre, Vars, Isola 2000, Auron, Les Orres, Puy-Saint-Vincent...
- **Pyrénées** : Grand Tourmalet, Saint-Lary, Cauterets, Font-Romeu, Les Angles, Peyragudes...
- **Massif Central / Jura / Vosges** : Super Besse, Le Mont-Dore, Le Lioran, Métabief, Les Rousses, La Bresse, Gérardmer...

## Architecture

```
scripts/
├── collecte.ts                     # Prépare public/data/stations.json
└── collecte.test.ts                # Tests de la lecture de skiinfo
src/
├── app/
│   ├── page.tsx                    # Classement
│   ├── comparer/page.tsx           # Comparaison de stations
│   ├── station/[slug]/page.tsx     # Détail d'une station
│   ├── api/revalidate/route.ts     # Appelé par les deux crons
│   ├── sitemap.ts
│   └── robots.ts
├── components/                     # Éléments d'affichage
└── lib/
    ├── data-service.ts             # Lit les données et calcule les scores
    ├── fraicheur.ts                # Dit si les données sont encore valables
    ├── skiinfo.ts                  # Lecture de skiinfo.fr
    ├── weather.ts                  # Client Open-Meteo
    ├── scoring.ts                  # Calcul du score
    ├── stations.ts                 # Liste des stations
    ├── use-selected-day.ts         # Jour choisi dans l'adresse
    └── types.ts
```

## Mises à jour automatiques

Deux crons Vercel, une heure plus tard en été :

- **Entre 4h et 5h** : météo et neige du jour.
- **Entre 10h et 11h** : remontées ouvertes, car beaucoup de compteurs sont à zéro la nuit.

1. Le cron appelle `/api/revalidate`.
2. Cette route appelle le Deploy Hook, qui lance une nouvelle construction du site.
3. `npm run build` collecte les données, puis génère toutes les pages.
4. Le nouveau site remplace l'ancien quand tout est prêt : les visiteurs n'attendent jamais.

Si la météo est indisponible, la construction échoue et l'ancien site reste en ligne.
Si skiinfo est indisponible, les relevés de moins de 7 jours sont gardés.

## Installation locale

**Prérequis :** Node.js 20+

```bash
# Cloner le repo
git clone https://github.com/Romgua/SkiWeather.git
cd SkiWeather

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.local.example .env.local
# Éditer .env.local et renseigner CRON_SECRET

# Lancer en développement
npm run dev
```

L'application est disponible sur `http://localhost:3000`.

## Variables d'environnement

| Variable | Description | Génération |
|----------|-------------|------------|
| `CRON_SECRET` | Protège la route `/api/revalidate` | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `DEPLOY_HOOK_URL` | Adresse qui lance une nouvelle construction | Vercel : `Settings > Git > Deploy Hooks`, branche `main` |

## Déploiement sur Vercel

1. Connecter le repo GitHub sur [vercel.com](https://vercel.com)
2. Créer un Deploy Hook sur la branche `main` dans `Settings > Git`
3. Ajouter `CRON_SECRET` et `DEPLOY_HOOK_URL` dans `Settings > Environment Variables`
4. Déployer : le cron se configure automatiquement avec `vercel.json`

## Commandes

```bash
npm run dev        # Serveur de développement
npm run donnees    # Collecte des données (ajouter "-- --forcer" pour tout redemander)
npm run build      # Collecte puis build de production
npm run start      # Serveur de production
npm run test       # Tests
npm run type-check # Vérification TypeScript
```
