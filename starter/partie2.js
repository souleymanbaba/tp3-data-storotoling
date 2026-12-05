// Partie 2 : Mon récit interactif en D3.
// Reprend la jointure de la partie 1 (table_correspondance.csv) et la carte Equal Earth.

const AUTEUR = "Souleyman Baba (matricule 22018)";
const CSS = getComputedStyle(document.documentElement);
const VIDE = CSS.getPropertyValue("--map-empty").trim() || "#e6e9f0";

let lignes, geoBrut, correspondance;
try {
  [lignes, geoBrut, correspondance] = await Promise.all([
    d3.csv("../data/dataset.csv", d3.autoType),
    d3.json("../data/geographic_data.geojson"),
    d3.csv("table_correspondance.csv")
  ]);
} catch (err) {
  const boite = document.getElementById("erreur");
  boite.style.display = "block";
  document.getElementById("etat").style.display = "none";
  boite.textContent = "Données introuvables : ouvrez la page avec un serveur local, depuis la racine du TP. Détail : " + err.message;
  throw err;
}

const fr = d3.formatLocale({decimal: ",", thousands: " ", grouping: [3], currency: ["", " €"]});
const fEntier = fr.format(",.0f"), f1 = fr.format(",.1f"), f2 = fr.format(",.2f");
const estVide = v => v == null || Number.isNaN(v); // d3.autoType : cellule vide -> null (et +null vaut 0 !)

// ---------------------------------------------------------------------------
// Jointure (identique à la partie 1) et contrôle
// ---------------------------------------------------------------------------
const versGeo = new Map(correspondance.map(d => [d.nom_source, d.nom_geo]));
const national = lignes.find(d => d.wilaya === "Total");
const wilayas = lignes.filter(d => d.wilaya !== "Total").map(d => ({...d, nom_geo: versGeo.get(d.wilaya) ?? d.wilaya}));
const parNom = d3.index(wilayas, d => d.nom_geo);
const geo = rembobinerPourD3(geoBrut);
for (const f of geo.features) {
  const d = parNom.get(f.properties.adm1_name);
  if (d) Object.assign(d, {pcode: f.properties.adm1_pcode, nom: f.properties.adm1_name, area_sqkm: f.properties.area_sqkm, feature: f});
  f.properties.donnees = d ?? null;
}
const sansDonnee = geo.features.filter(f => !f.properties.donnees).map(f => f.properties.adm1_name);
console.log(`Jointure : ${geo.features.length - sansDonnee.length}/15 wilayas jointes, ${sansDonnee.length} sans donnée.`);
if (sansDonnee.length || wilayas.length !== 15) {
  const boite = document.getElementById("erreur");
  boite.style.display = "block";
  boite.textContent = "Jointure incomplète : " + (sansDonnee.join(", ") || "nombre de lignes inattendu");
  throw new Error("Jointure incomplète");
}
document.getElementById("etat").remove();
document.getElementById("auteur").textContent = AUTEUR;

// Mesures dérivées
for (const d of [...wilayas, national]) {
  d.chomeurs = d.actifs_14_64 - d.occupes_14_64;
  d.part_femmes_pct = 100 * d.part_femmes;
  d.part_universite_pct = 100 * d.part_universite_10_plus;
  d.part_urbaine_pct = 100 * d.population_urbaine / d.population;
}
const parCode = new Map(wilayas.map(d => [d.pcode, d]));

