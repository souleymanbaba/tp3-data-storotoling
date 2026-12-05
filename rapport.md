# TP : Où sont les opportunités ?

Nom : **Souleyman Baba** — Matricule : **22018**  
Date : 5 décembre 2026  
Dépôt GitHub : *(à compléter : https://github.com/VOTRE-COMPTE/TP_SIG_D3)*  
Site déployé (bonus E) : *(à compléter : https://VOTRE-COMPTE.github.io/TP_SIG_D3/)*

## Captures

![Carte finale (Jenks)](captures/carte.png)
![Autre classification (quantiles)](captures/carte_methode2.png)
![Troisième classification (intervalles égaux)](captures/carte_methode3.png)
![Récit, ordinateur](captures/recit_ordinateur.png)
![Récit, téléphone (375 px)](captures/recit_telephone.png)
![Récit, bascule en effectifs](captures/recit_effectifs.png)
![Récit, filtre milieu rural (hachures et avertissement)](captures/recit_rural.png)
![Récit, thème sombre automatique](captures/recit_sombre.png)
![Page d'accueil](captures/accueil.png)

## Ce que je remarque dans les données

1. `dataset.csv` compte **16 lignes** pour **15 wilayas** : la première ligne, `Total`, est l'ensemble du pays. C'est elle qui donne les valeurs nationales officielles (ex. `taux_chomage_14_64` = 26,43 %).
2. Les unités ne sont pas homogènes : `taux_chomage_14_64`, `taux_occupation_14_64`… sont en **% (0 à 100)**, alors que `taux_analphabetisme_15_plus`, `part_universite_10_plus`, `part_femmes` sont des **proportions (0 à 1)**.
3. Les trois wilayas de Nouakchott ont `population_rurale` et `taux_chomage_14_64_rural` **vides** : il n'y a pas de milieu rural, ce n'est pas un zéro.
4. Les noms ne concordent pas entre fichiers : `Guidimakha` (RGPH) / `Guidimagha` (COD-AB, bac, EDS) ; `Nouakchott-Nord` (tiret) / `Nouakchott Nord`.
5. L'EDS n'a que **14 régions** : Tiris Zemmour et Inchiri y sont fusionnées (« Tiris Zemour et Inchiri »), et c'est une enquête (estimations), pas un recensement.
6. Le bac a **deux lignes par wilaya** (2025 et 2026), et la catégorie « absents ou annulés » n'existe qu'en 2026.

Vérifications (tâche 0) : `taux_chomage_14_64` est en % (0-100) ; `taux_analphabetisme_15_plus` est une proportion (0-1). Années : limites 2024, recensement 2023, EDS 2019-2021 (enquête), bac 2025-2026, OSM export 2026, population bonus 2022 (projection).

## Thèse initiale

> **En 2023, le taux d'occupation des 14-64 ans est plus élevé dans les wilayas minières et portuaires du nord-ouest (Inchiri, Tiris Zemmour, Dakhlet Nouadhibou) que dans les wilayas agricoles de la vallée du fleuve (Trarza, Brakna, Gorgol, Guidimakha).**

- Indicateur : `taux_occupation_14_64` (`dataset.csv`, RGPH 2023).
- Critère de réfutation : la thèse est fausse si au moins une wilaya du fleuve a un taux d'occupation **supérieur ou égal** à celui d'une des trois wilayas du nord-ouest.

Pourquoi l'écrire avant la carte : pour fixer à l'avance ce qui me ferait changer d'avis, et ne pas choisir après coup la classification ou l'indicateur qui « confirme » (biais de confirmation).

## Jointures (prédictions, diagnostic, validation)

**Prédiction (avant code)** : jointure interne entre `geographic_data.geojson` (`adm1_name`) et `dataset.csv` (`wilaya`) = **11 lignes** ; jointure à gauche = **15 lignes dont 4 sans donnée** (Guidimakha et les trois Nouakchott). `Total` n'a pas de polygone.

**Diagnostic** (console, avec un `Set`) :
- lignes sans polygone : `Total, Guidimakha, Nouakchott-Ouest, Nouakchott-Nord, Nouakchott-Sud` ;
- polygones sans ligne : `Guidimagha, Nouakchott Nord, Nouakchott Ouest, Nouakchott Sud`.

**Correction** : `starter/table_correspondance.csv`, **4 noms convertis** : `Guidimakha → Guidimagha` (orthographe), trois `Nouakchott-X → Nouakchott X` (ponctuation : tiret contre espace). La ligne `Total` n'est pas une wilaya : elle est exclue de la jointure mais conservée à part comme valeur nationale de référence (on ne recalcule pas un taux national en moyennant 15 taux).

**Jointure** : à gauche, `d3.index` sur le nom corrigé (lève une erreur en cas de doublon), puis `feature.properties.donnees = ligne ?? null`.

**Validation** : console « 15 polygones joints / 15 ; sans donnée : 0 ; jointure interne : 15 lignes ; à gauche : 15 lignes ; clés en double : 0 ». `python tools/audit_join.py --table-de-correspondance starter/table_correspondance.csv` : « Jointure interne : 15 lignes ; à gauche : 15 lignes, dont 0 sans donnée » ; il reste `Total` (normal). Mes prédictions (11 / 15 dont 4) correspondent à l'audit sans table. Si une wilaya restait sans donnée, le code affiche un message rouge et s'arrête (`throw`).

Interpréter : sans diagnostic, la jointure interne aurait donné une carte de 11 wilayas, sans erreur ni avertissement : Guidimakha et toute la capitale (≈ 1,45 million d'habitants) auraient disparu en silence. Une moyenne « nationale » calculée sur ce résultat aurait exclu un tiers de la population.

**Jointure spatiale (tâche 1.3)** : `d3.geoContains` après `rembobinerPourD3` (aire max d'une wilaya : 0,0064 sr ; sans rembobinage, chaque wilaya couvre le complément du globe et le premier point est « contenu » dans 14 wilayas sur 15, ce qui est absurde).

| Wilaya | Établissements OSM | dont universités |
|---|---:|---:|
| Adrar | 24 | 0 |
| Assaba | 41 | 0 |
| Brakna | 32 | 0 |
| Dakhlet Nouadhibou | 12 | 0 |
| Gorgol | 20 | 0 |
| Guidimagha | 30 | 0 |
| Hodh Chargui | 21 | 1 |
| Hodh El Gharbi | 14 | 0 |
| Inchiri | 2 | 0 |
| Nouakchott Nord | 98 | 0 |
| Nouakchott Ouest | 115 | 14 |
| Nouakchott Sud | 141 | 4 |
| Tagant | 15 | 0 |
| Tiris Zemmour | 10 | 0 |
| Trarza | 14 | 1 |
| **Hors wilaya** | **67** | |
| **Total** | **656** | |

Somme conservée : 589 + 67 = 656, identique à l'audit. Les points hors wilaya sont sur la côte (ex. −17,089 ; 20,832, près de Nouadhibou, sur le littoral simplifié) ou le long du fleuve Sénégal (ex. −16,427 ; 16,200) : la simplification à 0,01° des limites, ou des établissements situés au Sénégal / au Mali, les placent hors polygone.

Interpréter : cette carte mesure surtout l'activité des cartographes bénévoles (Nouakchott Ouest : 115 points, Inchiri : 2). Pour trancher, il faudrait le recensement officiel des établissements (annuaire du ministère de l'Éducation).

## Indicateur choisi

Mesures calculées (console) :

| | Inchiri | Nouakchott-Sud |
|---|---:|---:|
| Chômeurs (actifs − occupés) | 2 593 | 77 419 |
| Part des emplois du pays | 1,2 % | 13,6 % |
| Emplois pour 1 000 personnes de 14-64 ans | 568,6 | 346,9 |
| Densité de population | 0,9 hab./km² | 1 835,6 hab./km² |
| Chômage recalculé / fichier | 18,12 % / 18,12 % | 35,99 % / 35,99 % |

Dénominateurs : part = total national des occupés ; taux = population de 14-64 ans ; densité = `area_sqkm` ; le nombre absolu n'en a pas.

**Choix : `taux_occupation_14_64`** (occupés ÷ population de 14-64 ans). Il répond à la question « où une personne en âge de travailler a-t-elle le plus de chances d'avoir un emploi ? », ne dépend pas de la taille de la wilaya (contrairement aux effectifs) et ne dépend pas de qui se déclare actif ou inactif (contrairement au taux de chômage).

Interpréter : « Nouakchott-Sud compte 137 683 personnes en emploi, douze fois plus qu'Inchiri (11 715) » et « on a moins de chances d'avoir un emploi à Nouakchott-Sud (34,7 %) qu'en Inchiri (56,9 %) » sont deux phrases vraies : la première compte des personnes, la seconde rapporte ces personnes à une population très différente (396 872 contre 20 603 personnes de 14-64 ans).

## Classification

Seuils calculés dans le code pour `taux_occupation_14_64` (5 classes, palette séquentielle YlGnBu) :

| Méthode | Seuils | Wilayas par classe |
|---|---|---|
| Ruptures naturelles (Jenks) | 32,10 · 36,88 · 43,86 · 56,86 | 1 · 6 · 4 · 3 · 1 |
| Quantiles | 33,25 · 34,49 · 37,22 · 43,93 | 3 · 3 · 3 · 3 · 3 |
| Intervalles égaux | 34,22 · 39,88 · 45,54 · 51,20 | 6 · 5 · 2 · 1 · 1 |

**Choix : Jenks, 5 classes.** Avec 15 valeurs très asymétriques (Inchiri à 56,9 % loin devant), Jenks isole les deux valeurs extrêmes (Inchiri en haut, Adrar à 28,6 % en bas) et regroupe les wilayas réellement proches, comme les quatre wilayas du sud-est entre 36,9 et 37,7 %. Les quantiles coupent au contraire des valeurs presque identiques : **Hodh El Gharbi (36,9 %) et Hodh Chargui (37,3 %)** sont séparés en deux classes, et **Assaba et Hodh Chargui** se retrouvent dans la même classe que Dakhlet Nouadhibou (43,9 %), 6 points plus haut. **Nouakchott-Sud** (34,7 %) change aussi de couleur : classe 2 avec Jenks, classe 3 avec les quantiles. Les intervalles égaux, eux, mettent 11 wilayas dans les deux classes les plus claires et ne montrent presque plus de contraste. La légende donne les bornes réelles (min – max observés) et le nombre de wilayas de chaque classe, pour que le lecteur juge la découpe.

Vérifications : chaque wilaya a exactement une couleur ; aucune classe vide pour cet indicateur ; avec `scaleThreshold`, une valeur égale à un seuil va dans la classe supérieure, ce qui est cohérent avec la légende (les seuils Jenks sont les plus petites valeurs des classes 2 à 5).

Interpréter (seuil du ministre) : un ministre choisirait des seuils qui mettent le plus de wilayas « au-dessus de la moyenne nationale » (par exemple un seuil unique à 34 %). Un journaliste critique couperait à 36,2 % (valeur nationale) pour montrer que 8 wilayas sur 15 sont en dessous. C'est pourquoi la légende indique la méthode, les bornes et la valeur nationale.

## Choix de mise en page

- **Titre** affirmatif : « C'est dans le nord minier et à Nouakchott-Ouest qu'une personne de 14-64 ans a le plus de chances d'avoir un emploi ». Il reste vrai avec les trois classifications (Inchiri, Tiris Zemmour, Nouakchott-Ouest et Dakhlet Nouadhibou sont les quatre premières dans tous les cas).
- **Sous-titre** : indicateur, définition (occupés ÷ population de 14-64 ans), unité (%), année (2023), valeur nationale (36,2 %).
- **Projection Equal Earth** (aires égales), nommée dans la source.
- **Carton** pour les trois wilayas de Nouakchott (illisibles à l'échelle du pays), relié par un trait de rappel.
- **Étiquettes directes** (nom + valeur) : pas besoin d'aller-retour vers la légende.
- **Palette séquentielle** YlGnBu (ColorBrewer), lisible par les daltoniens et en niveaux de gris ; hachures prévues pour une donnée absente.
- **Pas d'échelle ni de flèche du nord** : carte d'un seul pays, nord en haut, et la projection Equal Earth fait varier l'échelle selon la latitude (une barre unique serait fausse).
- **Source** complète : organisme, fichier, colonne, année, licence des limites, auteur.

### Interface (design de l'application)

Les trois pages (accueil, carte, récit) partagent une feuille de style unique, `starter/style.css`, sans aucune ressource externe (le TP doit fonctionner hors ligne) :
- **barre de navigation** fixe (accueil · carte · récit), page courante signalée par `aria-current` ;
- **cartes** (fond blanc, coins arrondis, ombre douce) pour chaque vue ; **indicateurs clés** nationaux en tête du récit (population, taux d'occupation, chômage, emplois), lus dans la ligne `Total` ;
- **contrôles segmentés** (classification, taux / effectifs, axe du nuage) et liste déroulante stylée ;
- **étapes numérotées** du récit (1 à 6) ; les six rubriques du contre-exemple en grille de cartes ;
- **thème sombre automatique** (`prefers-color-scheme`), couleurs définies par variables CSS ; les palettes de données (YlGnBu, YlOrRd) ne changent pas, pour garder la même lecture ;
- **responsive** : grille carte + barres sur deux colonnes au-delà de 900 px, une colonne en dessous ; tableaux défilants ; vérifié à 375 px ;
- **accessibilité** : focus visible, formes atteignables au clavier, infobulle au focus, `prefers-reduced-motion` respecté ;
- partie 1 : infobulle au survol, transitions de couleur entre classifications et tableau des seuils des trois méthodes, qui surligne la méthode affichée.

## Interprétation (Observation, Comparaison, Interprétation, Hypothèse, Preuve, Limite)

- **Observation** : en 2023, le taux d'occupation des 14-64 ans est de 56,9 % en Inchiri, 47,5 % au Tiris Zemmour et 43,9 % à Dakhlet Nouadhibou.
- **Comparaison** : c'est 6 à 20 points de plus que la valeur nationale (36,2 %) et que toutes les wilayas du fleuve (de 32,1 % en Brakna à 37,2 % en Guidimakha) ; Adrar, pourtant au nord, est dernier (28,6 %).
- **Interprétation** : cela suggère que les chances d'emploi sont plus fortes là où se trouvent les activités minières et portuaires que dans le nord en général.
- **Hypothèse** : une explication possible serait l'attraction de travailleurs adultes (surtout des hommes) par les mines et le port ; il faudrait des données de migration et d'emploi par secteur pour la tester.
- **Preuve** : `dataset.csv`, colonnes `taux_occupation_14_64`, `occupes_14_64`, `pop_14_64`, ligne `Total` ; recalcul occupés ÷ pop 14-64 conforme au fichier.
- **Limite** : moyennes de wilaya (MAUP : une wilaya presque vide comme Inchiri, 20 603 personnes de 14-64 ans, pèse autant sur la carte que Nouakchott-Sud, 396 872) ; données déclaratives (emploi informel peut-être sous-déclaré) ; une seule date.

## Interactions justifiées

| Interaction | Question du lecteur à laquelle elle répond | Ce qu'elle révèle | Ce qu'elle peut cacher ou fausser |
|---|---|---|---|
| Survol / focus clavier (carte, barres, nuage) → infobulle + surlignage dans toutes les vues | « Quelle est la valeur exacte de cette wilaya, et sur combien de personnes repose-t-elle ? » | Nom, taux, unité, population concernée et effectif ; la même wilaya surlignée partout | Rien de nouveau si l'étiquette directe suffit ; sur téléphone, le survol devient un tap |
| Clic / Entrée → tableau de comparaison de deux wilayas avec la valeur nationale | « Comment cette wilaya se compare-t-elle à une autre ? » | Taux et effectifs côte à côte, chômage femmes / hommes | Comparer deux wilayas choisies peut faire oublier les 13 autres |
| Sélecteur d'indicateur (occupation, chômage, chômage urbain, chômage rural) | « La conclusion tient-elle avec un autre indicateur ? » | Le chômage donne une autre géographie (Nouakchott et Adrar en tête) ; hachures et avertissement pour le rural | Un lecteur peut choisir l'indicateur qui l'arrange (Q19) |
| Bascule taux / effectifs (transition des barres, cercles proportionnels `scaleSqrt`) | « Où sont les gens concernés, en nombre ? » | Nouakchott-Sud et Nord, Hodh Chargui en tête ; Inchiri dernier | Les effectifs favorisent mécaniquement les grandes wilayas |
| Choix de l'axe horizontal du nuage (part des femmes, université, urbaine) | « Une caractéristique de la population accompagne-t-elle le taux ? » | Corrélation r = −0,86 entre part des femmes et taux d'occupation | Corrélation entre 15 moyennes, pas entre individus (erreur écologique) |

Six étapes du récit (tâche 2.1) : **question** (où sont les opportunités ?) ; **contexte** (26,4 % au RGPH, différent des 14,04 % de l'enquête emploi ANSADE T3 2026) ; **première observation** (taux d'occupation le plus haut dans le nord minier) ; **exploration** (carte et barres liées, comparaison de deux wilayas) ; **contre-exemple** (effectifs et nuage « part des femmes ») ; **conclusion** (deux priorités selon la question, sans causalité). Disposition : carte et barres côte à côte sur ordinateur, l'une sous l'autre sur téléphone ; nuage et contre-exemple en dessous ; conclusion et source à la fin. Choix éditorial annoncé : la page s'ouvre sur les **taux**, triés par ordre décroissant, avec une palette séquentielle ; le texte d'observation invite explicitement à basculer en effectifs.

Le message principal se lit sans toucher à la page (titre, texte d'observation, conclusion). Interaction qui ne change aucune conclusion : le survol, si l'étiquette de la barre suffit. Je le garde pour la population concernée (Q13) et l'accessibilité.

État : **5 fonctions modifient l'état** (`definirIndicateur`, `definirMode`, `definirX`, `definirSurvol`, `basculerSelection`) ; **2 fonctions le lisent** pour redessiner (`maj`, qui appelle les vues, et `majSurlignage`). Testé à 375 px (capture téléphone).

## Ma thèse mise à l'épreuve

- **Ce que je pensais** : le taux d'occupation 2023 est plus élevé dans le nord-ouest minier et portuaire que dans la vallée du fleuve.
- **Vue qui l'a testée** : le nuage « part des femmes × taux d'occupation » et la bascule en effectifs (partie 2).
- **Observation** : sur les taux, la thèse tient (minimum du nord-ouest 43,9 % > maximum du fleuve 37,2 %). Mais le taux d'occupation baisse quand la part des femmes augmente (r = −0,86 sur 15 wilayas) ; en Inchiri, le chômage déclaré est de 47,4 % pour les femmes contre 11,5 % pour les hommes. En effectifs, Inchiri est dernier (11 715 emplois) et Nouakchott concentre 32,2 % des emplois du pays.
- **Interprétation** : le contre-exemple aurait pu renverser la thèse (si le fleuve avait eu des taux plus forts, ou si le nord avait eu un chômage féminin bas) : c'est un vrai test.
- **Conclusion : thèse nuancée.** « Plus de chances d'emploi dans le nord-ouest minier en 2023 (`taux_occupation_14_64`, RGPH 2023), surtout pour les hommes, et pour très peu de personnes ».
- **Hypothèse** (non prouvée) : une population active masculine attirée par les mines et le port (composition de la population = facteur de confusion).

Qu'est-ce qui me ferait changer d'avis une deuxième fois ? Le taux d'occupation **par sexe et par wilaya** (le fichier ne donne que l'activité et le chômage par sexe) et des données de migration interne : si les femmes du nord-ouest avaient elles aussi un taux d'occupation élevé, la thèse redeviendrait générale.

## Réponses Q1 à Q20

**Q1.** Avec une jointure interne sans correspondance, Guidimakha et les trois Nouakchott disparaissent de la carte (11 polygones colorés). Une moyenne « nationale » calculée sur ces 11 lignes exclurait environ 1,81 million d'habitants sur 4,93 millions (`population`). C'est plus dangereux qu'une erreur, car rien ne signale le problème : la carte et le chiffre ont l'air justes.

**Q2.** `bac_2025_2026_wilaya.csv` : 30 lignes, 2 par wilaya (2025 et 2026). La jointure donne 30 lignes pour 15 polygones (cardinalité n:1) : chaque polygone serait dessiné deux fois (la dernière couleur gagne) et une somme compterait deux fois les candidats. Clé unique : filtrer une année (`annee == 2026`) avant de joindre, ou utiliser la clé composite `wilaya + annee` et pivoter les années en colonnes.

**Q3.** L'EDS a 14 régions car **Tiris Zemmour et Inchiri** sont fusionnées en une seule région d'enquête (« Tiris Zemour et Inchiri », 787 femmes et 383 hommes interrogés). Attribuer la même valeur aux deux wilayas leur prêterait une valeur qui n'est pas la leur. Solutions honnêtes : (1) dessiner un seul polygone fusionné (`d3.merge`/union des deux formes) avec une légende qui le dit, ce qui coûte du code et change la carte ; (2) laisser les deux wilayas hachurées « valeur régionale commune » avec une note et l'effectif d'enquête, ce qui coûte une donnée en moins pour le lecteur.

**Q4.** Années : chômage RGPH 2023 ; internet EDS 2019-2021 ; bac 2025 et 2026. Le sous-titre doit l'écrire : « Chômage : recensement 2023 ; internet : enquête EDS 2019-2021 ; bac : session 2026 ». Une population projetée de 2022 ne doit pas servir de dénominateur à des admis de 2025 : années différentes, populations différentes (tous âges contre candidats) et projection estimée. Le bon dénominateur est `inscrits` ou `presents`.

**Q5.** `taux_chomage_14_64` vaut 26,43 (en %, 0-100), `taux_analphabetisme_15_plus` vaut 0,3069 (proportion 0-1). Sur un même axe, l'analphabétisme semble nul (0,3 contre 26,4). Écrire « % » dans les deux légendes ferait lire « 0,31 % d'analphabètes » au lieu de 30,7 %. Il faut convertir (× 100) avant.

**Q6.** Non, ce ne sont pas des zéros. 0 université dans OSM veut dire « personne n'a cartographié d'université », pas « aucune université ». L'absence de chômage rural à Nouakchott veut dire « il n'y a pas de milieu rural » (cellule vide → `null`). Sur la carte : hachures, entrée de légende « donnée absente / sans milieu rural », jamais la couleur de la classe la plus basse. Dans le code, on teste `v == null` avant tout calcul (`+null` vaut 0).

**Q7.** Non. La wilaya qui a le plus de personnes en emploi est **Nouakchott-Sud** (`occupes_14_64` = 137 683), mais son `taux_occupation_14_64` est de 34,7 %, sous la valeur nationale (36,2 %). C'est **Inchiri** qui offre les meilleures chances (56,9 %) avec seulement 11 715 personnes en emploi.

**Q8.** En aplats du **nombre** de chômeurs, Nouakchott-Sud (77 419) et Nouakchott-Nord (71 672) sont les plus foncés, mais minuscules ; Hodh Chargui (28 659 chômeurs) colore une immense surface. La couleur est perçue par unité de surface : une grande ou très peuplée wilaya fonce mécaniquement. Pour un nombre, il faut des **cercles proportionnels** (surface ∝ effectif, `d3.scaleSqrt`), comme dans la bascule « effectifs » de la partie 2.

**Q9.** Avec 15 wilayas et 5 classes, les quantiles mettent **3 wilayas** dans la classe la plus foncée : Inchiri (56,9), Tiris Zemmour (47,5), Nouakchott-Ouest (44,2). Dakhlet Nouadhibou (43,9), à 0,35 point, tombe dans la classe en dessous : des valeurs très proches sont séparées, et une valeur extrême (Inchiri) est noyée avec des valeurs 12 points plus basses. Avec les intervalles égaux, la classe la plus foncée ne contient qu'**Inchiri** (≥ 51,2) et 11 wilayas se partagent les deux classes les plus claires : la valeur extrême écrase le contraste.

**Q10.** Sur `taux_chomage_14_64` : les **intervalles égaux** donnent 6 · 4 · 2 · **0** · 3 wilayas (une classe vide) : seules Nouakchott-Nord, Nouakchott-Sud et Adrar sont dans la classe la plus foncée, soit « quelques wilayas en difficulté ». Les **quantiles** forcent 3 wilayas par classe et mettent 6 wilayas dans les deux classes foncées, soit « un pays coupé en deux » ; ils séparent même Guidimakha (19,37 %) et Assaba (19,43 %), à 0,06 point d'écart. La classification fausse est celle des quantiles : elle invente des ruptures entre valeurs identiques. Les intervalles égaux sont plus fidèles ici (il y a bien un groupe de 3 wilayas à plus de 35 %), mais la classe vide doit être signalée dans la légende.

**Q11.** Wilayas au chômage le plus bas : Inchiri (18,12 %), Hodh Chargui (18,94 %), Guidimakha (19,37 %). Écart au national (26,43 %) : Hodh Chargui −7,5 points de chômage, mais seulement +1,1 point de taux d'occupation (37,27 contre 36,22) ; Guidimakha −7,1 points de chômage et +1,0 point d'occupation. Le premier écart est bien plus grand parce que leur **taux d'activité** est bas (45,98 % et 46,13 % contre 49,24 %) : beaucoup de personnes ne se déclarent pas actives, donc ne comptent pas comme chômeuses. **Inchiri** fait exception : chômage −8,3 points et occupation **+20,6 points**, car son taux d'activité est très élevé (69,44 %). Un chômage faible ne signifie donc pas un marché du travail solide.

**Q12.** Trarza : chômage urbain 28,27 %, rural 20,49 %, ensemble 23,09 %. Tiris Zemmour : urbain 35,23 %, rural 2,02 %, ensemble 25,60 %. La valeur unique cache un écart de 8 à 33 points entre milieux, et dépend de la part de population urbaine (31 % en Trarza, 86 % au Tiris Zemmour). Pour tout le pays, 26,43 % cache 31,04 % en urbain et 19,48 % en rural, ainsi que 24,70 % pour les hommes contre 28,85 % pour les femmes.

**Q13.** Parce qu'un taux ne dit pas combien de personnes il concerne. Inchiri a un chômage de 18,12 % sur 14 308 actifs ; Hodh Chargui a 18,94 % sur 151 335 actifs (**10,6 fois plus**). Même taux, mais environ 2 600 chômeurs contre 28 700 : la décision d'un organisme d'emploi n'est pas la même.

**Q14.** La page s'ouvre sur les **taux d'occupation**, triés par ordre décroissant, avec une palette où le foncé signifie « plus d'emploi ». Un lecteur qui ne touche à rien retient « le nord minier », alors qu'un état initial en effectifs aurait montré « Nouakchott » ; une palette rouge sur le chômage aurait désigné Nouakchott et Adrar comme « zones en crise ». C'est pourquoi le texte d'observation donne les deux chiffres et invite à basculer.

**Q15.** En milieu rural, le chômage le plus bas est au **Tiris Zemmour : 2,02 %**, sur une population rurale de **10 720 habitants** (tous âges ; les actifs ruraux sont encore moins nombreux, et le fichier ne les donne pas). Je ne le mettrais pas en titre : la page l'affiche avec un avertissement (« taux fragile, population rurale < 15 000 »). Même chose pour l'EDS : les effectifs interrogés vont de 643 femmes (Dakhlet Nouadhibou) à 1 786 (Guidimagha) ; les pourcentages de régions à quelques centaines d'enquêtés ont une marge d'erreur que le fichier ne donne pas.

**Q16.** Non. La plus forte part de niveau université est à Nouakchott-Ouest (13,8 %, chômage 21,7 %), puis Nouakchott-Nord (5,8 %, chômage **35,8 %**) et Inchiri (5,5 %, 18,1 %). Corrélation sur les 15 wilayas : r = 0,12 (quasi nulle). Même avec une association, on ne pourrait pas dire que former plus réduirait ou augmenterait le chômage : ce sont 15 moyennes (erreur écologique), et la ville est un facteur de confusion. Il faudrait des données individuelles (chômage par niveau de diplôme), idéalement suivies dans le temps.

**Q17.** Densités (`population` ÷ `area_sqkm`) : Nouakchott-Nord 2 810 hab./km², Nouakchott-Sud 1 836, Nouakchott-Ouest 328, contre moins de 34 partout ailleurs (0,3 au Tiris Zemmour). La ville concentre à la fois les universités et les diplômés (part université / log densité : r = 0,43) et une population qui se déclare active et cherche un emploi salarié, d'où un chômage déclaré plus élevé (part urbaine / chômage : r = 0,55). La densité ou l'urbanisation peut ainsi faire monter les deux indicateurs sans lien direct entre eux.

**Q18.** On ne peut pas conclure proprement. Problèmes : (1) années différentes (2019-2021 contre 2023) ; (2) 14 régions contre 15 wilayas (Tiris Zemmour et Inchiri fusionnées) ; (3) enquête par sondage avec marge d'erreur contre recensement exhaustif ; (4) populations différentes (femmes de 15-49 ans, ou hommes de 15-59 ans, contre ensemble des 14-64 ans). Même si les deux semblent aller ensemble (Nouakchott-Ouest : 71,6 % d'internet chez les femmes), ce serait au mieux une association entre 14 moyennes.

**Q19.** Une interaction qui ne pourrait que confirmer : un filtre « wilayas minières seulement », ou un tri qui cache les wilayas à faible effectif ; ou encore un sélecteur d'indicateurs limité à ceux où le nord est en tête. Une interaction qui permet de trouver un contre-exemple montre **toutes** les wilayas et change la mesure (effectifs, sexe, milieu) sans que je choisisse le résultat : elle aurait pu renverser ma thèse (c'est le cas du nuage « part des femmes » et de la bascule en effectifs).

**Q20.** Ma carte utilise le RGPH 2023 : le seul chiffre citable est **26,4 %** (14-64 ans, fin 2023, déclaration au recensement). Le sous-titre doit dire « chômage déclaré au recensement RGPH 2023, 14-64 ans, en % des actifs ». On ne peut pas comparer la carte aux 14,04 % (ANSADE, enquête BIT T3 2026), 12,1 % (ILOSTAT 2025, 15 ans et plus) ou 10,3 % (Banque mondiale, estimation modélisée 2025) : méthodes, âges et dates différents.

## Recommandation (250 à 350 mots)

**Note à l'organisme public de l'emploi et de la formation : quelles inégalités géographiques traiter en priorité ?**

Les données du recensement RGPH 2023 (ANSADE) font apparaître deux priorités distinctes, selon que l'on raisonne en chances individuelles ou en nombre de personnes.

**1. En nombre de personnes : Nouakchott-Nord et Nouakchott-Sud.** Ces deux wilayas comptent 149 091 chômeurs déclarés de 14-64 ans, soit 40,9 % des chômeurs du pays (`actifs_14_64 − occupes_14_64`), avec des taux de chômage de 35,8 % et 36,0 % contre 26,4 % au niveau national. La vue « effectifs » de la page interactive les place en tête, loin devant toutes les autres wilayas. Un dispositif implanté là toucherait le plus grand nombre de personnes.

**2. En chances individuelles : Adrar, Brakna et Tagant.** Adrar cumule le taux d'occupation le plus bas (28,6 %) et le chômage le plus élevé (37,8 %) ; Brakna (32,1 %) et Tagant (32,6 %) suivent (carte de la partie 1, `taux_occupation_14_64`). Ces wilayas concernent beaucoup moins de monde (41 580 personnes de 14-64 ans en Adrar) : y agir est un choix d'équité, avec un coût par bénéficiaire plus élevé.

**3. Une inégalité transversale : les femmes.** Dans les wilayas du nord-ouest où l'emploi semble abondant, le chômage déclaré des femmes dépasse 47 % (Inchiri 47,4 %, Tiris Zemmour 52,9 %) contre 11 à 22 % pour les hommes (`taux_chomage_14_64_femmes` / `_hommes`). Une forte moyenne de wilaya ne garantit donc pas des opportunités pour tous.

**Limites qui pourraient changer cette recommandation.** Ces chiffres sont déclaratifs, datent d'une seule période (fin 2023) et décrivent des moyennes de wilaya : ils ne disent rien des causes, ni des individus. Le chômage du recensement (26,4 %) n'est pas comparable à celui de l'enquête emploi ANSADE (14,04 %, normes du BIT, T3 2026). Rien ici ne permet d'affirmer qu'une offre de formation réduirait le chômage.

**À vérifier avant d'agir** : les taux par sexe et par âge au niveau des moughataas, les données de l'enquête emploi par wilaya, et des entretiens de terrain avec les employeurs et les demandeurs d'emploi de Nouakchott et d'Adrar.

*(≈ 340 mots)*

## Journal IA

| Tâche | Outil | Demande (résumée) | Ce que j'ai gardé | Comment je l'ai vérifié | Modifié ou rejeté, et pourquoi |
|---|---|---|---|---|---|
| 1.2 | Claude Code (Claude Opus) | Écrire le diagnostic de jointure (Set) et la jointure à gauche avec `d3.index` | Code de diagnostic, jointure, contrôles console | Comptes identiques à `tools/audit_join.py` (11 → 15 lignes, 0 sans donnée) | Rejeté : supprimer silencieusement la ligne `Total`. Je la garde à part comme valeur nationale (Q-vérification 2.2) |
| 1.3 | Claude Code | Jointure spatiale `d3.geoContains` et compte par wilaya | Boucle de comptage et test « sans rembobinage » | Somme 589 + 67 = 656, comptes par wilaya identiques à l'audit | Message d'aire « ≈ 4π » corrigé en « > 2π », car la valeur affichée ne valait pas 4π |
| 1.5 | Claude Code | Trois échelles (Jenks, quantiles, intervalles égaux) et tableau de seuils | Échelles et calcul des seuils | Seuils recalculés hors navigateur (script Node avec `lib/jenks.js`) : identiques | — |
| 1.6 | Claude Code | Mise en page de la carte (carton Nouakchott, légende, source) | Carton, légende avec bornes réelles, étiquettes directes | Captures relues ; source et année visibles | Modifié : positions d'étiquettes qui se chevauchaient (Assaba, Hodh El Gharbi, Gorgol, Guidimagha) ; flèche du nord et barre d'échelle refusées (inutiles, et fausses en Equal Earth) |
| 2.2-2.4 | Claude Code | Barres liées `.data(…, d => d.pcode).join()`, état partagé, infobulle, bascule taux / effectifs, filtre milieu | Code des trois vues et de l'état | Console sans erreur ; 15 barres ; test à 375 px ; trois clics successifs ne cassent rien (sélection limitée à 2) | Modifié : trait de référence national masqué en mode effectifs (un total n'est pas une référence) |
| 2.5 | Claude Code | Nuage de points avec corrélation de Pearson | Nuage et calcul de r | r recalculé hors navigateur (−0,86 ; 0,12 ; 0,55) | Formulations causales (« les mines expliquent ») retirées du texte : remplacées par une hypothèse |
| Design | Claude Code | Interface moderne et responsive (feuille de style commune, navigation, thème sombre) | `style.css`, nouvelle structure HTML | Captures à 1280 px, à 375 px et en thème sombre ; console sans erreur | Rejeté : police web externe (Google Fonts), car le TP doit marcher sans internet ; palettes de données inchangées en thème sombre |
| Rapport | Claude Code | Rédaction des réponses Q1-Q20 et de la recommandation à partir des chiffres calculés | Structure et chiffres | Chaque chiffre relu dans `dataset.csv` ou dans la sortie console | À relire et reformuler par l'étudiant pour les phases « Sans IA » |

Fonctions clés, en deux lignes :
- `d3.index(wilayas, d => d.nom_geo)` construit un `Map` nom → ligne, et lève une erreur si un nom apparaît deux fois : c'est la jointure et le contrôle des doublons en une seule étape.
- `d3.geoContains(feature, [lon, lat])` teste si un point est dans un polygone sur la sphère ; il exige des anneaux dans le sens d3-geo, d'où `rembobinerPourD3`.
- `d3.scaleThreshold().domain(seuilsJenks(v, 5))` associe chaque valeur à une classe selon des seuils explicites (classe i si seuil[i−1] ≤ x < seuil[i]).
- `.data(wilayas, d => d.pcode).join(...)` associe chaque barre à sa wilaya par le P-code : quand l'indicateur change, la même barre se déplace (mise à jour) au lieu d'être recréée.

## Bonus (si faits)

- **Tâche 2.4 (facultative)** : faite (bascule taux / effectifs avec cercles `scaleSqrt` et transitions ; filtre milieu urbain / rural avec hachures et avertissement sous 15 000 habitants).
- **Bonus B, palier 1** : nuage de points éducation / emploi lié à la carte et aux barres (survol et clic partagés).
- **Bonus E** : à faire après création du dépôt GitHub (Settings → Pages → branche `main`, dossier racine).
