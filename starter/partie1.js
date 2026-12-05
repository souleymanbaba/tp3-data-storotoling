// Partie 1 : Ma carte des opportunités.
// Ouvrez cette page avec un serveur local (python -m http.server 8000 à la racine du TP),
// puis http://localhost:8000/starter/partie1.html. Gardez la console ouverte (F12).

const AUTEUR = "Souleyman"; // à adapter : nom de l'auteur affiché dans la source de la carte

let lignes, geoBrut, points, correspondance;
try {
  [lignes, geoBrut, points, correspondance] = await Promise.all([
    d3.csv("../data/dataset.csv", d3.autoType),
    d3.json("../data/geographic_data.geojson"),
    d3.json("../data/etablissements_enseignement_osm.geojson"),
    d3.csv("table_correspondance.csv")
  ]);
} catch (err) {
  const boite = document.getElementById("erreur");
  boite.style.display = "block";
  document.getElementById("etat").style.display = "none";
  boite.textContent = "Données introuvables : ouvrez la page avec un serveur local, depuis la racine du TP. Détail : " + err.message;
  throw err;
}
console.log("Le kit fonctionne :", lignes.length, "lignes,", geoBrut.features.length, "polygones,", points.features.length, "points.");

// Nombres en français (espace fine insécable pour les milliers, virgule décimale).
const fr = d3.formatLocale({decimal: ",", thousands: " ", grouping: [3], currency: ["", " €"]});
const fEntier = fr.format(",.0f"), f1 = fr.format(",.1f");

// ---------------------------------------------------------------------------
// Tâche 1.2 : Jointure attributaire (geographic_data.adm1_name <-> dataset.wilaya)
// ---------------------------------------------------------------------------
// Prédiction (avant code) : interne = 11 lignes, à gauche = 15 lignes dont 4 sans donnée
// (Guidimakha/Guidimagha et les trois Nouakchott écrits avec un tiret ; « Total » n'est pas une wilaya).

// 1. Diagnostic AVANT correction : clés sans partenaire dans les deux sens.
const clesGeo = new Set(geoBrut.features.map(f => f.properties.adm1_name));
const clesCsvBrutes = new Set(lignes.map(d => d.wilaya));
console.log("Diagnostic : lignes sans polygone :", [...clesCsvBrutes].filter(k => !clesGeo.has(k)));
console.log("Diagnostic : polygones sans ligne :", [...clesGeo].filter(k => !clesCsvBrutes.has(k)));

// 2. Correction sans modifier les fichiers : table_correspondance.csv (nom_source -> nom_geo).
//    La ligne « Total » (ensemble du pays) est écartée de la jointure mais GARDÉE à part :
//    c'est elle qui fournit la valeur nationale officielle (on ne la recalcule pas en moyennant 15 taux).
const versGeo = new Map(correspondance.map(d => [d.nom_source, d.nom_geo]));
const national = lignes.find(d => d.wilaya === "Total");
const wilayas = lignes
  .filter(d => d.wilaya !== "Total")
  .map(d => ({...d, nom_geo: versGeo.get(d.wilaya) ?? d.wilaya}));

// 3. Jointure à gauche : chaque polygone reçoit sa ligne (ou null) dans feature.properties.donnees.
const parNom = d3.index(wilayas, d => d.nom_geo); // d3.index lève une erreur si une clé est en double
const geo = rembobinerPourD3(geoBrut);            // copie, anneaux inversés pour d3-geo (tâche 1.3)
for (const f of geo.features) f.properties.donnees = parNom.get(f.properties.adm1_name) ?? null;

// 4. Validation : 15 objets joints, aucun polygone sans donnée, aucune clé en double.
const joints = geo.features.filter(f => f.properties.donnees);
const sansDonnee = geo.features.filter(f => !f.properties.donnees).map(f => f.properties.adm1_name);
const interne = wilayas.filter(d => clesGeo.has(d.nom_geo)).length;
console.log(`Validation jointure : ${joints.length} polygones joints / ${geo.features.length} ; ` +
  `sans donnée : ${sansDonnee.length} ; jointure interne : ${interne} lignes ; à gauche : ${geo.features.length} lignes ; ` +
  `clés en double : ${wilayas.length - parNom.size}`);
if (sansDonnee.length) {
  const boite = document.getElementById("erreur");
  boite.style.display = "block";
  boite.textContent = "Jointure incomplète, wilayas sans donnée : " + sansDonnee.join(", ");
  throw new Error("Jointure incomplète : " + sansDonnee.join(", "));
}