// ---------------------------------------------------------------------------
// Définition des indicateurs : taux, effectif, population concernée, palette
// ---------------------------------------------------------------------------
const SEUIL_PETITE_POP = 15000; // en dessous, un taux de milieu repose sur trop peu de personnes : avertissement
const INDICATEURS = {
  occupation: {
    libelle: "Taux d'occupation des 14-64 ans", court: "taux d'occupation",
    taux: d => d.taux_occupation_14_64, effectif: d => d.occupes_14_64, libEffectif: "Personnes de 14-64 ans en emploi",
    pop: d => d.pop_14_64, libPop: "population de 14-64 ans", palette: d3.schemeYlGnBu[5],
    definition: "occupés ÷ population de 14-64 ans", milieu: false
  },
  chomage: {
    libelle: "Taux de chômage des 14-64 ans", court: "taux de chômage",
    taux: d => d.taux_chomage_14_64, effectif: d => d.chomeurs, libEffectif: "Chômeurs de 14-64 ans",
    pop: d => d.actifs_14_64, libPop: "actifs de 14-64 ans", palette: d3.schemeYlOrRd[5],
    definition: "chômeurs ÷ actifs de 14-64 ans (déclaré)", milieu: false
  },
  chomage_urbain: {
    libelle: "Taux de chômage des 14-64 ans, milieu urbain", court: "chômage urbain",
    taux: d => d.taux_chomage_14_64_urbain, effectif: null,
    pop: d => d.population_urbaine, libPop: "population urbaine (tous âges)", palette: d3.schemeYlOrRd[5],
    definition: "chômeurs ÷ actifs de 14-64 ans, milieu urbain", milieu: true
  },
  chomage_rural: {
    libelle: "Taux de chômage des 14-64 ans, milieu rural", court: "chômage rural",
    taux: d => d.taux_chomage_14_64_rural, effectif: null,
    pop: d => d.population_rurale, libPop: "population rurale (tous âges)", palette: d3.schemeYlOrRd[5],
    definition: "chômeurs ÷ actifs de 14-64 ans, milieu rural", milieu: true
  }
};
// Échelle de couleur : Jenks, 5 classes, calculée sur les wilayas qui ont une valeur (partagée par toutes les vues).
for (const ind of Object.values(INDICATEURS)) {
  const vals = wilayas.map(ind.taux).filter(v => !estVide(v));
  ind.couleur = d3.scaleThreshold().domain(seuilsJenks(vals, 5)).range(ind.palette);
  ind.classes = bornesJenks(vals, 5);
}
const HACHURES = "url(#hachures)";

// ---------------------------------------------------------------------------
// État partagé : modifié par 5 fonctions, lu par maj() et majSurlignage()
// ---------------------------------------------------------------------------
const params = new URLSearchParams(location.search);
const etat = {
  indicateur: INDICATEURS[params.get("ind")] ? params.get("ind") : "occupation",
  mode: params.get("mode") === "effectifs" ? "effectifs" : "taux",
  x: "part_femmes",
  survol: null,                      // pcode survolé
  selection: (params.get("sel") ?? "").split(",").map(n => wilayas.find(d => d.nom === n.trim())?.pcode).filter(Boolean).slice(0, 2)
};
function definirIndicateur(cle) {
  etat.indicateur = cle;
  if (!INDICATEURS[cle].effectif) etat.mode = "taux"; // pas d'effectif publié par milieu
  maj();
}
function definirMode(mode) { etat.mode = mode; maj(); }
function definirX(x) { etat.x = x; maj(); }
function definirSurvol(pcode, evenement) { etat.survol = pcode; majSurlignage(); afficherInfobulle(pcode, evenement); }
function basculerSelection(pcode) {
  const i = etat.selection.indexOf(pcode);
  if (i >= 0) etat.selection.splice(i, 1);
  else { etat.selection.push(pcode); if (etat.selection.length > 2) etat.selection.shift(); }
  majSurlignage(); dessinerComparaison();
}
const ind = () => INDICATEURS[etat.indicateur];

// Interactions communes à toutes les formes liées à une wilaya (carte, cercles, barres, bulles).
function rendreInteractif(sel) {
  sel.attr("tabindex", 0).attr("role", "button")
    .on("pointerenter pointermove", (e, d) => definirSurvol(d.pcode, e))
    .on("pointerleave blur", () => definirSurvol(null))
    .on("focus", (e, d) => definirSurvol(d.pcode, e))
    .on("click", (e, d) => basculerSelection(d.pcode))
    .on("keydown", (e, d) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); basculerSelection(d.pcode); } });
}

// ---------------------------------------------------------------------------
// Vue 1 : carte (aplats en taux, cercles proportionnels en effectifs)
// ---------------------------------------------------------------------------
const LC = 620, HC = 560;
const svgC = d3.select("#vue-carte").append("svg").attr("viewBox", `0 0 ${LC} ${HC}`)
  .attr("role", "img").attr("aria-label", "Carte des wilayas de Mauritanie");
svgC.append("defs").append("pattern").attr("id", "hachures").attr("width", 6).attr("height", 6)
  .attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)")
  .call(p => p.append("rect").attr("class", "hach-fond").attr("width", 6).attr("height", 6))
  .call(p => p.append("line").attr("class", "hach-trait").attr("y2", 6).attr("stroke-width", 2));
