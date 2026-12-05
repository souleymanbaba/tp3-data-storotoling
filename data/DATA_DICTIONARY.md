# Dictionnaire des données : TP « Où sont les opportunités ? »

Toutes les valeurs sont **réelles** et proviennent des sources citées. Aucune n'a été estimée, interpolée ou répartie par l'équipe pédagogique. Les fichiers sont encodés en **UTF-8**, séparateur virgule, point décimal. Une cellule vide signifie que la source ne donne pas de valeur. Elle ne signifie pas zéro.

Les fichiers ont été produits par un script de l'équipe pédagogique (non distribué) à partir des fichiers bruts de `data/raw/` (téléchargés le 28 novembre 2026). Le script ne corrige pas les données : il choisit des colonnes, les renomme et les arrondit.

**Mesuré ou estimé ?**
- **M** : valeur mesurée sur toute la population (recensement) ou comptée (résultats d'examen).
- **E** : estimation à partir d'un échantillon (enquête). Elle a une marge d'erreur que le fichier ne donne pas.

---

## 1. `geographic_data.geojson` : limites des 15 wilayas

| Champ | Contenu |
|---|---|
| Source | COD-AB Mauritanie, version 03 : limites produites par l'ANSADE, publiées par OCHA sur HDX. https://data.humdata.org/dataset/cod-ab-mrt |
| Date | Limites créées le 31 octobre 2024 ; jeu revu le 30 octobre 2025 |
| Licence | CC BY-IGO (citer « ANSADE / OCHA ») |
| Couverture | 15 wilayas (niveau administratif 1) |
| SCR | **WGS 84, longitude puis latitude en degrés décimaux** (EPSG:4326, ordre des axes « CRS84 » imposé par la norme GeoJSON) |
| Norme | GeoJSON RFC 7946. Anneaux extérieurs dans le sens **antihoraire**, comme l'exige la norme. d3-geo attend le sens inverse : voir `lib/geo_utils.js`. |
| Simplification | Simplification « de couverture » (les frontières communes restent communes : ni trou, ni chevauchement), tolérance 0,01° (environ 1 km) ; coordonnées arrondies à 4 décimales (environ 11 m). 1 389 sommets au lieu de 9 433. Surfaces conservées à 0,6 % près. |

Propriétés de chaque entité :

| Propriété | Description | Type |
|---|---|---|
| `adm1_pcode` | Code administratif (P-code) de la wilaya dans COD-AB v03 | texte |
| `adm1_name` | Nom de la wilaya dans COD-AB v03 | texte |
| `area_sqkm` | Superficie en km², **calculée par la source** sur les limites non simplifiées | nombre |

---

## 2. `dataset.csv` : recensement 2023 (RGPH 2023), indicateurs par wilaya

| Champ | Contenu |
|---|---|
| Source | ANSADE, 5e Recensement général de la population et de l'habitat (RGPH 2023), fichier « Indicateurs démographiques et socioéconomiques niveau Wilayas ». Page : https://admin.ansade.mr/indicateurs-demographiques-et-socioeconomiques-pour-les-wilayas/ ; fichier : https://ansade.mr/wp-content/uploads/2024/08/Indicateurs-demographiques-et-socioeconomiques_Wilaya1408.xlsx |
| Date | Dénombrement du 25 décembre 2023 au 8 janvier 2024 ; fichier publié en août 2024 |
| Licence | Aucune licence indiquée sur la page de l'ANSADE (citer la source) |
| Lignes | 16, dans l'ordre de la source |
| Clé | `wilaya`, écrite comme dans la source |
| Nature | **M** (recensement) ; les réponses sur l'activité, l'emploi et l'éducation sont **déclarées** par les ménages |

Arrondis appliqués : effectifs à 2 décimales (la source donne des effectifs non entiers) ; pourcentages à 2 décimales ; proportions à 4 décimales.

| Colonne | Description (d'après les libellés de la source) | Unité |
|---|---|---|
| `wilaya` | Unité géographique | texte |
| `population` | Population résidente | personnes |
| `part_femmes` | Part des femmes dans la population | proportion (0 à 1) |
| `pop_6_11` | Population de 6 à 11 ans | personnes |
| `taux_scolarisation_6_11` | « Taux de scolarisation des 6-11 ans en 2023/2024 » | proportion (0 à 1) |
| `pop_15_plus` | Population de 15 ans et plus | personnes |
| `taux_analphabetisme_15_plus` | « Taux d'analphabétisme des 15 ans et plus » | proportion (0 à 1) |
| `pop_10_plus` | Population de 10 ans et plus | personnes |
| `part_aucun_niveau_10_plus` | Part sans aucun niveau d'études dans l'enseignement général (population de 10 ans et plus) | proportion (0 à 1) |
| `part_universite_10_plus` | Part dont le niveau d'études est « Université » (même population) | proportion (0 à 1) |
| `pop_14_64` | Population de 14 à 64 ans (âge de travailler, définition ANSADE) | personnes |
| `actifs_14_64` | Population active de 14 à 64 ans (occupés + chômeurs) | personnes |
| `occupes_14_64` | Population occupée de 14 à 64 ans | personnes |
| `taux_activite_14_64` | Actifs ÷ population de 14 à 64 ans | % (0 à 100) |
| `taux_occupation_14_64` | Occupés ÷ population de 14 à 64 ans | % (0 à 100) |
| `taux_chomage_14_64` | Chômeurs ÷ actifs, 14 à 64 ans | % (0 à 100) |
| `taux_activite_14_64_hommes` | Taux d'activité, hommes | % (0 à 100) |
| `taux_chomage_14_64_hommes` | Taux de chômage, hommes | % (0 à 100) |
| `taux_activite_14_64_femmes` | Taux d'activité, femmes | % (0 à 100) |
| `taux_chomage_14_64_femmes` | Taux de chômage, femmes | % (0 à 100) |
| `population_urbaine` | Population du milieu urbain | personnes |
| `population_rurale` | Population du milieu rural | personnes |
| `taux_chomage_14_64_urbain` | Taux de chômage, milieu urbain | % (0 à 100) |
| `taux_chomage_14_64_rural` | Taux de chômage, milieu rural | % (0 à 100) |
| `annee` | Année du recensement | année |
| `source` | Source | texte |

Définitions détaillées (méthode du chômage, de l'analphabétisme, de la scolarisation) : rapports thématiques du RGPH 2023, notamment « Thème 6 : Education… » et « Thème 7 : Caractéristiques socioéconomiques », listés sur https://admin.ansade.mr/publications-rgph-5/. L'équipe pédagogique n'a pas lu ces rapports en entier : citez la définition comme « d'après le libellé du fichier ».

---

## 3. `eds_2019_2021_regions.csv` : Enquête démographique et de santé 2019-2021

| Champ | Contenu |
|---|---|
| Source | Enquête démographique et de santé (EDS, en anglais DHS) Mauritanie 2019-21, réalisée par l'Office national de la statistique (aujourd'hui ANSADE) avec le DHS Program. Valeurs lues avec l'API publique du DHS Program : https://api.dhsprogram.com/rest/dhs/data?countryIds=MR&surveyIds=MR2020DHS&breakdown=subnational |
| Date | Terrain du 1er novembre 2019 au 1er avril 2021 (rapport publié en avril 2022) |
| Conditions | Les conditions d'utilisation du DHS Program (https://dhsprogram.com/Data/terms-of-use.cfm, lues le 28 novembre 2026) portent sur les fichiers de microdonnées téléchargés. Ce fichier ne contient que des indicateurs agrégés publiés par l'API publique, les mêmes que dans le rapport de l'enquête. C'est notre lecture, pas un avis juridique : citez la source. |
| Échantillon | 11 658 ménages, 15 714 femmes de 15 à 49 ans, 5 673 hommes de 15 à 59 ans (métadonnées de l'API) |
| Lignes | 14 régions de l'enquête |
| Clé | `region_eds`, écrite comme dans la source |
| Nature | **E** (enquête par sondage). L'API ne fournit pas d'intervalle de confiance pour ces indicateurs. |

| Colonne | Description (libellé DHS traduit) | Unité |
|---|---|---|
| `region_eds` | Région de l'enquête | texte |
| `alphabetisation_femmes_15_49` | Femmes interrogées qui savent lire (test de lecture d'une phrase) | % |
| `alphabetisation_hommes_15_59` | Hommes interrogés qui savent lire | % |
| `effectif_non_pondere_femmes` | Nombre de femmes interrogées dans la région (non pondéré) | personnes |
| `effectif_non_pondere_hommes` | Nombre d'hommes interrogés dans la région (non pondéré) | personnes |
| `internet_12_mois_femmes_15_49` | Femmes ayant utilisé internet au cours des 12 derniers mois | % |
| `internet_12_mois_hommes_15_59` | Hommes ayant utilisé internet au cours des 12 derniers mois | % |
| `frequentation_nette_primaire` | Taux net de fréquentation scolaire au primaire (enfants d'âge primaire) | % |
| `frequentation_nette_secondaire` | Taux net de fréquentation scolaire au secondaire | % |
| `sans_instruction_6_plus` | Population des ménages de 6 ans et plus sans instruction | % |
| `annee` | Période de l'enquête | texte |
| `source` | Source | texte |

---

## 4. `bac_2025_2026_wilaya.csv` : résultats du baccalauréat

| Champ | Contenu |
|---|---|
| Source | Dépôt public https://github.com/binorassocies/rimdata (`data/bac/`), licence GPL-3.0. Selon le README du dépôt, les résultats 2026 viennent du portail du ministère de l'Éducation. Agrégés par wilaya avec `scripts/aggregate_bac.py` (les fichiers individuels ne sont pas distribués). |
| Date | Sessions 2025 et 2026 |
| Lignes | Une ligne par wilaya **et par année** |
| Clé | `wilaya` (+ `annee`) |
| Nature | **M** (décisions officielles d'examen) |

| Colonne | Description | Unité |
|---|---|---|
| `wilaya` | Wilaya indiquée dans le fichier source pour le candidat | texte |
| `annee` | Session | année |
| `inscrits` | Lignes du fichier source pour cette wilaya et cette année | candidats |
| `absents_ou_annules` | Décisions « Absent » ou « Annule » (ces catégories n'existent que dans le fichier 2026) | candidats |
| `presents` | `inscrits` − `absents_ou_annules` | candidats |
| `admis` | Décisions « Admis » | candidats |
| `taux_admis_sur_inscrits` | 100 × `admis` ÷ `inscrits` | % |
| `taux_admis_sur_presents` | 100 × `admis` ÷ `presents` | % |
| `source` | Source | texte |

---

## 5. `etablissements_enseignement_osm.geojson` : établissements d'enseignement (OpenStreetMap)

| Champ | Contenu |
|---|---|
| Source | Export HOT de la couche « Education Facilities » de la Mauritanie : https://data.humdata.org/dataset/hotosm_mrt_education_facilities ; données © contributeurs OpenStreetMap |
| Date | Export du 4 novembre 2026 |
| Licence | ODbL (citer « © contributeurs OpenStreetMap ») |
| Entités | 656 points |
| SCR | WGS 84, longitude puis latitude (CRS84) |
| Nature | Cartographie collaborative par des bénévoles. Un objet présent est un objet que quelqu'un a cartographié ; un objet absent n'est pas forcément inexistant. |
| Transformations | Les objets cartographiés comme des surfaces (bâtiments, enceintes) sont remplacés par un point situé à l'intérieur de la surface (`representative_point`). Les champs administratifs de l'export (wilaya, moughataa, commune) ont été **retirés** : c'est à vous de faire la jointure spatiale. |

| Propriété | Description |
|---|---|
| `osm_id` | Identifiant OpenStreetMap (`node/…`, `way/…`, `relation/…`) |
| `nom` | Nom en caractères latins s'il existe, sinon nom d'origine ; vide pour 412 points |
| `amenity` | Type d'établissement selon OSM : `school`, `university`, `college`, `kindergarten`, ou vide |
| `building` | Valeur du champ `building` d'OSM, souvent vide |
| `geometrie_origine` | Géométrie de l'export avant conversion : `Point` (124) ou `Polygon` (532) |

---

## 6. `bonus/population_2022_codps.csv` : pour le bonus D uniquement

| Champ | Contenu |
|---|---|
| Source | HDX, « Mauritania - Subnational Population Statistics » (COD-PS) : https://data.humdata.org/dataset/cod-ps-mrt ; UNFPA, d'après le recensement de l'Office national de la statistique |
| Date | Année de référence 2022 (projection) |
| Licence | CC BY-IGO |
| Lignes | 13 unités administratives |
| Nature | **E** (projection démographique) |

| Colonne | Description |
|---|---|
| `ADM1_EN` | Nom de l'unité dans ce fichier |
| `ADM1_PCODE` | P-code de l'unité dans ce fichier |
| `year` | Année de référence |
| `T_TL`, `F_TL`, `M_TL` | Population totale, féminine, masculine |

---

## 7. Fichiers bruts et scripts

- `data/raw/` : fichiers tels que téléchargés (XLSX du RGPH, réponses JSON de l'API DHS, GeoJSON COD-AB, CSV ILOSTAT, Banque mondiale et COD-PS, PDF en arabe de l'enquête emploi trimestrielle T3 2026 de l'ANSADE). L'export OSM brut n'est pas distribué aux étudiants : il contient déjà la wilaya de chaque point.
- `tools/audit_join.py` : audit des jointures (lignes, clés sans correspondance, doublons, valeurs manquantes, jointure interne ou à gauche, jointure spatiale).