// ---------------------------------------------------------------------------
// Tâche 1.3 : Jointure spatiale (points OSM -> wilayas) avec d3.geoContains
// ---------------------------------------------------------------------------
console.log("Contrôle des anneaux : aire max d'une wilaya =", d3.max(geo.features, f => d3.geoArea(f)).toFixed(4),
  "sr (attendu << 0,1) ; sans rembobinage :", d3.max(geoBrut.features, f => d3.geoArea(f)).toFixed(2), "sr (> 2π : polygones retournés)");

const comptes = new Map(geo.features.map(f => [f.properties.adm1_name, {total: 0, universites: 0}]));
const horsWilaya = [];
for (const p of points.features) {
  const w = geo.features.find(f => d3.geoContains(f, p.geometry.coordinates));
  if (!w) { horsWilaya.push(p); continue; }
  const c = comptes.get(w.properties.adm1_name);
  c.total++;
  if (p.properties.amenity === "university") c.universites++;
}
const tableauEtab = [...comptes].map(([wilaya, c]) => ({wilaya, etablissements: c.total, universites: c.universites}))
  .sort((a, b) => d3.ascending(a.wilaya, b.wilaya));
console.table(tableauEtab);
const sommeDansWilaya = d3.sum(tableauEtab, d => d.etablissements);
console.log(`Points dans une wilaya : ${sommeDansWilaya} ; hors wilaya : ${horsWilaya.length} ; ` +
  `somme : ${sommeDansWilaya + horsWilaya.length} (attendu ${points.features.length})`);
console.log("Exemples hors wilaya (lon, lat) :", horsWilaya.slice(0, 6).map(p => p.geometry.coordinates));
// Essai sans rembobinage : chaque point est « contenu » dans le complément de chaque wilaya.
const pBrut = points.features[0].geometry.coordinates;
console.log("Sans rembobinage, le 1er point est contenu dans",
  geoBrut.features.filter(f => d3.geoContains(f, pBrut)).length, "wilayas sur 15 (absurde)");
for (const f of geo.features) Object.assign(f.properties.donnees, comptes.get(f.properties.adm1_name));

// ---------------------------------------------------------------------------
// Tâche 1.4 : Absolu, part, taux, densité
// ---------------------------------------------------------------------------
for (const d of wilayas) {
  d.chomeurs = d.actifs_14_64 - d.occupes_14_64;                       // nombre absolu
  d.part_emplois_pays = 100 * d.occupes_14_64 / national.occupes_14_64; // part (% des emplois du pays)
  d.emplois_pour_1000 = 1000 * d.occupes_14_64 / d.pop_14_64;          // taux (pour 1 000 personnes de 14-64 ans)
  d.densite = d.population / geo.features.find(f => f.properties.donnees === d).properties.area_sqkm; // hab./km²
  d.chomage_recalcule = 100 * d.chomeurs / d.actifs_14_64;
}
for (const nom of ["Inchiri", "Nouakchott-Sud"]) {
  const d = wilayas.find(w => w.wilaya === nom);
  console.log(`${nom} : chômeurs ${fEntier(d.chomeurs)} ; part des emplois du pays ${f1(d.part_emplois_pays)} % ; ` +
    `${f1(d.emplois_pour_1000)} emplois pour 1 000 personnes de 14-64 ans ; densité ${f1(d.densite)} hab./km² ; ` +
    `chômage recalculé ${d.chomage_recalcule.toFixed(2)} % (fichier : ${d.taux_chomage_14_64} %)`);
}
// Choix : taux_occupation_14_64 (occupés ÷ population de 14-64 ans). Il répond à « où une personne
// en âge de travailler a-t-elle le plus de chances d'avoir un emploi ? », ne dépend ni de la taille
// de la wilaya (contrairement aux effectifs) ni de qui se déclare « actif » (contrairement au chômage).
const INDICATEUR = "taux_occupation_14_64";
const valeur = d => d[INDICATEUR];

// ---------------------------------------------------------------------------
// Tâche 1.5 : Trois classifications (5 classes), puis un choix
// ---------------------------------------------------------------------------
const K = 5;
const couleurs = d3.schemeYlGnBu[K]; // séquentielle (clair = faible, foncé = élevé), sûre pour daltoniens
const valeurs = wilayas.map(valeur).filter(v => v != null);
const echelles = {
  jenks: d3.scaleThreshold().domain(seuilsJenks(valeurs, K)).range(couleurs),
  quantile: d3.scaleQuantile().domain(valeurs).range(couleurs),
  egal: d3.scaleQuantize().domain(d3.extent(valeurs)).range(couleurs)
};
const seuilsDe = m => m === "jenks" ? echelles.jenks.domain() : m === "quantile" ? echelles.quantile.quantiles() : echelles.egal.thresholds();
const NOMS_METHODES = {jenks: "ruptures naturelles (Jenks)", quantile: "quantiles", egal: "intervalles égaux"};
for (const m of Object.keys(echelles)) {
  const parClasse = couleurs.map(c => wilayas.filter(d => echelles[m](valeur(d)) === c).length);
  console.log(`Seuils ${m} :`, seuilsDe(m).map(s => +s.toFixed(2)), "; wilayas par classe :", parClasse);
}

