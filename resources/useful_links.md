# Liens utiles

Chaque lien a été vérifié le **28 novembre 2026** : réponse HTTP 200 obtenue (`curl`), sauf mention contraire. Les pages HDX répondent 202 aux requêtes automatiques ; leur contenu a été vérifié par l'API HDX (`package_show`). Les articles Wikipédia ont été vérifiés par l'API MediaWiki, car le site limite les requêtes automatiques (429). La page de licence d'OpenStreetMap limite aussi les requêtes automatiques : elle a été ouverte dans un navigateur.

## Le cours

- Data storytelling, DEML 2026-2027 : https://osidenna.github.io/datastory/ (CM 3 SIG, TD 2 QGIS/GeoPandas, CM 4 D3, TD 3 D3)

## D3.js 7 : documentation officielle

| Sujet | Lien |
|---|---|
| Accueil | https://d3js.org/ |
| Charger CSV et JSON (`d3.csv`, `d3.json`) | https://d3js.org/d3-fetch |
| Géographie | https://d3js.org/d3-geo |
| Chemins (`geoPath`, `centroid`) | https://d3js.org/d3-geo/path |
| Projections (`fitSize`, `fitExtent`) | https://d3js.org/d3-geo/projection |
| Equal Earth (`geoEqualEarth`) | https://d3js.org/d3-geo/cylindrical |
| `geoContains`, `geoArea` | https://d3js.org/d3-geo/math |
| Intervalles égaux (`scaleQuantize`) | https://d3js.org/d3-scale/quantize |
| Quantiles (`scaleQuantile`) | https://d3js.org/d3-scale/quantile |
| Seuils (`scaleThreshold`) | https://d3js.org/d3-scale/threshold |
| `scaleSqrt` | https://d3js.org/d3-scale/pow |
| Palettes séquentielles | https://d3js.org/d3-scale-chromatic/sequential |
| Jointure de données (`.join()`) | https://d3js.org/d3-selection/joining |
| Événements | https://d3js.org/d3-selection/events |
| Transitions | https://d3js.org/d3-transition |
| Axes | https://d3js.org/d3-axis |
| Formats et `formatLocale` | https://d3js.org/d3-format |
| Regrouper (`d3.group`, `d3.rollup`, `d3.index`) | https://d3js.org/d3-array/group |
| Bonus A : forces (`forceSimulation`, `forceCollide`) | https://d3js.org/d3-force et https://d3js.org/d3-force/collide |
| Bonus B : brossage | https://d3js.org/d3-brush |

## Cartographie, formats, couleurs, accessibilité

- GeoJSON, RFC 7946 (§ 3.1.6 : sens des anneaux) : https://www.rfc-editor.org/rfc/rfc7946
- ColorBrewer (palettes pour la cartographie, filtre « colorblind safe ») : https://colorbrewer2.org/
- Ruptures naturelles de Jenks : https://en.wikipedia.org/wiki/Jenks_natural_breaks_optimization (pas d'article en français trouvé)
- Symbologie graduée dans QGIS 3.40 : https://docs.qgis.org/3.40/fr/docs/user_manual/working_with_vector/vector_properties.html
- MAUP (problème des unités spatiales modifiables) : https://en.wikipedia.org/wiki/Modifiable_areal_unit_problem (pas d'article en français trouvé)
- Erreur écologique : https://fr.wikipedia.org/wiki/Erreur_%C3%A9cologique (en anglais : https://en.wikipedia.org/wiki/Ecological_fallacy)
- WCAG 2.1, critère 1.4.1 « Utilisation de la couleur » : https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html
- D3 Graph Gallery, carte choroplèthe : https://d3-graph-gallery.com/choropleth.html
- Data to Viz, pièges courants : https://www.data-to-viz.com/caveats.html
- Outils pour inspecter un GeoJSON : https://geojson.io/ et https://mapshaper.org/

## Web et outils

- Serveur local (MDN, en français) : https://developer.mozilla.org/fr/docs/Learn_web_development/Howto/Tools_and_setup/set_up_a_local_testing_server
- `IntersectionObserver` (bonus C, défilement) : https://developer.mozilla.org/fr/docs/Web/API/Intersection_Observer_API
- VS Code : https://code.visualstudio.com/ ; Live Server : https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer
- Skills de relecture de graphiques (TD 3) : https://github.com/holtzy/dataviz-skills

## GitHub (rendu et bonus E)

Liens vérifiés (HTTP 200) lors de l'ajout du rendu par GitHub.

- GitHub Pages : https://docs.github.com/fr/pages/getting-started-with-github-pages/what-is-github-pages
- Source de publication : https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Dépôt modèle : https://docs.github.com/fr/repositories/creating-and-managing-repositories/creating-a-template-repository
- Extension « Markdown PDF » : https://marketplace.visualstudio.com/items?itemName=yzane.markdown-pdf

## Sources et définitions des données

- ANSADE, publications du RGPH 2023 : https://admin.ansade.mr/publications-rgph-5/
- ANSADE, indicateurs par wilaya (page du fichier) : https://admin.ansade.mr/indicateurs-demographiques-et-socioeconomiques-pour-les-wilayas/
- COD-AB Mauritanie (limites) : https://data.humdata.org/dataset/cod-ab-mrt
- COD-PS Mauritanie (population 2022) : https://data.humdata.org/dataset/cod-ps-mrt
- Établissements d'enseignement OSM (HOT) : https://data.humdata.org/dataset/hotosm_mrt_education_facilities
- Licence OpenStreetMap : https://www.openstreetmap.org/copyright
- DHS Program, données : https://dhsprogram.com/data/ ; API : https://api.dhsprogram.com/ ; conditions d'utilisation (fichiers de microdonnées) : https://dhsprogram.com/Data/terms-of-use.cfm
- Bac (rimdata) : https://github.com/binorassocies/rimdata
- BIT, résolution de la 19e CIST sur les statistiques du travail, modifiée par la 21e CIST (2023), § 47 (définition du chômage) : https://www.ilo.org/sites/default/files/wcmsp5/groups/public/---dgreports/---stat/documents/normativeinstrument/wcms_230304.pdf

## Liens non vérifiés

- ILOSTAT, page « Unemployment rate » (https://ilostat.ilo.org/methods/concepts-and-definitions/description-unemployment-rate/) : protégée par une vérification anti-robot (HTTP 403) ; non ouverte. Les séries ILOSTAT de `data/raw/ilo/` ont été obtenues par l'API https://rplumber.ilo.org/.
- Banque mondiale, page de l'indicateur SL.UEM.TOTL.ZS (https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS?locations=MR) : pas de réponse dans le délai ; la valeur de `data/raw/worldbank/` vient de l'API : https://api.worldbank.org/v2/country/MRT/indicator/SL.UEM.TOTL.ZS?format=json
- Observable, exemple de choroplèthe D3 : limité (HTTP 429) ; non cité dans l'énoncé.
