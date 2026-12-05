"""Audit des jointures du TP (bibliothèque standard Python uniquement).

Usage (depuis la racine TP_SIG_D3) :
    python -I tools/audit_join.py                 # jointures « naïves » sur les noms, telles que fournies
    python -I tools/audit_join.py --table-de-correspondance FICHIER.csv
          # même audit après passage par une table de correspondance de noms
          # (colonnes : nom_source,nom_geo ; une ligne par nom à convertir)

Affiche, pour chaque tableau joint aux limites des wilayas (data/geographic_data.geojson) :
  - le nombre de lignes et de clés distinctes de chaque côté ;
  - les clés sans correspondance, dans les deux sens ;
  - les clés en double ;
  - les valeurs manquantes (cellules vides) par colonne ;
  - le nombre de lignes d'une jointure interne et d'une jointure à gauche
    (à gauche = on garde toutes les wilayas de la carte).
Puis la jointure spatiale points (établissements OSM) → polygones (wilayas).
"""
import sys
sys.stdout.reconfigure(encoding="utf-8")  # console Windows (cp1252) : forcer l'UTF-8
import argparse
import collections
import csv
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

TABLES = [
    ("data/dataset.csv (RGPH 2023)", DATA / "dataset.csv", "wilaya"),
    ("data/eds_2019_2021_regions.csv (EDS 2019-2021)", DATA / "eds_2019_2021_regions.csv", "region_eds"),
    ("data/bac_2025_2026_wilaya.csv (bac)", DATA / "bac_2025_2026_wilaya.csv", "wilaya"),
]


def titre(t):
    print("\n" + "=" * 78 + "\n" + t + "\n" + "=" * 78)


def charger_geo():
    geo = json.loads((DATA / "geographic_data.geojson").read_text(encoding="utf-8"))
    return geo, [f["properties"]["adm1_name"] for f in geo["features"]]


def audit_table(nom, chemin, cle, cles_geo, correspondance):
    titre(nom)
    lignes = list(csv.DictReader(open(chemin, encoding="utf-8")))
    cles = [correspondance.get(l[cle], l[cle]) for l in lignes]
    compte = collections.Counter(cles)
    compte_geo = collections.Counter(cles_geo)
    print(f"Lignes : {len(lignes)} ; clés distinctes : {len(compte)} (colonne « {cle} »)")
    print(f"Polygones : {len(cles_geo)} ; clés distinctes : {len(compte_geo)} (propriété « adm1_name »)")

    doublons = {k: n for k, n in compte.items() if n > 1}
    print(f"Clés en double dans le tableau : {len(doublons)}" + (f" -> {doublons}" if doublons else ""))

    sans_geo = sorted(set(compte) - set(compte_geo))
    sans_donnee = sorted(set(compte_geo) - set(compte))
    print(f"Clés du tableau absentes de la carte ({len(sans_geo)}) : {sans_geo}")
    print(f"Wilayas de la carte absentes du tableau ({len(sans_donnee)}) : {sans_donnee}")

    vides = {col: sum(1 for l in lignes if l[col].strip() == "") for col in lignes[0]}
    vides = {c: n for c, n in vides.items() if n}
    print(f"Cellules vides par colonne : {vides if vides else 'aucune'}")

    interne = sum(compte.get(k, 0) for k in cles_geo)
    gauche = sum(max(1, compte.get(k, 0)) for k in cles_geo)
    print(f"Jointure interne (carte x tableau)     : {interne} lignes")
    print(f"Jointure à gauche (toutes les wilayas) : {gauche} lignes, dont {len(sans_donnee)} sans donnée")
    if interne != len(cles_geo) or gauche != len(cles_geo):
        print("  -> le résultat n'a pas exactement une ligne par wilaya : à examiner avant de cartographier.")


# --- Jointure spatiale : point dans polygone (lancer de rayon, anneaux intérieurs compris) ---
def dans_anneau(x, y, anneau):
    dedans = False
    for (x1, y1), (x2, y2) in zip(anneau, anneau[1:]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            dedans = not dedans
    return dedans


def dans_polygone(x, y, geometrie):
    polys = [geometrie["coordinates"]] if geometrie["type"] == "Polygon" else geometrie["coordinates"]
    for poly in polys:
        if dans_anneau(x, y, poly[0]) and not any(dans_anneau(x, y, trou) for trou in poly[1:]):
            return True
    return False


def audit_spatial(geo):
    titre("Jointure spatiale : data/etablissements_enseignement_osm.geojson -> wilayas")
    points = json.loads((DATA / "etablissements_enseignement_osm.geojson").read_text(encoding="utf-8"))["features"]
    par_wilaya = collections.Counter()
    par_type = collections.defaultdict(collections.Counter)
    hors = []
    for p in points:
        x, y = p["geometry"]["coordinates"]
        cible = next((f["properties"]["adm1_name"] for f in geo["features"] if dans_polygone(x, y, f["geometry"])), None)
        if cible is None:
            hors.append(p["properties"]["osm_id"])
        else:
            par_wilaya[cible] += 1
            par_type[cible][p["properties"]["amenity"]] += 1
    print(f"Points : {len(points)} ; dans une wilaya : {len(points) - len(hors)} ; hors de tout polygone : {len(hors)}")
    if hors:
        print(f"  identifiants hors polygone : {hors}")
    print(f"Points dont « amenity » est vide : {sum(1 for p in points if not p['properties']['amenity'])}")
    print("Points par wilaya (n:1) ; wilayas à 0 point incluses :")
    for f in geo["features"]:
        w = f["properties"]["adm1_name"]
        detail = ", ".join(f"{k or 'vide'}={n}" for k, n in sorted(par_type[w].items(), key=lambda kv: -kv[1]))
        print(f"  {w:20} {par_wilaya[w]:4}   ({detail})")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--table-de-correspondance", type=pathlib.Path,
                    help="CSV à deux colonnes nom_source,nom_geo appliqué avant la jointure")
    args = ap.parse_args()
    correspondance = {}
    if args.table_de_correspondance:
        for l in csv.DictReader(open(args.table_de_correspondance, encoding="utf-8")):
            correspondance[l["nom_source"]] = l["nom_geo"]
        print(f"Table de correspondance appliquée : {len(correspondance)} noms convertis")
    geo, cles_geo = charger_geo()
    for nom, chemin, cle in TABLES:
        audit_table(nom, chemin, cle, cles_geo, correspondance)
    audit_spatial(geo)


if __name__ == "__main__":
    main()