// ---------------------------------------------------------------------------
// Tâche 1.6 : La carte
// ---------------------------------------------------------------------------
const nationalTaux = national[INDICATEUR];
document.getElementById("titre").textContent =
  "C'est dans le nord minier et à Nouakchott-Ouest qu'une personne de 14-64 ans a le plus de chances d'avoir un emploi";
document.getElementById("sous-titre").innerHTML =
  `Taux d'occupation des 14-64 ans (personnes en emploi ÷ population de 14 à 64 ans), en %, par wilaya, recensement 2023. ` +
  `Valeur nationale : <b>${f1(nationalTaux)}&nbsp;%</b>.`;
document.getElementById("etat").remove();
document.getElementById("source").innerHTML =
  `Source : ANSADE, RGPH 2023, « Indicateurs démographiques et socioéconomiques niveau Wilayas » (<code>dataset.csv</code>, ` +
  `colonne <code>taux_occupation_14_64</code>) ; limites : COD-AB v03, ANSADE / OCHA (CC BY-IGO). ` +
  `Projection Equal Earth (aires égales). Déclaratif (recensement) : un emploi informel peut être sous-déclaré. ` +
  `Carte : ${AUTEUR}, ${new Date().getFullYear()}.`;

const L = 900, H = 640;
const svg = d3.select("#carte").append("svg")
  .attr("viewBox", `0 0 ${L} ${H}`)
  .attr("role", "img")
  .attr("aria-label", "Carte des 15 wilayas de Mauritanie colorées selon le taux d'occupation des 14-64 ans en 2023");

