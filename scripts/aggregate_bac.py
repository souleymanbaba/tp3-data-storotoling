"""Agrège les résultats du bac (dépôt public binorassocies/rimdata) par wilaya.

Les fichiers source contiennent une ligne par candidat (prénom, année et lieu de
naissance) : ils ne sont PAS copiés dans ce dépôt. Seuls les agrégats par wilaya
sont écrits.

Usage :
    python -I scripts/aggregate_bac.py <bac_results_2023_2025.csv> <bac_results_2026.csv> <sortie.csv>

Sources (téléchargées le 2026-11-28) :
    https://raw.githubusercontent.com/binorassocies/rimdata/main/data/bac/bac_results_2023_2025.csv
    https://raw.githubusercontent.com/binorassocies/rimdata/main/data/bac/bac_results_2026.csv
"""
import sys
sys.stdout.reconfigure(encoding="utf-8")  # console Windows (cp1252) : forcer l'UTF-8
import collections
import csv
import sys


def aggregate(path, year):
    counts = collections.defaultdict(collections.Counter)
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["year"] == year:
                counts[row["wilaya"]][row["decision"]] += 1
    return counts


def main(src_2325, src_2026, out):
    rows = []
    for path, year in [(src_2325, "2025"), (src_2026, "2026")]:
        for wilaya, c in sorted(aggregate(path, year).items()):
            inscrits = sum(c.values())
            absents = c.get("Absent", 0) + c.get("Annule", 0)
            admis = c.get("Admis", 0)
            rows.append({
                "annee": year,
                "wilaya_rimdata": wilaya,
                "inscrits": inscrits,
                "absents_ou_annules": absents,
                "presents": inscrits - absents,
                "admis": admis,
                "taux_admis_sur_inscrits": round(100 * admis / inscrits, 2),
                "taux_admis_sur_presents": round(100 * admis / (inscrits - absents), 2),
            })
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print(f"{len(rows)} lignes écrites dans {out}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
