# Site web FMERBOZ : atlas, carte interactive et observatoire (v1.0, 20 décembre 2026)

Site **statique** (HTML, CSS, JavaScript) : aucun serveur cartographique ni base de données.
Il s'ouvre directement en double-cliquant sur `index.html` et s'héberge tel quel sur n'importe quel hébergeur web
(GitHub Pages, Netlify, hébergeur mutualisé, serveur de l'ENFI…). Seuls les fonds de carte (OpenStreetMap, Esri, OpenTopoMap)
demandent une connexion Internet ; tout le reste fonctionne hors ligne.

## Pages
| Page | Contenu |
|---|---|
| `index.html` | Accueil : chiffres clés, situation pluviométrique (SPI), accès aux rubriques |
| `atlas.html` | Les 3 atlas (71 planches) : galerie filtrable, visionneuse plein écran (flèches ← →, Échap) ; PDF « sera disponible bientôt » (désactivés le 21/12/2026, à la demande de la fédération) |
| `carte.html` | Carte Leaflet : 12 indicateurs par commune, 4 822 unités sylvopastorales (7 thèmes), 6 rasters de l'atlas, repères (zone d'étude, routes, pistes, oueds, aires protégées, douars, placettes, points remarquables) |
| `observatoire.html` | 3 onglets : sécheresse (SPI-3/6/12 mensuel par commune depuis 1981, export CSV) ; productivité fourragère (herbe, ligneux, glands, ajustement à la pluie) ; élevage (simulateur de capacité bovine + saisie des effectifs, taux de charge et déficit fourrager) |
| `methodes.html` | Sources, méthodes, limites, téléchargements |

## Arborescence
- `data/*.js` : couches et séries (GeoJSON enveloppé dans `FMERBOZ.<nom>`, lisible sans serveur) ; `indicateurs_communes.csv`.
- `img/atlas/<atlas>/` : planches en JPEG (grand format 2000 px et vignette `_v`) ; `img/overlays/` : rasters en PNG (EPSG:4326).
- `lib/` : Leaflet 1.9.4 et Chart.js 4.4.6, copiés localement (pas de CDN).
- `js/config-carte.js` : centre de la carte et **emplacement pour des flux WMS** (QGIS Server, MapServer, GeoServer) à brancher plus tard.
- `scripts/01_donnees.py` (couches, SPI, rasters) et `scripts/02_planches.py` (images des atlas) : chaîne de régénération (Python : geopandas, rasterio, xarray, s3fs, scipy, Pillow).

## Mettre à jour le SPI
Relancer `scripts/01_donnees.py` après téléchargement des précipitations MERRA-2 mensuelles (bucket public `s3://nasa-power`).
Les séries actuelles vont de janvier 1981 à novembre 2026.

## Effectifs du cheptel
Les effectifs saisis dans l'observatoire restent dans le navigateur de chaque utilisateur.
Pour publier des effectifs officiels pour tous, remplir un CSV `commune;effectif_tetes` et l'importer, ou demander leur intégration dans `data/`.

## Publier en ligne (exemple GitHub Pages)
Créer un dépôt, y copier le contenu de ce dossier, puis Settings > Pages > branche `main`. Le site est servi à `https://<compte>.github.io/<dépôt>/`.