const projection = d3.geoEqualEarth().fitExtent([[190, 10], [LC - 6, HC - 10]], geo);
const chemin = d3.geoPath(projection);
const nkc = {type: "FeatureCollection", features: geo.features.filter(f => f.properties.adm1_name.startsWith("Nouakchott"))};
const cadre = {x: 6, y: 330, l: 170, h: 200};
const projCarton = d3.geoEqualEarth().fitExtent([[cadre.x + 30, cadre.y + 26], [cadre.x + cadre.l - 30, cadre.y + cadre.h - 8]], nkc);
const cheminCarton = d3.geoPath(projCarton);

const gPoly = svgC.append("g");
const gCarton = svgC.append("g");
gCarton.append("rect").attr("x", cadre.x).attr("y", cadre.y).attr("width", cadre.l).attr("height", cadre.h)
  .attr("class", "carton-cadre").attr("rx", 10);
gCarton.append("text").attr("x", cadre.x + 6).attr("y", cadre.y + 16).attr("font-size", 12).attr("font-weight", 700).text("Zoom : Nouakchott");
const [xN, yN] = chemin.centroid(nkc);
svgC.append("line").attr("x1", xN).attr("y1", yN).attr("x2", cadre.x + cadre.l).attr("y2", cadre.y + 8)
  .attr("class", "rappel");
const gCercles = svgC.append("g");
const gLegC = svgC.append("g").attr("class", "legende").attr("transform", "translate(6, 14)");
const rayon = d3.scaleSqrt().range([0, 42]); // surface ∝ effectif (et non le rayon)

function dessinerCarte() {
  const I = ind(), effectifs = etat.mode === "effectifs";
  const remplissage = d => estVide(I.taux(d)) ? HACHURES : I.couleur(I.taux(d));
  const t = svgC.transition().duration(600);
  gPoly.selectAll("path.wilaya").data(wilayas, d => d.pcode).join("path")
    .attr("class", "wilaya").attr("d", d => chemin(d.feature)).call(rendreInteractif)
    .attr("aria-label", d => d.nom)
    .transition(t).attr("fill", d => effectifs ? VIDE : remplissage(d));
  gCarton.selectAll("path.wilaya").data(nkc.features.map(f => f.properties.donnees), d => d.pcode).join("path")
    .attr("class", "wilaya").attr("d", d => cheminCarton(d.feature)).call(rendreInteractif)
    .attr("aria-label", d => d.nom)
    .transition(t).attr("fill", d => effectifs ? VIDE : remplissage(d));
  gCarton.selectAll("text.lab").data(nkc.features.map(f => f.properties.donnees), d => d.pcode).join("text")
    .attr("class", "lab etiquette-bulle").attr("text-anchor", "middle")
    .attr("x", d => cheminCarton.centroid(d.feature)[0]).attr("y", d => cheminCarton.centroid(d.feature)[1] + 4)
    .text(d => d.nom.replace("Nouakchott ", ""));

  // Cercles proportionnels (effectifs) : même clé pcode, rayon 0 en mode taux -> transition qui suit chaque wilaya.
  if (I.effectif) rayon.domain([0, d3.max(wilayas, I.effectif)]);
  gCercles.selectAll("circle.cercle").data(wilayas.slice().sort((a, b) => d3.descending(I.effectif?.(a), I.effectif?.(b))), d => d.pcode)
    .join(enter => enter.append("circle").attr("class", "cercle").attr("r", 0)
      .attr("cx", d => chemin.centroid(d.feature)[0]).attr("cy", d => chemin.centroid(d.feature)[1]))
    .call(rendreInteractif).attr("aria-label", d => d.nom)
    .attr("fill-opacity", 0.88).style("stroke", "var(--surface)").attr("stroke-width", 1)
    .style("pointer-events", effectifs ? "auto" : "none")
    .attr("fill", d => remplissage(d))
    .order()
    .transition(t).attr("r", d => effectifs && I.effectif ? rayon(I.effectif(d)) : 0);

  // Légende
  gLegC.selectAll("*").remove();
  gLegC.append("text").attr("class", "titre-leg").text(I.court[0].toUpperCase() + I.court.slice(1) + " (%)");
  gLegC.append("text").attr("y", 15).attr("class", "sous-leg").text("Jenks, 5 classes");
  const lignesLeg = gLegC.selectAll("g.c").data(I.classes.map((b, i) => ({b, c: I.palette[i]})).reverse()).join("g")
    .attr("transform", (_, i) => `translate(0, ${24 + i * 21})`);
  lignesLeg.append("rect").attr("width", 24).attr("height", 16).attr("fill", d => d.c).attr("class", "sw").attr("rx", 3);
  lignesLeg.append("text").attr("x", 30).attr("y", 12).text(d => `${f1(d.b[0])} – ${f1(d.b[1])}`);
  let y = 24 + 5 * 21 + 4;
  if (wilayas.some(d => estVide(I.taux(d)))) {
    gLegC.append("rect").attr("y", y).attr("width", 24).attr("height", 16).attr("fill", HACHURES).attr("class", "sw").attr("rx", 3);
    gLegC.append("text").attr("x", 30).attr("y", y + 12).text("sans milieu rural");
    y += 22;
  }
  if (effectifs && I.effectif) {
    const refs = [10000, 50000, 130000];
    gLegC.append("text").attr("y", y + 14).attr("font-weight", 700).text("Surface ∝ effectif");
    const base = y + 20 + 2 * rayon(refs[2]);
    refs.forEach(v => {
      gLegC.append("circle").attr("cx", 45).attr("cy", base - rayon(v)).attr("r", rayon(v)).attr("fill", "none").style("stroke", "var(--ink-2)");
      gLegC.append("text").attr("x", 92).attr("y", base - 2 * rayon(v) + 4).text(fEntier(v));
      gLegC.append("line").attr("x1", 45).attr("x2", 90).attr("y1", base - 2 * rayon(v)).attr("y2", base - 2 * rayon(v)).style("stroke", "var(--line-2)");
    });
  }
}

