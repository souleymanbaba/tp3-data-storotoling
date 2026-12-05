/* Sens des anneaux : GeoJSON (RFC 7946) contre d3-geo.
 *
 * La norme GeoJSON (RFC 7946, § 3.1.6) demande que l'anneau extérieur d'un polygone
 * tourne dans le sens ANTIHORAIRE. d3-geo travaille sur la sphère et lit le sens
 * inverse : pour lui, un anneau antihoraire entoure « tout le reste du globe ».
 * Symptôme : la carte est un grand rectangle plein, ou fitSize zoome sur le monde entier.
 *
 * Test rapide : d3.geoArea(feature) renvoie une aire en stéradians ; la Terre entière
 * vaut 4π ≈ 12,57. Une wilaya doit donner un tout petit nombre (bien moins que 0,1).
 * Si vous obtenez plus de 2π, le polygone est « retourné ».
 *
 * Fichier fourni dans data/geographic_data.geojson : conforme à la RFC 7946 (antihoraire).
 * Appelez donc rembobinerPourD3() une fois, juste après le chargement.
 */
(function (global) {
  "use strict";

  function inverserAnneaux(geometry) {
    if (geometry.type === "Polygon") {
      return {type: "Polygon", coordinates: geometry.coordinates.map(anneau => anneau.slice().reverse())};
    }
    if (geometry.type === "MultiPolygon") {
      return {type: "MultiPolygon",
        coordinates: geometry.coordinates.map(poly => poly.map(anneau => anneau.slice().reverse()))};
    }
    return geometry; // points et lignes : rien à faire
  }

  /** Renvoie une copie du FeatureCollection, anneaux inversés pour d3-geo. Ne modifie pas l'original. */
  function rembobinerPourD3(featureCollection) {
    return {
      ...featureCollection,
      features: featureCollection.features.map(f => ({...f, geometry: inverserAnneaux(f.geometry)}))
    };
  }

  const api = {rembobinerPourD3};
  if (typeof module === "object" && module.exports) module.exports = api;
  else Object.assign(global, api);
})(typeof window !== "undefined" ? window : globalThis);