const defs = svg.append("defs");
defs.append("pattern").attr("id", "hachures").attr("width", 6).attr("height", 6)
  .attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)")
  .call(p => p.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#fff"))
  .call(p => p.append("line").attr("y2", 6).attr("stroke", "#7b8494").attr("stroke-width", 2));

const projection = d3.geoEqualEarth().fitExtent([[270, 10], [L - 10, H - 10]], geo);
const chemin = d3.geoPath(projection);
const estNouakchott = f => f.properties.adm1_name.startsWith("Nouakchott");

const gCarte = svg.append("g");
const gCarton = svg.append("g");
const gLegende = svg.append("g").attr("class", "legende").attr("transform", "translate(10, 20)");

// Carton : les trois wilayas de Nouakchott (≈ 1 450 000 habitants, invisibles à l'échelle du pays).
const nkc = {type: "FeatureCollection", features: geo.features.filter(estNouakchott)};
const cadre = {x: 20, y: 370, l: 220, h: 230};
const projCarton = d3.geoEqualEarth().fitExtent([[cadre.x + 15, cadre.y + 28], [cadre.x + cadre.l - 15, cadre.y + cadre.h - 10]], nkc);
const cheminCarton = d3.geoPath(projCarton);

const couleurDe = (m, d) => (d == null || valeur(d) == null) ? "url(#hachures)" : echelles[m](valeur(d));
const estFonce = c => d3.lab(c).l < 55;

function dessiner(methode) {
  const ech = echelles[methode];
  // Carte principale
  gCarte.selectAll("path.wilaya").data(geo.features, f => f.properties.adm1_pcode)
    .join("path").attr("class", "wilaya").attr("d", chemin)
    .attr("fill", f => couleurDe(methode, f.properties.donnees))
    .selectAll("title").data(f => [f]).join("title")
    .text(f => `${f.properties.adm1_name} : ${f1(valeur(f.properties.donnees))} %`);
  gCarte.selectAll("text.etiquette").data(geo.features.filter(f => !estNouakchott(f)), f => f.properties.adm1_pcode)
    .join("text").attr("class", f => "etiquette" + (estFonce(ech(valeur(f.properties.donnees))) ? " claire" : ""))
    .attr("text-anchor", "middle")
    .attr("transform", f => {
      const [x, y] = chemin.centroid(f);
      const decalage = {Inchiri: [8, 4], "Dakhlet Nouadhibou": [22, -6], Trarza: [10, 0],
        Assaba: [-14, -14], "Hodh El Gharbi": [14, 6], Gorgol: [-16, -6], Guidimagha: [8, 14]}[f.properties.adm1_name] ?? [0, 0];
      return `translate(${x + decalage[0]},${y + decalage[1]})`;
    })
    .selectAll("tspan").data(f => [f.properties.adm1_name, f1(valeur(f.properties.donnees)) + " %"]).join("tspan")
    .attr("x", 0).attr("dy", (_, i) => i ? "1.15em" : 0).attr("font-weight", (_, i) => i ? 700 : 400).text(t => t);

  // Carton Nouakchott
  gCarton.selectAll("path.wilaya").data(nkc.features, f => f.properties.adm1_pcode)
    .join("path").attr("class", "wilaya").attr("d", cheminCarton)
    .attr("fill", f => couleurDe(methode, f.properties.donnees))
    .selectAll("title").data(f => [f]).join("title")
    .text(f => `${f.properties.adm1_name} : ${f1(valeur(f.properties.donnees))} %`);
  gCarton.selectAll("text.etiquette").data(nkc.features, f => f.properties.adm1_pcode)
    .join("text").attr("class", f => "etiquette" + (estFonce(ech(valeur(f.properties.donnees))) ? " claire" : ""))
    .attr("text-anchor", "middle")
    .attr("transform", f => { const [x, y] = cheminCarton.centroid(f); return `translate(${x},${y})`; })
    .selectAll("tspan").data(f => [f.properties.adm1_name.replace("Nouakchott ", "NKC-"), f1(valeur(f.properties.donnees)) + " %"]).join("tspan")
    .attr("x", 0).attr("dy", (_, i) => i ? "1.15em" : 0).attr("font-weight", (_, i) => i ? 700 : 400).text(t => t);

  // Légende : bornes réelles (min et max observés) de chaque classe, unité, méthode.
  const classes = couleurs.map(c => {
    const vals = valeurs.filter(v => ech(v) === c);
    return {couleur: c, n: vals.length, min: d3.min(vals), max: d3.max(vals), seuil: ech.invertExtent(c)};
  });
  gLegende.selectAll("*").remove();
  gLegende.append("text").attr("font-weight", 700).text("Taux d'occupation 14-64 ans (%)");
  gLegende.append("text").attr("y", 16).text(`Classes : ${NOMS_METHODES[methode]}, ${K} classes`);
  const ligne = gLegende.selectAll("g.classe").data(classes.slice().reverse()).join("g")
    .attr("class", "classe").attr("transform", (_, i) => `translate(0, ${30 + i * 26})`);
  ligne.append("rect").attr("width", 30).attr("height", 20).attr("fill", d => d.couleur).attr("stroke", "#7b8494").attr("stroke-width", 0.5);
  ligne.append("text").attr("x", 38).attr("y", 14)
    .text(d => d.n ? `${f1(d.min)} – ${f1(d.max)}  (${d.n} wilaya${d.n > 1 ? "s" : ""})` : "classe vide (0 wilaya)");
  const yNat = 30 + K * 26 + 8;
  gLegende.append("text").attr("y", yNat + 10).text(`Valeur nationale : ${f1(nationalTaux)} %`);
  if (valeurs.length < wilayas.length) {
    const g = gLegende.append("g").attr("transform", `translate(0, ${yNat + 20})`);
    g.append("rect").attr("width", 30).attr("height", 20).attr("fill", "url(#hachures)").attr("stroke", "#7b8494");
    g.append("text").attr("x", 38).attr("y", 14).text("donnée absente");
  }
  document.querySelectorAll("[data-methode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.methode === methode));
}

// Cadre du carton et trait de rappel vers Nouakchott sur la carte principale.
gCarton.append("rect").attr("class", "carton-cadre").attr("x", cadre.x).attr("y", cadre.y).attr("width", cadre.l).attr("height", cadre.h);
gCarton.append("text").attr("x", cadre.x + 8).attr("y", cadre.y + 18).attr("font-size", 12).attr("font-weight", 700)
  .text("Zoom : Nouakchott (3 wilayas)");
const [xN, yN] = chemin.centroid(nkc);
gCarte.append("circle").attr("cx", xN).attr("cy", yN).attr("r", 9).attr("fill", "none").attr("stroke", "#1d2433").attr("stroke-width", 1.2);
gCarte.append("line").attr("x1", xN - 9).attr("y1", yN + 3).attr("x2", cadre.x + cadre.l).attr("y2", cadre.y + 10)
  .attr("stroke", "#1d2433").attr("stroke-width", 0.8).attr("stroke-dasharray", "3 2");
// Pas de flèche du nord ni d'échelle : carte d'un seul pays, nord en haut, et Equal Earth fait varier
// l'échelle linéaire selon la latitude (une barre d'échelle unique serait fausse au nord comme au sud).

const methodeInitiale = new URLSearchParams(location.search).get("methode") ?? "jenks";
dessiner(echelles[methodeInitiale] ? methodeInitiale : "jenks");
document.querySelectorAll("[data-methode]").forEach(b => b.addEventListener("click", () => dessiner(b.dataset.methode)));