// ---------------------------------------------------------------------------
// Vue 2 : barres horizontales triées, même échelle de couleur que la carte
// ---------------------------------------------------------------------------
const LB = 560, mB = {haut: 26, droite: 70, bas: 22, gauche: 132}, hBarre = 26;
const HB = mB.haut + wilayas.length * hBarre + mB.bas;
const svgB = d3.select("#vue-barres").append("svg").attr("viewBox", `0 0 ${LB} ${HB}`)
  .attr("role", "img").attr("aria-label", "Classement des 15 wilayas");
const x = d3.scaleLinear().range([mB.gauche, LB - mB.droite]);
const yB = d3.scaleBand().range([mB.haut, HB - mB.bas]).padding(0.18);
const gAxeB = svgB.append("g").attr("class", "axe").attr("transform", `translate(0, ${mB.haut})`);
const gBarres = svgB.append("g");
const ligneRef = svgB.append("line").attr("class", "ref");
const texteRef = svgB.append("text").attr("font-size", 11).attr("text-anchor", "middle");

function dessinerBarres() {
  const I = ind(), effectifs = etat.mode === "effectifs";
  const v = d => effectifs ? I.effectif(d) : I.taux(d);
  const nat = effectifs ? null : I.taux(national);
  const tri = wilayas.slice().sort((a, b) => estVide(v(a)) - estVide(v(b)) || d3.descending(v(a), v(b)));
  x.domain([0, d3.max([...wilayas.map(v), nat ?? 0].filter(d => !estVide(d))) * 1.02]).nice();
  yB.domain(tri.map(d => d.pcode));
  const t = svgB.transition().duration(600);
  const fmt = effectifs ? fEntier : (n => f1(n) + " %");
  gAxeB.transition(t).call(d3.axisTop(x).ticks(5).tickFormat(effectifs ? fr.format("~s") : fr.format("~f")).tickSizeOuter(0));

  // .data(wilayas, d => d.pcode) : la clé attache chaque groupe à SA wilaya, quel que soit l'ordre du tableau.
  // .join() : entrée = création des 15 groupes au premier appel ; mise à jour = déplacement/longueur avec transition
  // lors d'un changement d'indicateur ou de mode ; sortie = suppression (n'arrive pas : toujours 15 wilayas).
  gBarres.selectAll("g.ligne").data(wilayas, d => d.pcode).join(
    enter => {
      const g = enter.append("g").attr("class", "ligne").attr("transform", d => `translate(0, ${yB(d.pcode)})`);
      g.append("text").attr("class", "nom").attr("x", mB.gauche - 6).attr("y", yB.bandwidth() / 2).attr("dy", "0.35em")
        .attr("text-anchor", "end").attr("font-size", 12).text(d => d.nom);
      g.append("rect").attr("class", "barre").attr("x", mB.gauche).attr("height", yB.bandwidth()).attr("width", 0).call(rendreInteractif)
        .attr("aria-label", d => d.nom);
      g.append("text").attr("class", "val").attr("y", yB.bandwidth() / 2).attr("dy", "0.35em").attr("x", mB.gauche);
      return g;
    },
    update => update,
    exit => exit.remove()
  ).call(g => {
    g.transition(t).attr("transform", d => `translate(0, ${yB(d.pcode)})`);
    g.select("rect.barre").transition(t)
      .attr("width", d => estVide(v(d)) ? 0 : x(v(d)) - mB.gauche)
      .attr("fill", d => estVide(I.taux(d)) ? HACHURES : I.couleur(I.taux(d)));
    g.select("text.val").transition(t)
      .attr("x", d => estVide(v(d)) ? mB.gauche + 4 : x(v(d)) + 4)
      .text(d => estVide(v(d)) ? "pas de milieu rural" + (estVide(I.taux(d)) ? "" : "") : fmt(v(d)) +
        (I.milieu && I.pop(d) < SEUIL_PETITE_POP ? " ⚠" : ""));
  });

  // Trait de référence : valeur nationale officielle (ligne Total), seulement pour un taux.
  if (nat != null) {
    ligneRef.attr("opacity", 1).transition(t).attr("x1", x(nat)).attr("x2", x(nat)).attr("y1", mB.haut).attr("y2", HB - mB.bas + 4);
    texteRef.attr("opacity", 1).transition(t).attr("x", x(nat)).attr("y", HB - 6).text(`Mauritanie : ${f1(nat)} %`);
  } else { ligneRef.attr("opacity", 0); texteRef.attr("opacity", 0); }
}

