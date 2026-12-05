# TP : Cartographie, visualisation géospatiale et data storytelling avec D3.js

« Où sont les opportunités ? Emploi, éducation, compétences et inégalités géographiques en Mauritanie. »
M2 Data Engineering & Machine Learning, cours *Data storytelling* (2026–2027). Durée : 3 heures.

L'énoncé complet est **`TP_SIG_D3.pdf`**. Ce fichier explique seulement comment ouvrir et lancer le TP.

## Ce qu'il faut

- Un navigateur récent (Chrome, Edge ou Firefox) et sa console (F12).
- VS Code avec l'extension **Live Server** (comme au TD 3), **ou** Python 3 pour lancer un petit serveur.
- Python 3 pour l'outil d'audit des jointures (`tools/audit_join.py`, bibliothèque standard uniquement).
- Pas besoin d'internet : D3.js 7.9.0 est fourni dans `lib/`.

## Rendre son travail

1. Créez votre dépôt GitHub à partir de celui-ci (bouton *Use this template* s'il est proposé), ou créez un dépôt vide et envoyez-y tout le dossier.
2. Travaillez dans `starter/`, rédigez `rapport.md`, rangez vos captures dans `captures/`.
3. Avant la fin de la séance, collez **en commentaire** de la remise le **lien de votre dépôt GitHub** (code et captures). Dans les 48 heures, remettez le **PDF** `rapport_NOM.pdf` (rapport et captures). Détail : section 10 de l'énoncé.
4. Bonus E : déployez avec GitHub Pages (*Settings, Pages*).

## Lancer le TP

Les pages lisent des fichiers dans `data/`. Ouvertes par un double-clic (adresse `file://`), le navigateur bloque ces lectures : **il faut un serveur local, lancé à la racine du dossier `TP_SIG_D3`**.

Avec Python :

```
cd TP_SIG_D3
python -m http.server 8000        # Windows : py -m http.server 8000
```

Puis, dans le navigateur :

| Page | Adresse |
|---|---|
| Votre carte (partie 1) | http://localhost:8000/starter/partie1.html |
| Votre récit (partie 2) | http://localhost:8000/starter/partie2.html |

Avec Live Server : ouvrez le **dossier** `TP_SIG_D3` dans VS Code, cliquez sur *Go Live* et remplacez `8000` par le port affiché (souvent `5500`).

Audit des jointures, dans un terminal à la racine :

```
python tools/audit_join.py
python tools/audit_join.py --table-de-correspondance starter/table_correspondance.csv
```

## Structure

```
TP_SIG_D3/
├── TP_SIG_D3.pdf                  énoncé
├── starter/                       votre point de départ : partie1.* et partie2.*
├── data/
│   ├── DATA_DICTIONARY.md         sources, années, définitions, unités : à lire d'abord
│   ├── dataset.csv                recensement 2023 (RGPH), par wilaya
│   ├── geographic_data.geojson    limites des 15 wilayas (WGS 84, RFC 7946)
│   ├── eds_2019_2021_regions.csv  enquête EDS 2019-2021, par région d'enquête
│   ├── bac_2025_2026_wilaya.csv   résultats du bac, par wilaya et par année
│   ├── etablissements_enseignement_osm.geojson   établissements OpenStreetMap
│   ├── bonus/                     fichier du bonus D
│   ├── interim/                   agrégat intermédiaire du bac
│   └── raw/                       fichiers bruts téléchargés (sources)
├── lib/                           d3.v7.9.0.min.js, jenks.js, geo_utils.js
├── tools/                         audit_join.py (audit des jointures)
├── scripts/aggregate_bac.py       agrégation du bac (fichiers individuels non distribués)
└── resources/useful_links.md      liens vérifiés
```

## Sources des données

Détails, URL, licences et définitions : `data/DATA_DICTIONARY.md`.

- **Recensement 2023** : ANSADE, RGPH 2023, « Indicateurs démographiques et socioéconomiques niveau Wilayas ».
- **Limites** : COD-AB Mauritanie v03, ANSADE / OCHA, via HDX (CC BY-IGO).
- **EDS 2019-2021** : Enquête démographique et de santé, indicateurs régionaux lus avec l'API du DHS Program.
- **Bac 2025-2026** : dépôt public `binorassocies/rimdata` (GPL-3.0), agrégé par wilaya.
- **Établissements d'enseignement** : © contributeurs OpenStreetMap (ODbL), export HOT via HDX.
- **Bonus D** : population 2022 projetée, HDX COD-PS (CC BY-IGO).
- **Chiffres nationaux de comparaison** (`data/raw/`) : ANSADE (enquête emploi T3 2026), ILOSTAT, Banque mondiale.

Toutes les valeurs sont réelles. Aucune donnée n'est synthétique ou estimée par l'équipe pédagogique.
