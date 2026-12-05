/* Ruptures naturelles de Jenks (algorithme de Fisher, 1958 ; Jenks, 1977).
 *
 * Idée : ranger n valeurs triées en k classes de façon à minimiser la somme des
 * variances à l'intérieur des classes. On teste toutes les découpes possibles
 * par programmation dynamique : coût en O(k × n²), instantané pour 15 wilayas.
 * C'est le même principe que la démonstration « Mêmes chiffres, autre histoire » du CM 3
 * et que le mode « Ruptures naturelles (Jenks) » de QGIS (TD 2).
 *
 * Utilisation avec D3 :
 *   const seuils = seuilsJenks(valeurs, 5);              // 4 seuils pour 5 classes
 *   const couleur = d3.scaleThreshold()
 *       .domain(seuils)
 *       .range(d3.schemeBlues[5]);
 *
 * Attention : d3.scaleThreshold range x dans la classe i si seuils[i-1] <= x < seuils[i].
 * Les seuils renvoyés sont donc les PLUS PETITES valeurs des classes 2 à k
 * (pas les plus grandes valeurs des classes 1 à k-1), sinon une valeur égale
 * à une borne changerait de classe.
 *
 * Testé par l'équipe pédagogique (comparaison avec une recherche exhaustive).
 */
(function (global) {
  "use strict";

  /** Renvoie les k classes (tableaux de valeurs triées) qui minimisent la variance intra-classe. */
  function classesJenks(valeurs, k) {
    const x = valeurs.filter(v => v !== null && v !== undefined && !Number.isNaN(v))
      .map(Number).sort((a, b) => a - b);
    const n = x.length;
    if (k < 1 || k > n) throw new Error("jenks : il faut 1 ≤ k ≤ nombre de valeurs (" + n + ")");

    // Sommes cumulées pour calculer la variance d'un segment en O(1).
    const s1 = [0], s2 = [0];
    for (let i = 0; i < n; i++) { s1.push(s1[i] + x[i]); s2.push(s2[i] + x[i] * x[i]); }
    const cout = (i, j) => { // somme des carrés des écarts de x[i..j-1]
      const m = j - i, s = s1[j] - s1[i];
      return (s2[j] - s2[i]) - s * s / m;
    };

    // meilleur[c][j] : coût minimal pour ranger les j premières valeurs en c classes.
    const meilleur = Array.from({length: k + 1}, () => new Array(n + 1).fill(Infinity));
    const debut = Array.from({length: k + 1}, () => new Array(n + 1).fill(0));
    meilleur[0][0] = 0;
    for (let c = 1; c <= k; c++) {
      for (let j = c; j <= n; j++) {
        for (let i = c - 1; i < j; i++) {
          const v = meilleur[c - 1][i] + cout(i, j);
          if (v < meilleur[c][j]) { meilleur[c][j] = v; debut[c][j] = i; }
        }
      }
    }
    // Remonter les découpes.
    const classes = [];
    let j = n;
    for (let c = k; c >= 1; c--) {
      const i = debut[c][j];
      classes.unshift(x.slice(i, j));
      j = i;
    }
    return classes;
  }

  /** Seuils à passer à d3.scaleThreshold().domain(...) : k - 1 valeurs. */
  function seuilsJenks(valeurs, k) {
    return classesJenks(valeurs, k).slice(1).map(classe => classe[0]);
  }

  /** Bornes [min, max] de chaque classe, pour écrire la légende. */
  function bornesJenks(valeurs, k) {
    return classesJenks(valeurs, k).map(classe => [classe[0], classe[classe.length - 1]]);
  }

  const api = {classesJenks, seuilsJenks, bornesJenks};
  if (typeof module === "object" && module.exports) module.exports = api;
  else Object.assign(global, api);
})(typeof window !== "undefined" ? window : globalThis);