// ---------------------------------------------------------------------------
// Vue 3 (contre-exemple) : nuage de points, taille = population 14-64 ans
// ---------------------------------------------------------------------------
const VAR_X = {
  part_femmes: {lib: "Part des femmes dans la population (%)", v: d => d.part_femmes_pct},
  part_universite: {lib: "Part des 10 ans et plus de niveau université (%)", v: d => d.part_universite_pct},
  part_urbaine: {lib: "Part de la population vivant en milieu urbain (%)", v: d => d.part_urbaine_pct}
};
const LN = 760, HN = 420, mN = {haut: 16, droite: 20, bas: 46, gauche: 52};
const svgN = d3.select("#vue-nuage").append("svg").attr("viewBox", `0 0 ${LN} ${HN}`).attr("role", "img")
  .attr("aria-label", "Nuage de points des 15 wilayas");
const xN2 = d3.scaleLinear().range([mN.gauche, LN - mN.droite]);
const yN2 = d3.scaleLinear().range([HN - mN.bas, mN.haut]);
const rN = d3.scaleSqrt().domain([0, d3.max(wilayas, d => d.pop_14_64)]).range([0, 24]);
const gAxeXN = svgN.append("g").attr("class", "axe").attr("transform", `translate(0, ${HN - mN.bas})`);
const gAxeYN = svgN.append("g").attr("class", "axe").attr("transform", `translate(${mN.gauche}, 0)`);
const libXN = svgN.append("text").attr("x", (LN + mN.gauche) / 2).attr("y", HN - 8).attr("text-anchor", "middle").attr("font-size", 12);
const libYN = svgN.append("text").attr("transform", `translate(14, ${(HN - mN.bas) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("font-size", 12);
const refN = svgN.append("line").attr("class", "ref");
const gBulles = svgN.append("g");
const gLabN = svgN.append("g");

function pearson(paires) {
  const mx = d3.mean(paires, p => p[0]), my = d3.mean(paires, p => p[1]);
  const num = d3.sum(paires, p => (p[0] - mx) * (p[1] - my));
  return num / Math.sqrt(d3.sum(paires, p => (p[0] - mx) ** 2) * d3.sum(paires, p => (p[1] - my) ** 2));
}

function dessinerNuage() {
  const I = ind(), X = VAR_X[etat.x];
  const pts = wilayas.filter(d => !estVide(I.taux(d)));
  xN2.domain(d3.extent(pts, X.v)).nice();
  yN2.domain(d3.extent([...pts.map(I.taux), I.taux(national)])).nice();
  const t = svgN.transition().duration(600);
  gAxeXN.transition(t).call(d3.axisBottom(xN2).ticks(6).tickFormat(fr.format("~f")));
  gAxeYN.transition(t).call(d3.axisLeft(yN2).ticks(6).tickFormat(fr.format("~f")));
  libXN.text(X.lib);
  libYN.text(I.libelle + " (%)");
  refN.transition(t).attr("x1", mN.gauche).attr("x2", LN - mN.droite).attr("y1", yN2(I.taux(national))).attr("y2", yN2(I.taux(national)));
  gBulles.selectAll("circle.bulle").data(pts, d => d.pcode)
    .join(enter => enter.append("circle").attr("class", "bulle").attr("cx", d => xN2(X.v(d))).attr("cy", d => yN2(I.taux(d))).attr("r", 0))
    .call(rendreInteractif).attr("aria-label", d => d.nom)
    .attr("fill-opacity", 0.88).style("stroke", "var(--surface)")
    .transition(t).attr("cx", d => xN2(X.v(d))).attr("cy", d => yN2(I.taux(d))).attr("r", d => rN(d.pop_14_64))
    .attr("fill", d => I.couleur(I.taux(d)));
  gLabN.selectAll("text").data(pts, d => d.pcode).join("text").attr("class", "etiquette-bulle")
    .transition(t).attr("x", d => xN2(X.v(d)) + rN(d.pop_14_64) + 2).attr("y", d => yN2(I.taux(d)) + 4)
    .text(d => d.nom.replace("Nouakchott ", "NKC-").replace("Dakhlet ", "D. "));
  const r = pearson(pts.map(d => [X.v(d), I.taux(d)]));
  document.getElementById("titre-nuage").textContent =
    `${I.libelle} selon : ${X.lib.toLowerCase()} — corrélation entre les ${pts.length} moyennes de wilaya : r = ${f2(r)}`;
  document.querySelectorAll("[data-x]").forEach(b => b.setAttribute("aria-pressed", b.dataset.x === etat.x));
}

// ---------------------------------------------------------------------------
// Tableau de comparaison de deux wilayas
// ---------------------------------------------------------------------------
function dessinerComparaison() {
  const cols = [...etat.selection.map(c => parCode.get(c)), national];
  const lignesT = [
    ["Taux d'occupation 14-64 ans", d => f1(d.taux_occupation_14_64) + " %"],
    ["Taux de chômage 14-64 ans", d => f1(d.taux_chomage_14_64) + " %"],
    ["Chômage, femmes", d => f1(d.taux_chomage_14_64_femmes) + " %"],
    ["Chômage, hommes", d => f1(d.taux_chomage_14_64_hommes) + " %"],
    ["Personnes en emploi (14-64)", d => fEntier(d.occupes_14_64)],
    ["Chômeurs (14-64)", d => fEntier(d.chomeurs)],
    ["Population de 14-64 ans", d => fEntier(d.pop_14_64)],
    ["Part des femmes", d => f1(d.part_femmes_pct) + " %"],
    ["Niveau université (10 ans +)", d => f1(d.part_universite_pct) + " %"]
  ];
  const table = d3.select("#comparaison");
  table.selectAll("*").remove();
  table.append("thead").append("tr").selectAll("th").data(["Mesure (RGPH 2023)", ...cols.map(d => d === national ? "Mauritanie" : d.nom)])
    .join("th").attr("scope", "col").text(d => d);
  table.append("tbody").selectAll("tr").data(lignesT).join("tr")
    .selectAll("td").data(l => [l[0], ...cols.map(l[1])]).join("td").text(d => d);
  document.getElementById("comparaison-aide").style.display = etat.selection.length === 2 ? "none" : "block";
}

// ---------------------------------------------------------------------------
// Infobulle et surlignage (lisent l'état)
// ---------------------------------------------------------------------------
const bulle = d3.select("#infobulle");
function afficherInfobulle(pcode, e) {
  if (!pcode) { bulle.style("opacity", 0); return; }
  const d = parCode.get(pcode), I = ind();
  const tx = I.taux(d);
  bulle.html(`<div class="tt-titre">${d.nom}</div>` +
    `<div class="tt-ligne">${I.libelle}</div>` +
    `<div class="tt-val">${estVide(tx) ? "pas de valeur" : f1(tx) + " %"}</div>` +
    (estVide(tx) ? `<div class="tt-ligne">aucun milieu rural (cellule vide, pas un zéro)</div>` : "") +
    `<div class="tt-ligne">Population concernée : <b>${estVide(I.pop(d)) ? "aucune" : fEntier(I.pop(d))}</b> (${I.libPop})</div>` +
    (I.effectif ? `<div class="tt-ligne">${I.libEffectif} : <b>${fEntier(I.effectif(d))}</b></div>` : "") +
    (I.milieu && !estVide(I.pop(d)) && I.pop(d) < SEUIL_PETITE_POP ? `<div class="tt-warn">⚠ moins de ${fEntier(SEUIL_PETITE_POP)} personnes : taux fragile</div>` : "") +
    `<div class="tt-aide">Clic ou Entrée : comparer</div>`);
  let px, py;
  if (e && e.pageX != null && e.type !== "focus") { px = e.pageX; py = e.pageY; }
  else { const r = e.target.getBoundingClientRect(); px = r.right + scrollX; py = r.top + scrollY; }
  const largeur = bulle.node().offsetWidth;
  bulle.style("left", Math.min(px + 14, scrollX + innerWidth - largeur - 8) + "px").style("top", (py + 14) + "px").style("opacity", 1);
}
function majSurlignage() {
  d3.selectAll(".wilaya, .barre, .bulle, .cercle")
    .classed("survol", d => d?.pcode === etat.survol)
    .classed("choisi", d => etat.selection.includes(d?.pcode));
}

// ---------------------------------------------------------------------------
// Textes du récit (calculés depuis le fichier)
// ---------------------------------------------------------------------------
function majTextes() {
  const I = ind(), effectifs = etat.mode === "effectifs";
  document.getElementById("titre-carte").textContent = effectifs ? `${I.libEffectif}, par wilaya (2023)` : `${I.libelle}, par wilaya (2023)`;
  document.getElementById("sous-carte").textContent = effectifs
    ? "Cercles : surface proportionnelle à l'effectif ; couleur : taux (même échelle que les barres). Projection Equal Earth."
    : `${I.definition}, en %. Classes de Jenks. Projection Equal Earth.`;
  document.getElementById("titre-barres").textContent = effectifs ? `Classement : ${I.libEffectif.toLowerCase()}` : `Classement : ${I.court}`;
  document.getElementById("sous-barres").textContent = effectifs
    ? "Nombre de personnes ; couleur = taux. Pas de valeur nationale (un total n'est pas une référence pour une wilaya)."
    : `Trait pointillé : valeur nationale (ligne « Total » du fichier).`;
  document.getElementById("btn-taux").setAttribute("aria-pressed", !effectifs);
  document.getElementById("btn-effectifs").setAttribute("aria-pressed", effectifs);
  document.getElementById("btn-effectifs").disabled = !I.effectif;
  document.getElementById("btn-effectifs").title = I.effectif ? "" : "Le fichier ne publie pas d'effectifs par milieu";
  document.getElementById("choix-indicateur").value = etat.indicateur;

  const av = document.getElementById("avertissement");
  if (I.milieu) {
    const petits = wilayas.filter(d => !estVide(I.pop(d)) && I.pop(d) < SEUIL_PETITE_POP);
    const vides = wilayas.filter(d => estVide(I.taux(d)));
    av.style.display = "block";
    av.innerHTML = (vides.length ? `Hachures : ${vides.map(d => d.nom).join(", ")} n'ont pas de milieu rural (cellule vide, ce n'est pas un zéro). ` : "") +
      (petits.length ? `⚠ Taux fragiles, ${I.libPop} inférieure à ${fEntier(SEUIL_PETITE_POP)} : ` +
        petits.map(d => `${d.nom} (${f1(I.taux(d))} % sur ${fEntier(I.pop(d))} hab.)`).join(", ") + "." : "");
  } else av.style.display = "none";
}

function maj() { majTextes(); dessinerCarte(); dessinerBarres(); dessinerNuage(); dessinerComparaison(); majSurlignage(); }

// Textes fixes (chiffres lus dans le fichier)
const W = n => wilayas.find(d => d.wilaya === n);
document.getElementById("kpi-pop").textContent = fEntier(national.population);
document.getElementById("kpi-occ").textContent = f1(national.taux_occupation_14_64) + " %";
document.getElementById("kpi-chom").textContent = f1(national.taux_chomage_14_64) + " %";
document.getElementById("kpi-emp").textContent = fEntier(national.occupes_14_64);
document.getElementById("ctx-occ").textContent = f1(national.taux_occupation_14_64) + " %";
document.getElementById("ctx-chom").textContent = f1(national.taux_chomage_14_64) + " %";
const top = wilayas.slice().sort((a, b) => b.taux_occupation_14_64 - a.taux_occupation_14_64);
const nkcEmplois = d3.sum(wilayas.filter(d => d.wilaya.startsWith("Nouakchott")), d => d.occupes_14_64);
document.getElementById("obs-texte").innerHTML =
  `En 2023, ${top[0].nom} (${f1(top[0].taux_occupation_14_64)} %), ${top[1].nom} (${f1(top[1].taux_occupation_14_64)} %) et ` +
  `${top[2].nom} (${f1(top[2].taux_occupation_14_64)} %) ont les taux d'occupation les plus élevés, contre ` +
  `${f1(national.taux_occupation_14_64)} % pour le pays&nbsp;; ${top[14].nom} est dernier (${f1(top[14].taux_occupation_14_64)} %). ` +
  `Mais ${top[0].nom} ne compte que ${fEntier(top[0].occupes_14_64)} personnes en emploi, quand les trois wilayas de Nouakchott en comptent ` +
  `${fEntier(nkcEmplois)} (${f1(100 * nkcEmplois / national.occupes_14_64)} % des emplois du pays). Basculez en <b>effectifs</b> pour le voir.`;
const inc = W("Inchiri"), tz = W("Tiris Zemmour"), dn = W("Dakhlet Nouadhibou");
document.getElementById("contre-texte").innerHTML = `<dl class="analyse">
  <div><dt>Observation</dt><dd>Avec « part des femmes » en abscisse, les wilayas à fort taux d'occupation sont celles où les femmes sont minoritaires&nbsp;:
  Inchiri (${f1(inc.part_femmes_pct)} % de femmes), Tiris Zemmour (${f1(tz.part_femmes_pct)} %), Dakhlet Nouadhibou (${f1(dn.part_femmes_pct)} %), contre ${f1(national.part_femmes_pct)} % au niveau national.</dd></div>
  <div><dt>Comparaison</dt><dd>Dans ces trois wilayas, le chômage déclaré des femmes atteint ${f1(inc.taux_chomage_14_64_femmes)} %, ${f1(tz.taux_chomage_14_64_femmes)} % et ${f1(dn.taux_chomage_14_64_femmes)} %, contre ${f1(inc.taux_chomage_14_64_hommes)} %, ${f1(tz.taux_chomage_14_64_hommes)} % et ${f1(dn.taux_chomage_14_64_hommes)} % pour les hommes (national&nbsp;: ${f1(national.taux_chomage_14_64_femmes)} % contre ${f1(national.taux_chomage_14_64_hommes)} %).</dd></div>
  <div><dt>Interprétation</dt><dd>Le « nord qui emploie » est surtout un nord où vivent beaucoup d'hommes actifs&nbsp;: la moyenne de wilaya mélange des situations très différentes selon le sexe.</dd></div>
  <div><dt>Hypothèse</dt><dd>Des emplois miniers et portuaires attireraient des hommes venus d'ailleurs (facteur de confusion&nbsp;: la composition de la population). Il faudrait des données de migration et d'emploi par secteur pour le tester.</dd></div>
  <div><dt>Limite</dt><dd>15 moyennes de wilaya ne disent rien des individus (erreur écologique)&nbsp;; données déclaratives du recensement.</dd></div></dl>`;
document.getElementById("conclusion").innerHTML =
  `Par habitant de 14-64 ans, la chance d'avoir un emploi est plus forte dans le nord minier et à Nouakchott-Ouest, mais surtout pour les hommes. ` +
  `En nombre de personnes, le problème est à Nouakchott&nbsp;: Nouakchott-Nord et Nouakchott-Sud cumulent ${fEntier(W("Nouakchott-Nord").chomeurs + W("Nouakchott-Sud").chomeurs)} chômeurs ` +
  `(${f1(100 * (W("Nouakchott-Nord").chomeurs + W("Nouakchott-Sud").chomeurs) / national.chomeurs)} % des chômeurs du pays) avec des taux de chômage de ` +
  `${f1(W("Nouakchott-Nord").taux_chomage_14_64)} % et ${f1(W("Nouakchott-Sud").taux_chomage_14_64)} %. ` +
  `Adrar cumule le taux d'occupation le plus bas (${f1(W("Adrar").taux_occupation_14_64)} %) et le chômage le plus haut (${f1(W("Adrar").taux_chomage_14_64)} %), sur peu de personnes (${fEntier(W("Adrar").pop_14_64)} personnes de 14-64 ans). ` +
  `Ces chiffres décrivent des wilayas en 2023, pas des causes.`;

// Écouteurs
document.getElementById("choix-indicateur").addEventListener("change", e => definirIndicateur(e.target.value));
document.getElementById("btn-taux").addEventListener("click", () => definirMode("taux"));
document.getElementById("btn-effectifs").addEventListener("click", () => definirMode("effectifs"));
document.querySelectorAll("[data-x]").forEach(b => b.addEventListener("click", () => definirX(b.dataset.x)));

maj();
