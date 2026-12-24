# Livraison — le plan de travail

Chaque item : son fichier, ce qu'il apporte, le script qui le prouve. Coche au fur et à mesure.

## Jalon 0 — la coquille

- [x] `scripts/build_splits.mjs` : Leaguepedia → un shard par split, avec la source dans chaque shard.
- [x] `js/main.js` : roulette (split + équipe), vestiaire en vraies stats, un joueur par rôle.
- [x] `js/hasard.js` : le hasard à graine — `check_graine`.
- [x] `sw.js` : la coquille hors ligne — `check_coquille`.
- [x] Zéro code mort — `check_mort`.
- [x] `scripts/splits.json` : les Mondiaux de 2011 à 2025 ; `scripts/catalogue.mjs` pour les splits de LCS, LEC, LCK et LPL.
- [x] Leaguepedia par `Special:CargoExport` (l'API refuse l'anonyme).
- [x] Les quinze Mondiaux bâtis ; ce que chaque époque mesure est dans docs/donnees.md.
- [ ] Le catalogue des quatre ligues, relu, puis leurs splits par tranches d'années.

## Jalon 1 — les cotes

- [x] `js/cotes.js` : huit sous-cotes, chacune avec ses formules de remplacement par époque ; valeur par rôle ; niveau ; badges lus sur les sous-cotes et les classes des champions.
- [x] Le niveau et les badges dans le vestiaire, jamais la cote.
- [x] `check_cotes` : les remplacements sur des splits d'essai de deux époques.
- [x] `check_cotes` : la borne force / fiche posée sur la première mesure (r = 0,85 sur 279 équipes des Mondiaux ; borne 0,75 à 0,95).
- [x] La sous-cote Économie (participation pour la part de l'or) et le badge 🧩 Chef d'orchestre : Faker 2024 passe de Remplaçant à Régulier.
- [ ] Calibrer `POIDS` ; lire les parties à élimination directe à part (Faker 2024 : Régulier sur les chiffres). Avant : Faker 2024 sortait Remplaçant (ses champions utilitaires rendent peu de dégâts). Une part de la corrélation est circulaire (l'or suit la victoire).
- [ ] Oracle's Elixir (2014 →) : les écarts à 15 min prennent la tête de Ligne, les plaques celle de Pression, la jungle adverse un badge 🐺 Envahisseur.
- [ ] Les objets (déjà dans les shards) : leurs étiquettes de Data Dragon pour lire un build (létalité, tank, enchanteur).
- [x] Le plafond : le coût suit le niveau (Remplaçant 1, Régulier 2, Pilier 3, ★ Étoile 5, ★ Phénomène 7), le cinq tient sous 15 ; un joueur ne se signe que si le reste paie les cases vides — `check_plafond` (2 000 repêchages au hasard, tous complets).
- [ ] Le cache IndexedDB des shards, avec une version des cotes dans sa clé (`COTES_VERSION` à créer avec lui).

## Jalon 1 bis — les images et la carte

- [x] Les photos des joueurs (celle de leur split) et les logos des équipes, copiés dans `img/lp/` hors du dépôt, au déploiement — `scripts/images.mjs`, `pages.yml`.
- [x] Les icônes et illustrations des champions (Data Dragon) ; le bassin de champions sur la carte.
- [x] `js/fiche.js` : la carte d'un joueur, quatre habillages d'époque.
- [ ] lolesports : les visages récents des joueurs que Leaguepedia n'a pas, et la ligne du temps des parties (2023 →).

## Jalon 1 ter — l'interface de Cap 82-0

- [x] `style.css` réécrite sur le système de Cap 82-0 : sept tailles, trois rayons, les couleurs en jetons, Barlow Condensed (`fonts/`, OFL 1.1) pour les titres, les chiffres et les boutons ; la lumière de la Faille sur le noir.
- [x] Le tableau indicateur : le retour (un seul, en haut), le plafond restant et sa jauge pendant qu'on bâtit ; la fiche, le rang et les jetons pendant le split.
- [x] Une action principale par écran, collée en bas ; le vestiaire en bandeau d'équipe et en rangées, « Signer » sur chaque rangée ; le cinq en bandes.
- [ ] Une vérification de la feuille de style à la `check_css` de Cap 82-0 (tailles, rayons, couleurs hors des jetons).
- [ ] Les couleurs de chaque équipe (le bandeau du vestiaire, la teinte du décor), comme les vraies couleurs de club de Cap 82-0.

## Jalon 2 — le moteur

- [x] `scripts/build_splits.mjs` : une ligne par partie dans chaque shard (`matchs`) — les repères du moteur s'y mesurent.
- [x] `MOTEUR.md` : la spécification, mesurée sur les 1 355 parties des Mondiaux (durée, éliminations, écart d'or final, dragons, Nashor, tours, côté bleu).
- [ ] L'écart d'or à 15 min et la ligne du temps (premier sang, première tour) : Leaguepedia ne les a pas — Oracle's Elixir ou lolesports.
- [x] `js/sim.js` : une partie par événements, des tours de 30 s, de 15 à 80 min (phase de lignes, escarmouches, objectifs, combat final), tout son hasard par `hasard()`.
- [x] `check_feuilles` : les égalités de la feuille, et chaque vraie partie rejouée contre ce qui s'est passé (13 repères dans l'intervalle de la mesure).
- [x] Le split au jour le jour (BO1, deux rondes), puis les séries (BO5, six équipes) — `check_graine` étendu au split.
- [x] `js/split.js` : la journée, le classement, les séries, la feuille d'une série.
- [ ] Les parties trop courtes : le combat final ne connaît pas les tours encore debout (1 % sous 18,5 min contre 22,1 au réel).

## Jalon 3 — le Rogue

- [x] `js/sim.js` : les canaux (ligne, combat, objectifs, tardif, rythme, siège, fin, confort), sommés en un seul endroit et bornés ; neutres, ils rejouent la partie calibrée au tirage près — MOTEUR.md §6.
- [x] `data/champions.json` : la classe de chaque champion (Data Dragon), par `build_splits.mjs --champions`.
- [x] `js/repechage.js` : le repêchage des champions avant chacune de tes séries — trois bannissements de chaque côté, ton champion pour chacun de tes cinq dans son vrai bassin ; le confort et la composition (contre celle des vraies équipes) par les canaux — MOTEUR.md §7.
- [x] `js/tableau-repechage.js` : l'écran du repêchage ; le repêchage sur la feuille d'une série.
- [x] `js/rogue.js`, `js/boutique.js` : les jetons recomptés des résultats, trois packs, quinze cartes de plan de jeu, quatre coachs et leurs paliers de confiance — MOTEUR.md §8.
- [x] `check_rogue` : chaque carte, chaque coach au palier III, chaque classe et le repêchage mesurés en paires (12 ligues, 120 paires) ; les bornes par rareté, la visibilité des rares ; les packs rejouent, les jetons se recomptent.
- [x] Une partie de rogue sur plusieurs splits : les mandats et la sauvegarde (jalon 4).
- [x] Les médailles et les déblocages entre deux runs (Cap 82-0 : écussons, vestiaire des déblocages) — jalon 6.
- [ ] Ce que l'écran annonce, en chiffres de la mesure (« ≈ +2 éliminations par partie », `check_chiffres` de Cap 82-0) ; pour l'instant, la direction de chaque canal, en mots.
- [ ] Le pivot du tardif, mesuré sur la ligne du temps des parties (Oracle's Elixir) : ses deux cartes coûtent encore un peu.

## Jalon 4 — la gestion (Cap 82-0)

- [x] `js/partie.js` : la run tenue en journal d'actions ; rejouer le journal redonne la même partie — c'est la sauvegarde (`localStorage` : la graine et le journal) — `check_gestion`.
- [x] La run sur plusieurs splits : le mandat du proprio (les séries, la demie, la finale, le titre), le bilan, jusqu'à deux joueurs gardés sous le plafond ; les jetons (recomptés des splits finis), les cartes et le coach suivent ; un titre gagne la run.
- [x] La roulette à relances : Autre split, Autre équipe, Passer, deux de chaque par repêchage — `check_gestion`.
- [x] Le marché en cours de split, jusqu'à la date limite (mi-split) : trois agents libres par journée (Pilier au plus, tirés du dé du split), « qui sort ? » (titulaire ou banc), 8 🪙 la signature ; le banc, un sixième joueur sous le plafond, qu'on fait jouer ou qu'on relâche.
- [x] La boîte de réception : le proprio (le mandat, les objectifs de six journées payés 10 🪙, l'élan à quatre victoires de suite), l'entraîneur (trois défaites de suite : un événement à trancher, qui bloque la journée), le DG (le marché), le dépisteur (les plus joués de ton prochain adversaire).
- [x] Les commanditaires (repris de Teamfight Manager) : un sur trois, choisi avant la première journée ; chacun paie les parties qui remplissent son objectif, lu sur la vraie feuille contre le tempo réel de tes splits — `check_gestion`.
- [x] Les liens d'origine (repris de LoL Esports Manager) : duos et vestiaires qui ont joué ensemble pour vrai, par les canaux, mesurés en paires — `check_rogue`, MOTEUR.md §9.
- [x] L'entraînement des champions (repris de Teamfight Manager) : un joueur travaille un champion que les autres jouaient à son rôle dans son split ; quatre journées plus tard, il entre au bassin, « entraîné » — `check_gestion`.
- [x] Le joueur qui vieillit : un gardé devient sa version du split réel suivant où il a joué — jalon 6, `check_gestion`.
- [ ] Les objectifs du proprio avec leurs chances (« Probable · Jouable · Coriace », Cap 82-0) et d'autres événements (dilemmes en cours de split).
- [ ] Les échanges avec les équipes de la ligue (un joueur contre un joueur), en plus des agents libres.
- [ ] Le banc qui joue une série au lieu d'une saison : choisir ton cinq au repêchage des champions selon les bassins.

## Jalon 5 — la stratégie au centre

- [x] `js/sim.js` : les objectifs comptent — un dragon et l'âme renforcent le camp, le Nashor aussi trois minutes, le héraut fait tomber une tour ; nouveaux canaux `dragons`, `heraut`, `nashor`, `split`. Calibré sur trois nouveaux repères des vraies parties (le camp qui prend plus de dragons, de Nashor, de hérauts gagne 83 %, 92,5 %, 66 %) — `check_feuilles`, `scripts/calibrer.mjs`, MOTEUR.md §4.
- [x] `js/strategie.js` : sept stratégies (dragons, Nashor, héraut et tours, pousser en solitaire, combats à cinq, agression précoce, tardif) ; chacune demande des joueurs, son gain et son exécution suivent le fit, son prix se paie toujours — MOTEUR.md §10.
- [x] `check_rogue` : chaque stratégie en paires, avec les joueurs de chaque équipe — le tiers le mieux ajusté y gagne (+0,5 à +1,1 victoire par saison), le moins bien ajusté y perd ; chacune se voit sur sa signature.
- [x] L'écran : le plan de match en tête du split, l'écran de la stratégie (le fit en mots, ✓ ≈ ✗ par demande, ce qu'elle gagne et coûte) ; le dépisteur dit l'identité réelle de l'adversaire.
- [ ] Une stratégie par série au repêchage des champions, et ce que la composition des champions lui apporte (une composition de siège pour pousser en solitaire…).
- [ ] Contrer l'identité de l'adversaire : contester son objectif favori.
- [ ] La maîtrise d'une stratégie qui monte avec les parties jouées (Cap 82-0).

## Jalon 6 — le jeu complet (Cap 82-0)

JP, 29 oct. : *regarde hockey et utilise-le pour compléter le jeu*, puis, en cours de route : *pendant la simulation, montrer ce qui se passe sur la Faille, genre plongée, bataille du Nashor, combat d'équipe, poussée de côté*.

- [x] `js/menu.js`, `js/sauvegardes.js` : l'écran titre (Continuer, Nouvelle run), le menu en pleine partie, plusieurs parties sauvegardées, chacune exportée en fichier et importée ; la partie unique d'avant entre une fois dans l'index — smoke.
- [x] `js/meta.js` : le méta entre les runs, rien de compté — chaque partie résumée (ses splits, leurs trophées, galons et records, ses cartes) ; les médailles 🏅 (par split joué, mandat rempli, ronde de séries, titre, run gagnée), le rang à vie, huit déblocages posés au départ d'une run par les règles qui existent (jetons, coach, pack offert, relance, agent libre, gardé, mandat pardonné), ton club (nom, couleur) — `check_meta`.
- [x] `js/partie.js` : la sauvegarde v2 garde les déblocages et le club de son départ ; la v1 se relit — `check_gestion` (une run sur deux avec tous les déblocages).
- [x] `js/palmares.js` : les stats de chaque joueur dans ta ligue, les meneurs, cinq trophées par split (chacun par une colonne), six galons (seuils mesurés sur le moteur : chacun dans 5 à 80 % des splits), les records de ta run ; gravés au bilan — `check_meta`.
- [x] La collection (`js/vitrine.js`) : chaque joueur passé chez toi (signé, pigé au marché, sorti d'un pack, vieilli), une copie par run ; ses finitions (Base, Argent, Or, Holo) et ses galons gravés ; l'album d'un split, équipe par équipe — `check_meta`.
- [x] Le palmarès : le panthéon (le meilleur de toutes tes runs), les trophées de tes joueurs, tes runs.
- [x] Les packs de joueurs (`js/gestion.js`) : trois vrais joueurs tirés par leur niveau (recrues, pros, légendes), un seul signé, sans frais, avant la journée suivante, jusqu'à la date limite ; les trois à la collection — `check_gestion` (les niveaux sortent selon leurs chances).
- [x] Le joueur qui vieillit : un gardé devient sa version du plus proche split réel plus récent, le plafond tient avec elle — `check_gestion`.
- [x] Le split en quatre sections, comme Cap 82-0 : le Bureau (la boîte où se règle une décision, hier soir, le dépisteur, le proprio, le commanditaire), l'Effectif (ton plan, tes joueurs et leurs stats chez toi, les liens, l'entraînement), le Marché (agents libres, packs de joueurs, plan de jeu), la Ligue (classement, calendrier, meneurs, séries) ; la barre du bas — smoke.
- [x] Le direct (`js/direct.js`) : une partie rejouée dans le temps, son pointage, la courbe de l'or (la feuille la garde, sans dé), le fil.
- [x] Le commentateur (`js/commentaire.js`) : des phrases montées pièce par pièce, tirées en paquet, la même graine les redit — `check_commentaire`.
- [x] La Faille au direct (`js/terrain.js`) : la carte dessinée (trois lignes, la rivière, les fosses, les 22 tours), les éliminations où elles arrivent (le moteur garde la ligne d'une élimination de la phase de lignes), et chaque moment nommé et lu dans la feuille — gank, plongée sous la tour, duel, escarmouche, combat d'équipe, bataille du dragon, de l'âme et du Nashor, le Nashor en douce, le héraut qui charge, la poussée de côté, l'assaut final — `check_terrain`.
- [x] La page des règles (`js/regles.js`), chaque chiffre lu de sa constante ; les sons, synthétisés (`js/sons.js`), qui se coupent au menu.
- [x] `scripts/smoke.mjs` : le parcours entier à 390 px, du titre à la reprise d'une partie rechargée, zéro erreur console ; dans l'Action `verifier.yml`.
- [x] Les exigences 🔺 après un premier titre (Cap 82-0, `js/meta.js`) : six crans, chacun ajouté aux autres par une règle qui existe (le mandat, les jetons de départ, le plafond porté par l'effectif, les relances, les gardés, le prix des packs) ; chaque cran paie 25 % de médailles de plus, et gagner au plus haut ouvre le suivant — `check_meta`, `check_gestion`.
- [x] Le repêchage des champions à chaque partie d'une série de séries, comme en vrai : ta série se joue partie par partie (`jouerRonde(L, toi)`), un repêchage et ta stratégie avant chacune, le perdant au bleu ; chaque partie garde son dé — `check_graine` (partie par partie comme d'un bloc), `check_gestion`. Une sauvegarde d'avant (version 2) garde l'ancienne règle et se rejoue pareil.
- [x] Les pouvoirs du coach (Cap 82-0, V21), phase par phase : chaque palier de confiance ouvre un pouvoir qui lit la partie au début d'une phase (lignes, milieu, fin) et la frappe le temps de la phase ; le moteur reste neutre sans pouvoir ; douze pouvoirs mesurés en paires — `check_rogue`, MOTEUR.md § 11.
- [x] La Faille détaillée (JP : *avec les champions et nom joueur ?*, *plus détaillé la faille avec jungle et cie*) : les bois et leurs murs, six camps par côté, les crabes, les inhibiteurs ; les dix joueurs, l'icône de leur champion et leur nom, qui bougent selon la phase et les combats (un mort à sa fontaine) ; le tableau des dix joueurs et leur K/M/A en direct — `check_terrain`, smoke.
- [x] Le coach-personnage complet (Cap 82-0, V21) : choisi au départ de la run, il la fait au complet ; son expérience se recompte des résultats (une série, une ronde de séries, un titre, et une de plus par série gagnée à sa couleur) ; ses niveaux 1 à 5 ouvrent ses pouvoirs aux niveaux 1, 3 et 5 ; un talent aux niveaux 2 et 4 fait grandir de moitié le pouvoir choisi, ouvert ou pas encore ; la boutique ne vend plus de coach. Son staff (Cap 82-0) : huit adjoints, chacun un échange sur les canaux (ce qu'il donne, ce qu'il coûte), un parmi trois offert aux journées 6 et 12, trois au plus et « qui part ? » de trop ; ni cadeau ni piège sur une équipe ordinaire (de −0,42 à +0,38 victoire), chacun visible sur sa signature. Sauvegarde v4 ; une partie d'avant garde son coach acheté et sa confiance — `check_rogue` (le pouvoir grandi sous 2,5 victoires, le personnage complet sous 4), `check_gestion` (l'expérience recomptée à la main, le niveau qui ne descend pas, les talents, une run v3), smoke. **Relu le 2 nov.** : son staff est celui de la V21, que Cap 82-0 a retiré à la V22 → 8 P5 ; l'expérience à la couleur et le talent sur un pouvoir fermé → 8 P6.
- [x] Des parties qui font vraies sur la Faille (JP : *les matchs sur la Faille feelent pas tant vrai*) : les joueurs marchent, convergent vers un combat la demi-minute d'avant et y restent ; ils rentrent à la base en phase de lignes ; un mort gît un instant où il est tombé, puis attend à sa fontaine ; en phase de lignes, seuls ceux de la ligne vont au combat ; le haut pousse sa ligne, les autres tournent ensemble vers l'objectif qui vient ; les sbires avancent vague après vague ; un trait va du tueur à sa victime ; le tableau dit l'or de chacun (la feuille le garde à la minute, sans dé) — `check_terrain`, `check_feuilles`.
- [x] L'interface à la hauteur de Cap 82-0 (JP : *l'interface est pas aussi complète que hockey*), `js/soir.js` : un tableau indicateur sous l'écusson de ton club (ta fiche, ton rang, tes jetons) ; le Bureau en quatre onglets — la Boîte (ce soir, ton plan, à faire, hier soir, la une, les nouvelles du vestiaire, autour de la ligue), le Proprio (ton mandat et sa jauge, les objectifs de six journées, l'élan, le commanditaire), le Coach (son niveau, ses pouvoirs, son staff), le Vestiaire (qui est en feu, qui est en panne, les liens, l'entraînement, ton histoire dans la run) ; « Ce soir » avant chaque partie : l'affiche, la forme des cinq dernières, le face-à-face de vos stats par partie, ce qu'ils priorisent, leur cinq et leur fétiche ; le sommaire d'une partie jouée (la Faille à plat, le pointage, les trois étoiles, les dix joueurs) ; l'Effectif en deux onglets, ton cinq et le tableau de tes joueurs trié par colonne (cette saison chez toi, ou leur vrai split) ; « Jouer ce soir » et « Regarder » dans la barre d'action — smoke.

## Jalon 7 — Tout Cap 82-0, mode par mode

JP, 29 oct. : *je veux qu'on reprenne tout de hockey dans Faille, genre les cartes différentes d'années en années, les background, joueurs en action, etc* ; *même pige initiale de joueurs moins bons, version Cap 82-0 sans décisions et version roguelike, etc, même chose pour TOUT*.

Le principe : chaque règle de Cap 82-0 (`CLAUDE.md`, `docs/decisions.md`) a sa jumelle ici, transposée au vocabulaire de Faille (un split pour une saison, un cinq pour vingt-trois, le plafond en points pour la masse) et prouvée par le script jumeau. Ce qui ne se transpose pas est dit tel quel, en bas. L'ordre : A (les modes et le départ) d'abord, parce que tout le reste s'y accroche ; puis C (les cartes), B, D, E, F, G.

**Relu le 2 nov. 2026** contre Cap 82-0 3.2.14 (`docs/parite-cap82.md`). Ce jalon a été écrit d'après le Cap 82-0 du 29 octobre. Depuis, Cap 82-0 a livré :

- la V22 : les adjoints en main et en séjour, et la banque d'histoires neuve ;
- la V23 : les niveaux, la règle du coach, le salaire ;
- les lots de réglages du 2 nov. : la première run qui laisse bâtir, le Pack Époque ;
- Sur glace.

Ses cases ouvertes restent valables là où elles ne sont pas marquées « → 8 ». Une case marquée « → 8 Pn » est reprise à la tranche n du jalon 8, qui fait foi.

### 7 A — Les deux modes, et le départ du Rogue

- [x] **Le 18-0** (le 82-0 de Cap 82-0 : *juste le repêchage ; la saison se simule d'un coup, les séries se regardent match par match, aucune carte*) : la roulette et le vestiaire, un joueur par rôle sous le plafond, puis le split entier d'un coup, droit au classement ; les séries partie par partie, en direct ; le repêchage des champions joué par le jeu ; aucune carte, aucun coach, aucune décision, aucun jeton ; il compte à la collection, pas aux médailles — `js/meta.js` (`MODES`), `js/partie.js` (une partie porte son mode, sauvegarde v5), `js/menu.js` (le départ : le mode), `check_gestion` (deux 18-0 : le split d'un coup, rien n'attend, les refus), `check_meta`, smoke.
- [x] **L'exhibition** : deux vrais vestiaires, une partie en direct, rien de compté — `js/depart.js`, `js/main.js`, smoke.
- [x] **Le Rogue part faible** (les bouche-trous de Cap 82-0, `bouchesTrousDuDepart`) : le Rogue ne pige plus un cinq complet au vestiaire ; après tes cases, le pack de départ comble chaque rôle vide d'un bouche-trou tiré du dé de la visite (Remplaçant 70 %, Régulier 30 %, de splits au hasard), chacun à ton effectif et à ta collection ; « Des bouche-trous moins pires » les prend un cran plus haut (30/70) ; la roulette est refusée au Rogue — `js/gestion.js` (`tirerBoucheTrous`), `js/partie.js` (`boucheTrous`), `js/depart.js`, `check_gestion` (un bouche-trou par rôle vide, Régulier au plus ; la première run reste dure : 0 titre au premier split sur 8 runs).
- [x] **Le classeur** (Cap 82-0 `departDuClasseur`, `lotoDeCase`) : au départ d'une run, des cases, chacune d'un niveau (une Régulier sans rien, Pilier et ★ Étoile aux déblocages « Une page de plus au classeur », « La page des étoiles » ; l'exigence « Le classeur mince » retire la meilleure), un loto de trois cartes de ta collection de ce niveau dont tu gardes une ou aucune, sous le plafond ; un niveau absent, la case prend celui d'en dessous ; le tirage pur (le dé de la run et la case), recharger redonne les mêmes cartes ; la collection du départ est gardée dans la sauvegarde — `js/partie.js` (`casesDe`, `lotoDe`, `case`), `js/meta.js`, `js/depart.js`, `check_gestion` (chaque loto rejoue, trois au plus, à son niveau ou en dessous, hors des rôles comblés), `check_meta`.
- [x] **Les lotos entre deux splits** : ceux qui restent (une case Pilier et une case Régulier parmi ton effectif du split fini ; le noyau en ajoute une) se tirent en loto par niveau, jamais au choix (JP, Cap 82-0 : *garder des joueurs de run en run devrait être fait dans une loto, pas genre tu peux prendre qui tu veux*) ; le gardé y vieillit comme avant ; les gardés d'une partie d'avant la version 5 se rejouent pareil — `js/partie.js` (`suivant`, `restes`), `js/bureau.js` (le bilan), `check_gestion`. Ceux de ta dernière run passent par la collection et le classeur.
- [x] **Ton joueur de concession** : à la première run, trois ★ Étoiles de splits tirés au hasard, tu en prends une au départ ; sa clé reste au méta et il ouvre chaque run, première case, à sa place sous le plafond — `js/gestion.js` (`tirerEtoiles`), `js/meta.js` (`choisirVedette`), `js/menu.js`, `check_meta`, `check_gestion`.
- [x] **Le plafond qui mord** : une carte du loto ne se prend que si le reste du plafond paie encore chaque rôle vide ; le pack de départ retombe au Remplaçant quand le niveau tiré ne se paie plus ; le plafond tient après chaque action — `js/partie.js`, `js/gestion.js`, `check_gestion`.
- [x] **Les mêmes sections que Cap 82-0** (JP, 30 oct. : *même séparation des pages*) : au Rogue, cinq portes — Bureau (Boîte, Proprio, Coach, Vestiaire), Joueurs, Cinq (les Lignes de Cap 82-0), Marché (agents libres, packs de joueurs, plan de jeu, Album), Ligue (classement, calendrier, meneurs, séries, Palmarès) ; au 18-0, quatre, sans le Marché — `js/main.js` (`SOUS`), `index.html`, smoke (cinq onglets au Rogue, quatre au 18-0).
- [ ] **Le marché signe comme au 18-0** (Cap 82-0, Jalon R : *la liste, et la case calculée*) : la même rangée de vestiaire partout où l'on signe (fait : le marché, un pack, les lotos et le pack de départ, `js/depart.js` `rangee`) ; reste la sortie proposée touchée d'avance et le face-à-face stat par stat avant « Signer » — `js/bureau.js`, `js/fiche.js`, smoke. → 8 P17.

### 7 B — La vie d'une run (ce que Cap 82-0 raconte)

- [ ] **Les histoires de la semaine** (les dossiers de la V10, V20) : une par deux journées environ, tirée de la graine, qui ne sort que si son fait est vrai dans les feuilles jouées, nomme ses joueurs, dit sa voix et ses options en vraies stats de partie ; son option audacieuse est un dé dont l'issue frappe le joueur nommé ; ses effets par les canaux, mesurés en paires — `js/histoires.js` (neuf), `js/scenes.js` (neuf : la voix, le fait, la réplique sans chiffre), `check_histoires` (neuf : le fait vrai, le mot dit le canal, l'effet se voit sur la feuille), `check_rogue`. **Périmé** : la V22 de Cap 82-0 (`js/dossiers.js`, deux réponses, une chose concrète ou un dé sur le joueur nommé) → 8 P10.
- [ ] **Les fils et leurs retours** : un fil de split par joueur qui en mérite un (la série de victoires, la panne du vrai carry, le duo d'un lien, la recrue), lu dans les feuilles, à la une ; un fil fort ouvre un choix dans la Boîte, et son retour se relit quelques journées plus tard avec ses vrais chiffres — `js/soir.js`, `js/gestion.js`, `check_fils` (neuf : chaque chiffre se recompte dans les feuilles, rien ne lit l'avenir). → 8 P14.
- [ ] **Les défis d'un joueur** (les arcs, Jalon P) : ce qu'un arc demande dans SA stat sur ses prochaines parties (des éliminations, des aides, du CS, de la vision, des premiers sangs) ; suivi chaque matin au Vestiaire ; relevé, sa retouche se grave au verso de sa carte pour de bon — `js/defis.js` (neuf), `check_defis` (neuf : né d'un fait relu, mesuré en blocs appariés). **Périmé** : Cap 82-0 n'a plus d'arcs depuis la V22 (`ARCS = {}`) ; rien à transposer.
- [ ] **La lancée et le doute** : un joueur qui vient de beaucoup produire finit mieux tant que ça dure ; le vrai carry en panne doute ; jamais au 18-0 — `js/sim.js` (par les canaux), `check_rogue` (neuf cas : absent du 18-0, borné). → 8 P9 (il lui faut un canal par joueur).
- [ ] **Les suivis** : un choix qui promet pour plus tard (l'objectif du proprio, le fil suivi, le commanditaire) se lit chaque matin à sa maison, en vrais chiffres ; un joueur parti fait tomber sa promesse, et ça se dit — `js/bureau.js`, `check_gestion`. → 8 P14.
- [x] **Ce que ton choix a changé** (fait pour les cartes d'un gros match, `check_saison` ; V3.1, `js/causes.js`) : après une partie, ce qui l'a décidée, cause par cause (une carte, un pouvoir, la stratégie, le repêchage), dite seulement si, retirée seule, elle changeait la partie sur le même dé — `js/causes.js` (neuf), `check_causes` (neuf).
- [ ] **Les galons, les trophées et le panthéon** : déjà là (jalon 6) ; il manque le galon qui monte un badge d'un métal pour le reste de la run, deux au plus, et « son histoire chez toi » gravée à sa carte — `js/palmares.js`, `js/meta.js`, `check_meta`. **Tranché** (Q8) : le galon jouera, après les badges → 8 P16.

### 7 C — Les cartes, comme des cartes

- [x] **Le carton 5:7, recto verso** (`cartonHtml`, `carteHtml` de Cap 82-0) : la carte d'un joueur est un carton qu'on retourne (la toucher, ou « ↻ ») ; le recto (la photo dans la fenêtre de sa série, le rôle, le ruban du niveau, l'édition, le nom sur sa plaque, le logo, ses trois champions, le numéro de la carte et l'année) ; le verso sur la même coque (les vraies stats, le bassin, ses stats chez toi, ses galons, son édition et ses copies, le crédit de la photo) ; la plaque dessous (ses badges, son coût, « ↻ »), puis « Signer » ; l'inclinaison sous le doigt et son reflet — `js/fiche.js`, `style.css` § 5, smoke (le carton est au format 5:7, il se retourne, rien ne déborde). Ton cinq en cartons de front (7 I) ; les stratégies et les coachs à choisir en bande qu'on balaie. Reste : les lotos du classeur en cartes à balayer.
- [x] **Une série par année**, 2011 → 2025 (JP, Cap 82-0 : *chaque année devra être différente*) : quinze séries — Pionnier, Acier, Fleuve, Nuit, Filet d'or, Cristal, Losange, Prisme, Néon, Éclipse, Spectre, Rupture, Mondial, Monochrome, Aurore —, chacune son carton, sa fenêtre, sa plaque du nom, sa police (OFL, `fonts/`, créditée dans `fonts/POLICES.txt`), ses ornements et son verso, inspirée du client et des sites de l'esport de cette année-là, sans police, logo ni élément de Riot ; le split choisit la série, l'équipe la palette, l'édition la parallèle ; une année sans série prend la dernière qui en a une — `js/fiche.js` (`SERIES`, `serieDe`), `style.css` « LES SÉRIES ». Reste : les vraies couleurs des équipes (la palette est pour l'instant une teinte déduite du nom, la même partout pour la même équipe), et `check_css`.
- [x] **Les cinq éditions** (Base, Cadre, Hors-cadre, Or, Holo, `EDITIONS` de Cap 82-0) : l'édition suit les copies (1, 2, 3, 5, 8) et change la carte entière — le Cadre, son réfracteur et son métal brossé ; le Hors-cadre, la photo qui prend toute la carte ; l'Or, le cadre et le nom en feuille d'or et la lumière qui suit la main ; la Holo, le prisme qui tourne, l'arc-en-ciel et le tirage numéroté sur 25 ; le numéro de la carte sur 300 ; une édition ne change rien au jeu — `js/meta.js` (`EDITIONS`, `editionDe`), `js/fiche.js`, `check_meta`, smoke.
- [ ] **Les doublons** : une copie de plus monte l'édition (fait, par `editionDe`) ; reste l'échange d'un doublon, qui offre trois joueurs de splits voisins — `js/meta.js`, `check_meta`. **Relu** : Cap 82-0 fusionne trois doublons, jusqu'à l'Or (`monterLesDoublons`) → 8 P16.
- [x] **Le fond de la carte** : l'illustration de son champion le plus joué (Data Dragon) remplit la fenêtre en Base et en Cadre, la carte entière au Hors-cadre, à l'Or et à la Holo ; la photo passe devant — `js/fiche.js`, `style.css` (`.carton-fond`).
- [x] **Les portraits recadrés comme au hockey** (JP, 30 oct. : *photos des joueurs officielles comme hockey ?*) : la tête trouvée par la transparence (les photos de Leaguepedia sont les détourées des séances officielles), toujours à la même place d'un portrait 5:7, le fond transparent gardé pour la fenêtre de la série ; une opaque serrée par le haut ; téléchargées à 480 px, recadrées à la copie — `scripts/recadrer.py` (Pillow, outil de fabrication), `scripts/images.mjs`, `pages.yml` (Pillow, la clé du cache v2). Mesuré sur un échantillon par année : 12 détourées, 3 opaques, toutes la tête au même endroit.
- [ ] **Les portraits officiels de lolesports** pour les joueurs récents (2019 →), Leaguepedia en repli : l'API publique du site de Riot sert les portraits détourés des effectifs ; à écrire dans `scripts/images.mjs` quand la demande pourra être essayée (l'outil de cette session a refusé les appels à cette API).
- [ ] **Les joueurs en action** (`scripts/actions.mjs`, `actions_commons.mjs` de Cap 82-0) : les photos de match libres de Wikimedia Commons et d'Openverse (CC BY, BY-SA, CC0), créditées au dos, recadrées en 5:7 la face au centre, copiées dans `img/lp/actions/` hors du dépôt par l'Action « Publier » ; celle de son split d'abord, sinon la plus proche, sinon le portrait, sinon le champion ; les photos de presse de Riot et de la LCK restent dehors (pas libres) — `scripts/actions.mjs` (neuf), `js/recadrage-action.js` (repris), `js/images.js`, `check_actions` (neuf : chaque photo a sa licence et son auteur).
- [ ] **La carte d'un plan de jeu et la carte du coach** sur le même carton (Cap 82-0 : *ces cartes doivent ressembler aux séries de leur année, pas être une série à part*) : la série du split en cours, les couleurs de son genre, une illustration au trait (un style de dessin, une couleur d'accent) — `js/boutique.js`, `js/fiche.js`, smoke.
- [x] **Les cartes s'inclinent** : la carte qu'on penche se soulève et tourne sous le doigt, un reflet suit la main ; l'Or et la Holo y prennent leur lumière — `js/fiche.js` (`brancherInclinaison`), `style.css`.

### 7 D — La grosse série (le duel de Cap 82-0)

- [ ] **La série clé** : une série par split annoncée la veille (le rival, la bête noire, ton ancienne équipe), qui se joue en trois phases comme le duel se joue en trois périodes ; avant chaque phase, l'adversaire annonce son intention (son plan de la phase, qui vise tes joueurs par leur nom) et ton adjoint propose deux ou trois plans en vraies stats de la phase, ou « Garder » ; les phases vues ne bougent pas — `js/duel.js` (neuf), `js/sim.js` (les phases par les canaux), `check_duel` (neuf : deux copies du même vestiaire, l'attentif contre « Garder », un avantage net mais sous 60 %). **Relu** : chez Cap 82-0, le gros match vient d'un rival choisi au départ ou de la bête noire, pas de ton ancienne équipe → 8 P7.
- [ ] **La mise doublée** avant la dernière phase : le butin ou la perte double — `js/rogue.js`, `check_gestion`. → 8 P7 (son juge : `check_gros`).
- [ ] **Le pronostic d'avant-partie** et **l'entracte en cartons** : ce que le dépisteur lit, ce que l'entracte dit en vraies stats — `js/soir.js`, `check_pronostic` (neuf : le pronostic lit la feuille jusqu'ici, jamais l'avenir). → 8 P7.

### 7 E — Ce que l'écran annonce, en chiffres de partie

- [ ] **L'impact en chiffres de partie** (`js/impact.js`, `check_chiffres` de Cap 82-0) : chaque carte, chaque pouvoir, chaque adjoint, chaque stratégie se dit en vraies stats (« ≈ +2 éliminations par partie », « −1 dragon »), jamais en « % » ni en victoires ; ce que l'écran annonce égale ce que le moteur joue, en paires — `js/impact.js` (neuf), `check_chiffres` (neuf), `check_impact` (neuf : la base de la ligue, le témoin à zéro). → 8 P2.
- [ ] **Les mots d'une réponse disent ses lignes** (`check_mots`) : son gain nomme les lignes vertes, son prix les rouges, rien n'est promis sans ligne ; une ligne sous le bruit ne se dit pas — `check_mots` (neuf). → 8 P8, P10.
- [ ] **Le lexique** : un mot par idée et une icône par sens, vérifiés — `js/lexique.js` (neuf), `check_lexique` (neuf), `check_clarte` (neuf : une ligne à l'écran, le détail dans les règles). → 8 P18.

### 7 F — Le méta de Cap 82-0 au complet

- [ ] **Le prestige** : le rang à vie monte par les médailles ET un exploit par rang ; il ajoute des ★ Étoiles et des ★ Phénomènes aux packs sans en fermer aucun — `js/meta.js`, `check_meta`. → 8 P13.
- [ ] **Les packs qui montent** : une première run vend le Bronze et l'Époque ; un pack de plus s'ouvre à son jalon, et chaque pack monte de deux crans en médailles — `js/rogue.js`, `js/boutique.js`, `check_meta`. **Périmé** : la boutique de départ de Cap 82-0 vend le Bronze et le Pack Époque (un joueur Pilier ou mieux, l'ère et le poste au choix) → 8 P11.
- [ ] **Ton club** : un nom et SON écusson vendus ensemble, dessinés, jamais empruntés à une vraie équipe ; tes couleurs ; la run commence dans le club de base — `js/meta.js`, `js/fiche.js` (`ecussonHtml`), `check_meta`. **Tranché** (Q13) : en jetons, à la boutique, avec son écusson → 8 P16.
- [ ] **Les exigences**, déjà là (jalon 6) ; il manque `check_profondeur` : trois robots sur les mêmes dés (celui d'avant, l'attentif, le distrait) ; rouge tant que le premier titre arrive avant la run 3 ou que l'attentif gagne d'office après — `scripts/lib/robot.mjs`, `check_profondeur` (neuf). **Relu** : huit crans chez Cap 82-0, et la deuxième run plus dure → 8 P16.
- [ ] **Le robot « premier Signer »** ne gagne pas le titre — `check_robot` (neuf). → 8 P1.

### 7 G — La plomberie de Cap 82-0

- [ ] `check_css` (tailles, rayons, couleurs hors des jetons), `check_sauvegardes` (une partie de chaque version se relit), `check_lisibilite`, `check_emojis` (la police au trait) — neufs. → 8 P18.
- [ ] `essai_rogue` : un DG robot joue des runs entières dans le navigateur à 390 px, chaque écran tient en un écran, rien ne colle au bord (8 px) — neuf, sur `scripts/lib/robot.mjs`. → 8 P1.
- [ ] La manette et le clavier (`js/manette.js`) : le focus au voisin, l'anneau lumineux en mode clavier seulement — repris. → 8 P17.
- [ ] Le cache IndexedDB des shards avec `COTES_VERSION` (jalon 1), `essai_poids` (le premier écran comme un téléphone le vit) — repris.
- [ ] L'APK (Capacitor) et l'exe (Electron), `mobile/`, `desktop/`, seul leur code versionné ; l'application télécharge et recadre les photos sur l'appareil — repris, en dernier.

### 7 H — Une partie comme une vraie

JP, 30 oct. : *Améliorer les simulations de match pour quelque chose qui ressemble plus à un vrai match, tu pourrais même t'inspirer des datas de vrais matchs, avoir les summoner spells, spells, etc, pour faire une vraie simulation* ; *Intègre tout ce que tu peux des mécaniques du jeu, le plus précis sans que ça devienne chiant*.

- [x] **Le moteur v2** : une partie par tours de 30 s, un dé par tour (la mesure en paires reste nette), chaque joueur avec son état (en vie ou à sa fontaine, son expérience et son niveau, ses sbires, son or, ses sorts et leurs recharges, son ultime, sa série et sa prime) ; rien de tiré d'avance — `js/moteur.js`, MOTEUR.md § 2, `check_feuilles`.
- [x] **Les règles de chaque époque** (2011 → 2025, au patch du Mondial de l'année, chaque constante avec sa source) : les horaires du dragon, de l'ancestral, du Nashor et de son buff, du héraut (un ou deux), des larves, d'Atakhan ; les types de dragons, l'âme et le terrain ; les plaques et leur or ; les primes des tours par palier ; le premier sang ; la réapparition selon le niveau et l'heure ; les recharges des sorts — `js/moteur.js` (`regles`, `SORTS`), MOTEUR.md § 2, `check_feuilles` (les monstres de l'époque seulement).
- [x] **Les sorts d'invocateur** : Flash, Téléportation, Embrasement, Châtiment, Soins, Fatigue, Barrière, Purge, Fantôme, et ceux d'une époque (Clarté, Clairvoyance, Promotion, Réanimation) ; ceux de chaque joueur sur son plus joué (le shard), sinon ceux de son rôle à son époque, mesurés Mondial par Mondial (`REPLI`) ; un Flash qui sauve, un Flash brûlé qui rend vulnérable jusqu'à sa recharge, l'Embrasement qui achève, la Fatigue dans un combat, les Soins et la Barrière qui sauvent, la Téléportation qui fait venir le haut, le vol au Châtiment — `js/moteur.js`, `check_feuilles` (un sort ne resert pas avant sa recharge).
- [x] **Les combats comme des combats** : des échanges un coup à la fois, le nombre qui compte (un mort ne revient pas avant sa réapparition), des duels, des ganks (et des ganks déjoués), des plongées sous la tour, des invasions, des picks, des escarmouches, des combats d'équipe, des batailles d'objectif ; le premier sang, les doublés jusqu'au pentakill, les fins de série et leur prime — `js/moteur.js` (`combat`), `check_feuilles` (un mort ne joue pas avant de revenir ; un doublé suit l'élimination d'avant), repère « la part des éliminations au gagnant ».
- [x] **Niveaux, sbires, or, objets** : l'expérience par rôle et par élimination, les niveaux du jeu (l'ultime au 6), les vrais sbires par minute de chacun, l'or passif et la ferme, les objets complétés de chacun (ses objets les plus achetés, à la minute où son or en paie le prix) — `js/moteur.js`, `js/commentaire.js` (`objetsCompletes`), `check_feuilles`.
- [x] **Les structures** : trois tours par ligne qui tombent dans l'ordre, les plaques avant 14:00 (à leur époque), les inhibiteurs qui repoussent, les super-sbires, les deux tours du nexus attaquables quand un inhibiteur est à terre, la base qui se défend ; la poussée du vainqueur d'un combat, la poussée de côté, la charge du héraut, le buff du Nashor — `js/moteur.js` (`pousser`), `check_feuilles`, `check_terrain`, repères « inhibiteurs du gagnant / du perdant ».
- [x] **La calibration v2** : tous les repères d'avant tiennent, et cinq de plus, mesurés dans les données (la part des éliminations au gagnant, les inhibiteurs du gagnant et du perdant, les hérauts par partie, les parties courtes, les aides par élimination) ; `scripts/calibrer.mjs` cherche sur deux jeux de graines à la fois — `scripts/lib/reperes.mjs`, `scripts/calibrer.mjs`, `check_feuilles`, MOTEUR.md § 4.
- [x] **Les canaux, dosés pour ce moteur** : les mêmes canaux, les mêmes sources (repêchage, cartes, coach, stratégie, liens, adjoints) ; une carte reste dans la borne de sa rareté, une stratégie suit son fit, un pouvoir se voit sur sa signature, sur les shards d'aujourd'hui comme sur des shards rebâtis avec les sorts de chacun — `js/moteur.js` (`DOSE`, `DOSE_COMBAT`, `PREPARE`, `LIGNE_CANAL`, `PIVOT_V2`), `check_rogue`, MOTEUR.md § 6.
- [x] **Les vieilles sauvegardes se rejouent pareil** : la sauvegarde passe à la version 6 ; une partie d'avant garde le moteur d'alors, gelé dans `js/moteur-v1.js`, qui redonne au tirage près 75 parties jouées par le code d'avant (six vraies équipes gelées avec elles : une donnée corrigée à Leaguepedia n'y change rien) ; une run de la version 5, gelée avec l'empreinte de ses parties, se rejoue identique sur les shards où elle l'a été — `js/partie.js` (`VERSION`), `js/sim.js` (`moteur`), `scripts/lib/moteur-v1.json`, `scripts/lib/partie-v5.json`, `check_gestion`.
- [x] **Le direct** : tout tient dans un écran de 390 × 844 (le fil défile dans sa boîte) ; au tableau, chaque joueur, son niveau sur son champion, ses deux sorts (éteints le temps de leur recharge), K/M/A, ses sbires et son or ; au pointage, les tours, le Nashor et chaque dragon à son type ; sur la carte, les plaques qui sautent, les inhibiteurs qui repoussent, la fuite au Flash, la Téléportation, les larves, Atakhan ; les moments nommés de plus (le gank déjoué, la bataille de l'ancestral, le vol au Châtiment, le pentakill au détail du combat) — `js/direct.js`, `js/terrain.js`, `js/images.js` (`iconeSort`), `style.css` § 13, `check_terrain` (les deux moteurs), smoke.
- [x] **Le commentateur** : l'ultime nommé en français, les doublés jusqu'au pentakill, la prime de fin de série, l'Embrasement qui achève, le Flash brûlé pour rien, la fuite au Flash, la Téléportation, le dragon à son type, l'âme, l'ancestral, le vol, la tour à son palier et sa ligne, la charge du héraut, l'inhibiteur qui tombe et qui repousse, les larves, Atakhan, la première plaque, le premier niveau 6, le premier objet complété ; jamais chaque sbire — `js/commentaire.js`, `check_commentaire` (les deux moteurs ; il dit tout ça, il nomme les ultimes).
- [x] **Le sommaire** : chaque joueur, son niveau, ses sorts, ses sbires et ses objets complétés ; les plaques, les inhibiteurs et les larves face à face ; les dragons de chaque camp à leur type ; les faits de la partie (le premier sang, la première tour, l'âme, les éliminations multiples, la plus grosse prime, les vols) — `js/soir.js` (`ecranSommaire`), `style.css` § 13.
- [x] **Les données** : le build garde les sorts d'invocateur de chaque joueur sur chacun de ses champions (`sorts`, deux lettres) ; `data/champions.json` garde l'ultime de chaque champion en français et les objets complétés (leur id, leur nom français, leur prix, la version de Data Dragon de leur époque) — `scripts/build_splits.mjs`, `data/champions.json`. Les quinze Mondiaux sont rebâtis par l'Action « Bâtir les splits » (30 oct.) : chaque joueur y porte ses vrais sorts ; un split d'avant, sans eux, prend ceux de son rôle à son époque.
- [ ] **Ce qui attend** : la ligne du temps d'une partie (l'or à 15 min, le premier sang, la première tour) d'Oracle's Elixir, pour juger la phase de lignes ; la clé de voûte des runes ; les capacités Q, W, E de chaque champion au commentaire.
### 7 I — L'interface de Cap 82-0, écran par écran

JP, 30 oct. : *le ui de Faille, les pages, etc, sont encore très loin de hockey* ; *tout doit toujours rentrer dans un écran, pis faut que ça soit beau, ouverture de pack avec du juice*. Chaque écran capturé à 390 × 844 dans les deux jeux, puis comparé (le Rogue de Cap 82-0 par son `essai_rogue`).

- [x] **Chaque écran tient en un écran** (Cap 82-0 : *la page elle-même ne défile jamais*) : la coquille est fixe — le tableau indicateur, l'écran entre lui et la barre du bas, son corps qui défile en dedans s'il le faut, sa barre d'action en bas ; le pied légal (les sources, la mention de Riot) vit à l'écran titre ; les sous-onglets et la tête ne rétrécissent jamais ; « Autour de la ligue » passe au Classement, les nouvelles restent au Vestiaire — `style.css` § 1, `index.html`, smoke (`sansDebordement` refuse aussi une page qui défile).
- [x] **La Boîte en boîte de réception** (Cap 82-0, V21 : *les événements et choix devraient être en plein écran, pas dans la boîte*) : À faire n'a que ses lignes — la voix, le sujet, son état ; une ligne, ou « 1 choix à trancher › » d'où qu'on soit, ouvre le choix en plein écran (la voix, le fait, ses réponses en tuiles à coins vifs) ; « Plus tard » ou ✕ le laisse dans la boîte ; rien ne s'ouvre de soi-même — `js/bureau.js` (`decisionDe`, `feuilleDuChoix`), `js/main.js` (`#choix`), smoke.
- [x] **L'ouverture d'un pack, avec du juice** (Cap 82-0, `brancherPaquet` ; FUT et HUT) : en plein écran, le paquet flotte et luit de ce qu'il cache, se déchire (il tremble, le rabat s'envole, des éclats partent) ; ses cartes montent une à une sur la pile, face cachée, et se retournent, la meilleure en dernier ; elles se balaient au doigt, se touchent, ou Entrée, Espace, → ; une ★ Étoile (ou une carte légendaire) s'annonce par un walkout — l'année, le rôle, le logo de son équipe sur des rayons d'or — puis éclate ; l'étalage, puis « Continuer ». Les packs de joueurs, de cartes, le pack de départ et le pack offert par un événement ; des sons synthétisés pour chaque temps — `js/ouverture.js`, `js/sons.js`, `style.css` § 15, smoke (chaque ouverture : le paquet, les cartes une à une, l'étalage).
- [x] **Les packs en paquets** à la boutique (le paquet en tuile, son prix, sa meilleure chance) ; **la carte de plan de jeu en carton 5:7** aux couleurs de sa rareté (sa main en grille de trois, celles du plan levées à l'or) ; **ton cinq en cartons de front** (le haut, la jungle, le milieu, puis le bas, le soutien et le banc ; ses stats chez toi dessous) — `js/boutique.js` (`carteDeJeu`), `js/bureau.js` (`vueCinq`), `style.css` § 17.
- [x] **Les gestes du doigt** (JP, 30 oct. : *possibilité de drag and drop les cartes et navigation plus fluide sur mobile avec swipe, drag and drop, etc.*), repris de Cap 82-0 : balayer d'un onglet à l'autre (les vues des Joueurs, les sous-onglets, puis les sections), le nom de l'onglet où l'on va sortant du bord sous le doigt, plein au seuil, un coup vif qui compte même court ; tirer une couche vers le bas pour la fermer (le même retour qu'Échap, `retour` de js/pile.js) ; au Cinq, la carte du banc glissée sur le titulaire de son rôle (ou lui sur le banc) permute comme « Faire jouer », une autre case s'allume en rouge — `js/glisser.js`, `js/deposer.js`, `js/main.js`. Essayé au doigt à 390 px (Chromium, touchers CDP) ; smoke vert.
- [ ] Les vraies couleurs de chaque équipe (le bandeau du vestiaire, l'affiche de ce soir, le pointage), comme Cap 82-0. → 8 P17.
- [ ] Les lotos du classeur dans une feuille, en cartes à balayer ; le tableau des joueurs avec ses filtres par rôle.
- [ ] `essai_rogue` : un robot joue une run entière à 390 px et mesure chaque écran (un écran au plus, rien à moins de 8 px du bord). → 8 P1.

### Ce qui ne se transpose pas, et pourquoi

- **Sur table** : un jeu de plateau de hockey ; la Faille n'a pas de plateau. Rien à reprendre, sauf si JP veut un plateau de la Faille (une décision à part).
- **Les blessures, les jambes, le jouer blessé, le ballottage, l'infirmerie** : un pro de LoL ne se blesse pas et ne se fatigue pas d'une partie à l'autre dans les données ; le banc reste le sixième joueur, et une absence (visa, maladie, suspension) serait une histoire de la semaine (7 B), jamais une mécanique du moteur.
- **Les unités spéciales, la prolongation, les tirs de barrage, le gardien** : rien d'équivalent ; une partie de LoL se finit toujours.
- **Les salaires réels et la masse** : le coût suit le niveau et rien d'autre (jalon 1) ; le « plafond qui mord » passe par le plafond en points.
- **Sur glace** (Cap 82-0, né le 31 oct. 2026 : un match 2D à la manette, la physique et les règles complètes, l'IA des neuf autres) : pas encore tranché. Son jumeau serait « Sur la Faille », un match en temps réel sur la carte à nous. Ce qu'il coûterait, et ce que la politique de Riot en dit : `docs/parite-cap82.md`, Q4.

## Jalon 8 — La parité avec Cap 82-0, mesurée

JP, 2 nov. : *utilise Claude-Code-Game-Studios pour analyser le jeu hockey afin que Faille soit « exactement » le même jeu, mais avec LoL* ; puis, pour les questions : *ajuste selon ce qui est logique*.

L'analyse : `docs/parite-cap82.md`. On y trouve l'index des 138 systèmes de Cap 82-0, chacun avec son état ici, les écarts de règle, et les questions tranchées (§ 6 : Cap 82-0 fait foi, sauf là où le LoL l'empêche ou là où le coût ne se justifie pas). On la refait avec `/parite` quand Cap 82-0 livre une refonte.

Les tranches suivent les couches de `/map-systems` : les juges d'abord (sans eux, rien ne se prouve), puis les fondations, le cœur des boucles, les fonctions, les écrans et la plomberie. Une tranche est une petite PR. Chacune nomme ses lignes de l'index, sa question (Qn, § 6), son jumeau dans Cap 82-0 et le script qui la prouve. Elle réécrit aussi la règle ferme de `CLAUDE.md` qu'elle change.

- [x] **P0 · Le studio** (J8) — cinq agents (`faille-design`, `faille-equilibre`, `faille-economie`, `faille-ux`, `faille-recit`), quatre commandes (`/parite`, `/revue-design`, `/equilibrer`, `/rapport-essai`) et `docs/gabarits/devis.md`, adaptés de ceux de Cap 82-0 et de Claude-Code-Game-Studios — `.claude/`.
- [x] **P1 · Les juges d'abord** (E5, H22, H23)
  - **Le robot à trois politiques** (`scripts/lib/robot.mjs`, `POLITIQUES`) joue par les actions de js/partie.js :
    - le défaut, le robot d'avant ;
    - l'attentif, qui lit ses joueurs : au loto, au marché et dans un pack, le joueur qui monte le plus son cinq ; le pack le plus cher qu'il paie ; la stratégie du meilleur fit ; le banc qui vaut mieux ; un entraînement toujours en cours ;
    - le distrait, au hasard partout, ses champions au repêchage compris.

    Les dés du monde (les adversaires, la graine du split, les bouche-trous) sont tirés à part de ceux des choix : les trois robots jouent les mêmes parties.
  - **`check_robot`** (3 s, dans `tout.mjs`), vert. Le « premier Signer » du 18-0 sur 40 splits : 5 % de titres (borne 0 à 10 %), 50 % de séries (borne 30 à 80 %). Le robot d'avant au Rogue : 2,5 % de titres par run (borne 10 %).
  - **`check_profondeur`** (7 s), hors du CI comme chez Cap 82-0 : c'est le juge de P3, P5 et P11. Il est **rouge** :
    - l'attentif gagne son premier titre dès la run 1 (médiane 1 ; voulu : 3 à 8) ;
    - le distrait gagne un titre en 24 runs ;
    - une meilleure équipe mal menée fait toujours les séries (0 sur 16).
    - Mener ne vaut que +2,8 V par split de 18, contre environ +4,5 chez Cap 82-0 à la même échelle (20,7 V sur 82).
    - Ce qui tient : un cinq moyen bien mené finit premier 5 fois sur 16 ; après son premier titre, l'attentif le regagne 64 % du temps.
  - **`essai_rogue`** (70 s, au CI après le smoke), vert. Un robot joue le premier split à 390 × 844, de l'écran titre au bilan, et visite trois fois chaque section et chaque sous-onglet, Ce soir, le sommaire, un choix. Rien à moins de 8 px du bord, sur 76 écrans.
    - Les hauteurs se disent sans se juger, c'est le chantier de P17. Huit écrans dépassent 1,3 écran : le calendrier 2,6 ; le sommaire 2,05 ; l'Album 1,94 ; les meneurs 1,92 ; le repêchage 1,91 ; le départ 1,5 ; le Proprio 1,37 ; le Vestiaire 1,3.
  - **Le smoke** juge aussi les cibles de 44 px et que tout s'atteint, sur chaque écran qu'il regarde (`scripts/lib/cibles.mjs`, `scripts/lib/bords.mjs`, repris de Cap 82-0). Six sortes de boutons sous 44 px y sont passées :
    - le retour, les sous-onglets et les puces, à 44 px ;
    - les petits boutons, une zone de 44 px autour de leur dessin et 44 px de large ;
    - le « ▶ » d'hier soir, qui a maintenant un nom.

- [x] **P2 · L'impact en chiffres de partie** (B1, E2)
  - **Ce que l'écran dit.** Chaque carte, adjoint, lien, pouvoir (seul et grandi), stratégie, et la composition d'un repêchage, se disent en vraies stats de partie, jamais en cote ni en victoires : « ≈ +1,1 élimination · +0,9 mort · −0,7 min par partie ». Une stratégie se dit au fit de ton cinq. `dire` est parti.
  - **Comment c'est mesuré.** Le moteur de Faille joue des événements : aucune formule ne dit d'avance ce qu'un effet rapporte, comme celle de Cap 82-0. Chaque effet est donc mesuré en paires sur 40 ligues (`scripts/impact.mjs`, une minute et demie) et la table vit dans `js/impacts.js`, avec l'erreur type de chaque chiffre, comptée par ligue.
    - Une ligne sous le bruit ne se dit pas : il lui faut deux erreurs types et un pas qu'on lit sur une feuille (`PAS`).
    - 59 effets sur 64 montrent au moins une ligne. Un adjoint, trois liens et une classe ne montrent rien de net : c'est dit à l'écran.
    - Le banc de mesure (`scripts/lib/paires.mjs`) est celui de `check_rogue`, qui le partage maintenant : sa sortie est identique, au caractère près, en 32 s plutôt que 45.
  - **`check_impact`** (dans `tout.mjs`, une seconde) : la table couvre chaque effet ; chaque signature et le moteur sont ceux qu'on a mesurés, sinon il faut refaire la table ; le témoin reste à zéro ; jamais un « % » ni une victoire ; le bon signe ; rien sous le bruit.
  - **`check_chiffres`** (dans `tout.mjs`, 28 s) : chaque ligne que l'écran dit se remesure sur d'autres ligues, celles de `check_rogue`. 188 lignes, à quatre erreurs types : c'est la correction de Bonferroni pour environ deux cents questions, à 1 % de fausse alerte pour tout le juge.
  - **Les bornes de Cap 82-0 ramenées à un split** (±0,22, 0,33, 0,55, 0,88 V) : `check_rogue` dit les cartes au-delà (une sur quinze, la méta du tournoi, +1,1 V). Elles se jugent à P5, comme « chaque effet se voit » : le plan de jeu y devient des styles d'adjoint, qui se mesurent neufs.

- [x] **P3 · Le mandat au classement, la première run qui laisse bâtir** (F18, E3, F26 ; Q9)
  - **Les mandats se lisent au classement**, comme la V5 de Cap 82-0 : faire les séries (les six premiers), puis finir dans les trois premiers, les deux premiers, et premier (js/gestion.js `MANDATS`, `rangTient`). Ce sont les parts de la ligue de Cap 82-0 (16, 10, 6 et 3 sur 32) ramenées à dix équipes. Le titre gagne toujours la run.
  - **Le premier split de la première run** demande les huit premiers, séries ou pas (`MANDAT_DE_LA_PREMIERE`). La première run, c'est quand aucune run de Rogue n'a encore joué un split (js/meta.js `premiereRun`) ; elle se pose au départ et la sauvegarde la garde. Sous une exigence, les mandats de toujours. Au deuxième split, comme chez Cap 82-0, les trois premiers.
  - **La vedette prend la case du haut du classeur** (js/partie.js `casesDe`).
  - **La sauvegarde passe à la version 7.** Une partie d'avant garde ses mandats aux séries (`MANDATS_AUX_SERIES`) et sa vedette en plus, et se rejoue pareil.
  - **À l'écran** : le Proprio dit ton rang, les séries et le mandat (« Tu es 4e, dans les séries : il te faut finir dans les trois premiers. ») ; la page des règles dit les mandats et la première run.
  - **Les juges.**
    - `check_gestion` : onze rangs lus à la main ; chaque mandat vécu en run ; le rang du bilan tient le mandat ; la vedette prend la case du haut ; une run de la version 6 garde ses mandats aux séries.
    - `check_meta` : seule la première run laisse bâtir ; un 18-0 n'en est pas une.
    - `check_profondeur` reste rouge (cinq campagnes, contre main). Le robot d'avant gagne moins : 4 titres en 60 runs, contre 7. L'attentif gagne toujours son titre au premier split de sa première run. Après ce titre, il le regagne dans 93 % de ses runs, contre 75 % : sa run ne s'arrête plus sur un mandat « le titre », elle dure tant qu'il finit premier. Le mandat n'était pas la cause, sa force l'est (F34, F10, B6 : P4 et P11).
- [x] **P4 · Des plans par partie** (B6 ; Q2)
  - **Six plans par partie** (js/strategie.js `PLANS`), comme la V17 de Cap 82-0 : ils changent la forme, pas la force. Le gain au fit est parti.
    - Chaque prix est réglé pour que le plan vaille zéro victoire sur 96 ligues d'essai.
    - Le Nashor rejoint le tardif : contre 184 adversaires, il n'était jamais le meilleur et il le doublait.
    - Aucun prix ne se paie dans un canal qu'une époque ne connaît pas. Le dragon et le tardif payaient en héraut : avant 2016, leur prix était gratuit.
    - Le héraut ne se joue que dans une partie qui en a un (`planJoue`, `anneeEntre`).
  - **Le plan suit l'adversaire du soir** (js/partie.js). Il se choisit à la Boîte, à Ce soir (qui le redit) et au Cinq. Il dure jusqu'à ce qu'on le change, et se change avant chaque partie, séries comprises.
  - **À l'écran** : ce que le plan fait, ce qu'il donne, ce qu'il coûte, et ce qu'il change sur la feuille, mesuré (`plan:*` dans js/impacts.js, 63 effets). « Pas ce soir » quand le héraut ne se joue pas.
  - **La sauvegarde passe à la version 8.** Une partie d'avant garde sa stratégie au fit (`STRATEGIES_AU_FIT`). Elle doit rester de toute façon pour les v5 et avant, qui rejouent le moteur gelé ; la garder aux v6 et v7 ne coûte aucune copie de plus.
  - **Les juges.**
    - `check_plan_de_match` (neuf, dans `tout.mjs`, 21 s), sur le modèle de celui de Cap 82-0 : ta partie ne change rien ; joué à chaque partie, chaque plan reste sous ±0,22 V par split (de −0,08 à +0,15 sur 48 ligues) ; chacun se voit sur sa signature ; aucun ne domine contre huit adversaires (un favori, un faible, un témoin par plan, tirés du balai).
    - `check_rogue` perd ses stratégies au fit. `check_gestion` refuse le Nashor en version 8.
    - Le robot attentif lit le moteur contre chaque adversaire, comme celui de Cap 82-0 (40 parties par plan : une lecture bruitée).
    - `check_profondeur` reste rouge, mais la force de la stratégie au fit est partie (contre P3, mêmes dés). L'écart attentif − distrait passe de +2,8 à +2,1 V par split, l'écart attentif − défaut de +2,3 à +1,4. Après son premier titre, l'attentif le regagne dans 73 % de ses runs, contre 93 %. Il gagne toujours au premier split de sa première run : restent le marché (F34) et les packs (F10), à P11. Le juge prend maintenant 44 s, à cause de la lecture du robot.
- [x] **P5 · Les adjoints de la V22, et le plan de jeu qui part** (D7, D8, D11, E1 ; Q1, Q7, Q10)
  - **La main de ton coach** (`js/adjoints.js`, la V22 de Cap 82-0) : huit adjoints, deux par coach, chacun un style, ce qu'il donne et ce qu'il coûte, jamais en héraut, et une réplique sans chiffre.
    - La main tient 4 cartes ; on en poste une prête sur une case libre (Bureau › Coach), et les cases suivent le niveau du coach (1, 1, 2, 2, 3).
    - Un séjour dure 3 journées, 4 si le style rejoint le coach, une ronde de séries comptant pour une ; puis la carte se repose 4 journées.
    - Un parmi trois s'offre aux journées 2, 7, 11 et 15, au cadeau du proprio (le déblocage donne maintenant un adjoint) et dans une histoire (« Revoir le staff », à trois défaites de suite) ; une main pleine laisse partir la plus ancienne hors poste, et l'offre le dit.
    - Chaque carte garde ses séjours et ce que ton cinq y a fait.
  - **Le staff de la V21 et le plan de jeu de 15 cartes sont partis**, avec leurs packs de cartes, la couleur des cartes dans l'expérience du coach et l'onglet du Marché. Les meilleures idées du plan de jeu sont des styles (la plongée, les escarmouches, la ferme…). La banque de cartes rares de Cap 82-0 viendra avec P11.
  - **La sauvegarde passe à la version 9, et une vieille partie se rejoue avec les règles d'aujourd'hui** (la Q10).
    - Un geste qu'elles ne connaissent plus s'ignore, compté, et l'écran le dit une fois.
    - Une décision d'aujourd'hui que la partie n'a pas connue se prend d'office, personne pour un adjoint. Sans ça, une offre neuve arrêtait tout le reste du journal : 453 gestes ignorés sur dix parties gelées, contre 141.
    - Seul le moteur reste celui de sa version : avant la version 6, `js/moteur-v1.js`. Les autres règles gardées par version sont parties du code : la roulette du Rogue, les gardés, le coach acheté, les séries d'un bloc, les mandats aux séries (P3), la stratégie au fit (P4).
    - Le méta ne se réécrit jamais (`noter`) : un split noté reste tel qu'il a été joué, une fin notée reste notée, une carte reste à la collection.
  - **Les juges.**
    - `check_sauvegardes` (neuf, dans `tout.mjs`) recharge dix parties gelées par le code d'avant (`scripts/lib/sauvegardes-v8.json`, des versions 5 à 8, finies et coupées en cours de split) : chacune se recharge, ses gestes d'avant s'ignorent, son moteur reste le sien, elle se rejoue pareil, rechargée encore rien ne s'ignore plus, elle se joue encore ; et le méta ne se réécrit pas.
    - `check_rogue` : chaque style sous ±0,33 V à sa part des parties (de 0 à +0,16), visible sur sa signature ; les cartes et le staff sont partis.
    - `check_gestion` : les offres rejouent, qui part d'une main pleine, un séjour de 3 ou 4 journées puis 4 de repos, une pose refusée en poste, au repos ou sans case libre, les gestes d'avant refusés. Les runs des vieilles versions sont parties : `check_sauvegardes` en répond.
    - Le smoke : une offre à la deuxième journée, un adjoint posté au Coach.
    - `check_profondeur` reste rouge, mais deux de ses juges passent au vert. Le distrait ne gagne plus de titre : 0 en 24 runs, contre 1. Après son premier titre, l'attentif le regagne dans 52 % de ses runs, contre 73 %, dans la borne de 25 à 67 %. Son premier titre tombe à la run 1 et à la run 2 (médiane 1,5, contre 1). Mener vaut +1,8 V par split, contre +2,1 : les cartes que l'attentif mettait toutes au plan lui donnaient de la force.
- [ ] **P6 · Le coach juste** (D1, D2, D3)
  - L'expérience vient de la victoire, de la partie clé et des séries, sans la couleur.
  - Un talent se prend sur un pouvoir ouvert, ou en case d'adjoint de plus (`TALENT_CASE`).
  - Les pouvoirs passent par-dessus les plafonds du jeu ; l'ultime a sa propre borne.
  - Les fichiers : js/rogue.js `XP`, js/partie.js `talentEnAttente`, js/moteur.js ; `check_rogue`, `check_gestion`.
- [ ] **P7 · La partie clé et son duel** (C1 à C5, F5, G16 ; Q6)
  - Trois rivaux sont offerts au départ du split, et la bête noire s'y ajoute. La route annonce la partie la veille.
  - Elle se joue en trois phases (lignes, milieu, fin), chacune avec l'intention de l'adversaire. Avant chaque phase, l'adjoint propose deux ou trois plans en vraies stats de la phase, ou « Garder ». Les phases vues ne bougent pas.
  - La mise doublée vient avant la fin ; le butin suit.
  - Le repêchage des champions se plie, « Automatique » par défaut, en plein écran aux séries et à la partie clé.
  - Les fichiers : `js/duel.js` (neuf), js/sim.js, js/moteur.js (les phases par les canaux), js/main.js ; `check_duel` (deux copies du même vestiaire, l'attentif contre « Garder » : un avantage net, sous 60 %), `check_gros` (neufs).
- [ ] **P8 · Les voix, les scènes, la feuille d'un choix** (G4, G5, H3, H4)
  - Une seule distribution des voix, avec le préparateur mental à la place du physio et le panel du balado dedans.
  - Chaque choix a sa scène : la voix, la réplique sans chiffre, le fait.
  - `optionHtml`, en cartes dès le départ (la V23 B de Cap 82-0) : la forme (Cadeau, Échange, Moindre mal, Pari) au filet du haut, son gros chiffre au cœur, au plus deux lignes vertes ou rouges en tout, le soulèvement sous le doigt et l'envol joué, sans dégradé.
  - La Boîte en maisons : plusieurs choix à la fois, et seul ce qui presse bloque.
  - Les fichiers : `js/voix.js`, `js/scenes.js` (neufs), js/bureau.js ; `check_clarte` § 5, `check_lisibilite`, `check_mots` (neufs).
- [ ] **P9 · Un canal par joueur, daté** (B4, B3, B5)
  - Le dé sur le joueur nommé, la lancée et le doute (jamais au 18-0).
  - Mesuré en paires ; `check_feuilles` reste vert.
  - La décision « Les événements ne touchent pas au moteur » (PLAN.md) devient : par ce canal, mesuré en paires.
  - Les fichiers : js/canaux.js, js/moteur.js ; `check_rogue`, `check_effets`, `check_lancee` (neufs).
- [ ] **P10 · Les histoires de la semaine, comme la V22** (G1 à G3, G6, G9, G15 ; Q7)
  - La banque transposée : six histoires, plus trois de deuxième moitié, avec 🩸 écrasé en ligne et 🎯 le pris seul (`docs/parite-cap82.md` § 4).
  - Le tirage une journée sur deux environ, le repos 4 journées, deux sorties au plus ; deux réponses chacune.
  - Le verdict, quelques journées plus tard, en vrais chiffres.
  - « Trois défaites de suite » part.
  - Les suites et les rares (la V23 E de Cap 82-0) : une réponse plante un épisode 2 (le petit qui pousse, puis le petit arrivé ou le petit qui doute, selon ses feuilles), et une rare ne sort qu'à certaines journées, une fois par split (le pentakill).
  - Les fichiers : `js/dossiers.js`, `js/verdicts.js` (neufs) ; `check_dossiers`, `check_mots`, `check_effets`, `check_verdicts`, `check_incidents` (neufs).
- [ ] **P11 · La boutique de Cap 82-0** (F3, F7 à F16, F34 ; Q1, Q12)
  - Le Bronze à ses taux.
  - Le Pack Époque : un joueur Pilier ou mieux, l'ère et le rôle au choix.
  - Les packs ouverts par les jalons, la hausse de 40 % par split, les packs qui montent, un pack par ronde gagnée, la caisse à chaque split.
  - La banque de cartes rares, une fois sur quatre dans un pack de joueurs.
  - Le marché devient un dépanneur : Régulier au plus, à prix fixe.
  - Les fichiers : js/gestion.js, js/boutique.js, js/rogue.js ; `check_packs`, `check_banque` (neufs), `check_gestion`.
- [ ] **P12 · La V23** (D6, D9, D10, G14, F35 ; Q5, Q15)
  - Les niveaux d'adjoint (×0,7 à ×1,3) et leur salaire.
  - La règle du coach, qui absorbe les commanditaires.
  - « Ce qui a joué » s'allume au sommaire.
  - Les fichiers : js/adjoints.js, js/rogue.js, js/gestion.js, js/soir.js ; `check_rogue`, `check_banc` (neuf).
- [ ] **P13 · L'entraîneur et les philosophies** (D4, D5, F23 ; Q11)
  - Le loto de trois au départ, et huit philosophies ouvertes par le prestige.
  - Le prestige se gagne par les médailles et un exploit.
  - Les coachs de Leaguepedia d'abord, s'ils y sont.
  - Les fichiers : js/rogue.js, js/meta.js, scripts/build_splits.mjs ; `check_meta`, `check_rogue`.
- [ ] **P14 · Les fils, leurs choix et leurs retours, les suivis, les moments** (G7, G8, G10, F17, C6)
  - Les fichiers : js/soir.js, js/gestion.js ; `check_fils`, `check_retours`, `check_suivis`, `check_moments_si` (neufs).
- [ ] **P15 · Les cotes et les badges de Cap 82-0** (A7 à A11 ; Q2, Q3, Q8)
  - Les niveaux sont alignés sur 50/20/4/1 %, et le plafond est remesuré.
  - Les cotes sur 20, six axes par rôle, à la fiche et à la signature.
  - Les badges jouent par un canal ; l'affinité et ses accords remplacent le fit ; les familles.
  - La règle ferme « Aucune cote dans le DOM » est réécrite.
  - Les fichiers : js/cotes.js, js/canaux.js, js/fiche.js ; `check_cotes`, `check_plafond`, `check_rogue`, `check_affinite`, `check_familles` (neufs).
- [ ] **P16 · La run qui dure : l'édition et le galon qui jouent** (F2, F19 à F22, F24, F25, F27, F29, F32, F33, G12, E4 ; Q8, Q13, Q14)
  - Le galon monte un badge d'un métal, deux au plus, et une poignée par split (le galon « titre » aux cinq part). L'édition monte les badges, et les doublons fusionnent par trois.
  - La deuxième run plus dure.
  - Les jalons, les déblocages et l'échelle des médailles de Cap 82-0, les lotos de saison, ceux de la dernière run, les exigences dans l'ordre de Cap 82-0.
  - Ton club, en jetons, avec son écusson.
  - Les règles fermes sur l'édition et le galon sont réécrites.
  - Les fichiers : js/meta.js, js/palmares.js, js/partie.js, js/boutique.js ; `check_meta`, `check_galons` (neuf), `check_profondeur`.
- [ ] **P17 · Les écrans de Cap 82-0** (H1, H2, H5 à H9, H12, H13, H15 à H20 ; Q16)
  - Le Marché en deux : Boutique et Album ; les Séries au Bureau.
  - Signer, c'est l'échange, et un pack non signé attend dans la Boîte.
  - L'en-tête partout ; Ce soir en trois chiffres, aux vraies couleurs des équipes ; Hier soir au complet.
  - La fin de saison en scènes, et le titre en plein écran ; le bilan en onglets.
  - Les cartes d'adjoint et de coach, le badge en icône seule.
  - La file des toasts, les onglets accessibles, la manette.
  - Les fichiers : js/bureau.js, js/soir.js, js/main.js, style.css, `js/manette.js` (repris) ; `essai_rogue`, smoke.
- [ ] **P18 · La plomberie** (J2 à J10, H18 ; Q10)
  - `check_css`, `check_lisibilite`, `check_emojis`.
  - `js/lexique.js` et `check_lexique` ; `check_sauvegardes` étendu ; `js/version.js` et `check_maj`.
  - `verifier.yml` étape par étape.
  - `docs/decisions.md`, le journal par mois, les règles par terrain dans `.claude/rules/`.
- [ ] **P19 · Hors du Rogue** (I1 à I4)
  - Le 18-0 : le Loto, un seul split, « Rejouer le split », l'historique.
  - L'exhibition : choisir les deux équipes, en BO1, BO3 ou BO5, ou cent parties.
  - Le menu par mode ; la rangée au Cinq du 18-0.
  - Les fichiers : js/menu.js, js/depart.js, js/main.js ; smoke.
- **Pas maintenant** (Q4) : Sur la Faille (le jumeau de Sur glace) et un plateau (le jumeau de Sur table). À revoir après P19.

## Jalon 9 — La saison, le match à cartes, Sur la Faille

Le devis : `docs/refonte-saison.md`. Il remplace ce qui restait ouvert au jalon 8 sur l'ancien Rogue ; ses juges `check_gestion`, `check_rogue`, `check_plan_de_match`, `check_robot`, `check_profondeur` et `essai_rogue` sont partis avec lui.

- [x] L'année : printemps, MSI, été, Mondial (`js/saison.js`, `js/tournoi.js`) — `check_saison`
- [x] Dix signés, la fraîcheur, les demandes, le rival, l'élite, les affiches, le marché, les histoires — `check_saison`
- [x] Le match à cartes et le banc (`js/cartes.js`, `js/pieces.js`) — `check_cartes`
- [x] Les pouvoirs et les liens gardent leurs bornes — `check_pouvoirs`
- [x] Le méta : le contrôle du club, les exigences, les médailles d'avant gardées — `check_meta`
- [x] Les 18-0 d'avant se rejouent pareil ; l'ancien Rogue est soldé — `check_sauvegardes`
- [x] Sur la Faille (`js/coach-sim.js`, `js/coach-jeu.js`) — `check_coach`
- [x] Le parcours à 390 × 844, les quatre modes — `smoke`
- [x] La politique de Riot : tranchée par JP, on garde, et on retire si Riot le demande (`docs/donnees.md`)
- [ ] L'essai de JP : le plaisir d'un arrêt, le rythme d'un quart, le poids des ordres
- [ ] Refaire l'index de parité (`/parite`)

## Journal

- 2026-12-24 — **Sur la Faille : le rythme** (JP : *c'est plus le rythme, y devrait avoir des consignes d'équipes et de joueur, mais aussi des pauses au moment de décider entre plusieurs*). Cinq consignes d'équipe, quatre par joueur, qui tiennent. La partie s'arrête sur un choix : le dragon, le Nashor, une tour assiégée, des morts d'un côté ou de l'autre, un adversaire isolé. Entre les deux elle file, deux fois plus vite, et un capitaine mène la routine. La fin rend tes choix et ce qui a suivi. Les propositions de l'adjoint sont parties (`check_consignes`, smoke).
- 2026-12-24 — **Sur la Faille refaite** (JP : *c'est présentement pas jouable*). La carte de 280 px montrait tout et rien ; elle se regarde maintenant de près, suit l'action, se glisse, avec une petite carte. Un combat ralentit le temps et on voit qui frappe qui. Un adjoint propose deux coups. Un ordre au dragon donné d'avance s'oubliait (« J'arrive », et personne) : il tient jusqu'à lui, ou il se refuse sans rien coûter. Mesuré : 28 éliminations par partie, une partie prend 15 minutes à ×1 (`check_coach`, smoke).
- 2026-12-24 — Après un gros match, Ce soir dit ce que tes cartes ont changé : la même partie rejouée sans elles, puis sans chacune (`causesDesCartes`, `check_saison`). Mesuré sur dix années du robot malin : 291 gros matchs, 47 gagnés par les cartes, 7 perdus par elles. Sur la Faille : un joueur seul sous une tour en sort, la poursuite s'y arrête ; 38 éliminations par partie au lieu de 71, 4 morts par une tour au lieu de 20 ; le pointage est la somme des joueurs (`check_coach`).
- 2026-12-24 — Le CI de la PR 27 : le smoke cliquait sous le direct ouvert (sa graine est maintenant fixe, `GRAINE` pour une autre) ; et le classement, quand un face-à-face tourne en rond, ne change plus d'un rechargement à l'autre (`check_graine`).
- 2026-12-24 — Jalon 9 : la saison remplace l'ancien Rogue (le printemps, le MSI, l'été, le Mondial ; dix signés, un banc de pièces, le match à cartes à quatre arrêts), et Sur la Faille arrive, un mode coach en temps réel. Mesuré : le robot malin gagne le Mondial 6 fois sur 64 à sa première année, et 63 % de ses gros matchs ; sans ses cartes, 52 %. Six fichiers de jeu et six juges partis ; les bornes des pouvoirs et des liens gardées dans `check_pouvoirs`. La politique de Riot relue : elle interdit sa propriété intellectuelle dans un jeu, même gratuit ; JP tranche.

- 2026-10-10 — Jalon 0 : le dépôt, la coquille, le script Leaguepedia, les vérifications rapides et la CI.
- 2026-10-10 — Jalon 1 commencé : les Mondiaux de 2011 à 2025, le catalogue des quatre ligues, la récolte élargie (objectifs, vision, objets, classes), `js/cotes.js` et ses remplacements par époque, `check_cotes`.
- 2026-10-10 — Leaguepedia refuse l'anonyme par l'API, même depuis GitHub ; la page d'export passe. Les quinze Mondiaux bâtis : r = 0,85 entre la force tirée des cotes et la vraie fiche.
- 2026-10-10 — Les images : photos et logos de Leaguepedia copiés dans img/lp (leur serveur refuse les autres sites), champions de Data Dragon ; la carte d'un joueur et ses quatre époques ; la sous-cote Économie.
- 2026-10-10 — Jalon 2 : les parties dans les shards (`matchs`), le moteur par événements (tours de 30 s, de 15 à 80 min) calibré sur les 1 355 parties des Mondiaux, le split au jour le jour et ses séries, `check_feuilles`. Les shards se rebâtissent par l'Action « Bâtir les splits ».
- 2026-10-10 — Jalon 3 : les canaux du moteur, le repêchage des champions comme deck de série (bannissements, bassins, confort, composition), les jetons, la boutique, les packs, le plan de jeu et les coachs ; `check_rogue` les mesure en paires.
- 2026-10-10 — Le plafond (le coût suit le niveau, `check_plafond`) et l'interface rapprochée de Cap 82-0 : ses jetons, sa condensée, son tableau indicateur, sa barre d'action.
- 2026-10-11 — Jalon 4, la gestion de Cap 82-0 : la run sur plusieurs splits et son mandat, la sauvegarde par journal d'actions, la roulette à relances, le marché et le banc, la boîte de réception ; `check_gestion` joue des runs entières et les rejoue.
- 2026-10-11 — Ce que font les jeux de gestion de LoL, à la manière de Faille : les commanditaires (Teamfight Manager), les liens d'origine (LoL Esports Manager), l'entraînement des champions.
- 2026-10-11 — Jalon 5 : la stratégie au centre. Les objectifs comptent dans le moteur (recalibré sur ce que valent dragons, Nashor et hérauts dans les vraies parties) ; sept stratégies dont le gain suit le fit des joueurs, mesurées en paires.
- 2026-10-29 — Jalon 6, le jeu complet de Cap 82-0 : l'écran titre et les parties, le méta (médailles, déblocages, rang, ton club), la collection et le palmarès, les packs de joueurs, le joueur qui vieillit, les trophées et les galons, le split en quatre sections, le direct et son commentateur, et la Faille où se voient les ganks, les plongées, les combats et les poussées ; le test de fumée en CI.
- 2026-10-29 — Les exigences 🔺 après un premier titre ; ta série de séries partie par partie, un repêchage avant chacune.
- 2026-10-29 — Les pouvoirs du coach, phase par phase ; la Faille détaillée au direct, ses dix joueurs, leurs champions et leur K/M/A.
- 2026-10-29 — Le coach-personnage : choisi au départ, son expérience, ses niveaux, ses talents ; son staff d'adjoints.
- 2026-10-29 — Des parties qui font vraies sur la Faille ; l'interface de Cap 82-0 au complet : le tableau indicateur, le Bureau en quatre onglets (Boîte, Proprio, Coach, Vestiaire), « Ce soir » avant chaque partie, le sommaire d'une partie jouée, le tableau de tes joueurs.
- 2026-10-29 — Le jalon 7 écrit : tout Cap 82-0, mode par mode (JP : *même chose pour TOUT*) — le 18-0 et le Rogue, le départ faible, le classeur et les lotos, les cartes en carton 5:7 avec une série par année, les éditions et les photos d'action, les histoires de la semaine, la série clé, l'impact en chiffres de partie, le prestige, la plomberie ; et ce qui ne se transpose pas.
- 2026-10-30 — Jalon 7 A : les deux modes (le 18-0 sans décision, le Rogue), le départ faible du Rogue — ton joueur de concession, les cases du classeur tirées de la collection, ceux qui restent au loto, le pack de départ de bouche-trous —, l'exhibition ; sauvegarde v5, les déblocages du classeur ; les sections de Cap 82-0 (Bureau, Joueurs, Cinq, Marché avec l'Album, Ligue avec le Palmarès) ; `check_gestion`, `check_meta` et le smoke jouent les deux modes.
- 2026-10-30 — Jalon 7 C, première moitié : la carte en carton 5:7 recto verso (la fenêtre, le rôle, le niveau, l'édition, la plaque du nom, les champions, le numéro ; les stats et le bassin au verso), quinze séries d'année en année avec leurs polices (OFL), les cinq éditions tirées des copies, le fond du champion, l'inclinaison et le reflet.
- 2026-10-30 — Les portraits recadrés comme au hockey : la tête par la transparence, un portrait 5:7 au fond transparent, à la copie des images (`scripts/recadrer.py`).
- 2026-10-30 — Jalon 7 H : une partie comme une vraie. Le moteur v2 (`js/moteur.js`) joue les sorts d'invocateur, les niveaux et l'ultime, les sbires, les combats un échange à la fois, les monstres et les tours de chaque époque, les plaques, les inhibiteurs qui repoussent ; calibré sur les 1 355 parties des Mondiaux avec cinq repères de plus ; la sauvegarde v6, le moteur d'avant gelé pour les parties v ≤ 5 ; le direct, le commentateur et le sommaire disent tout ça, et le direct tient dans un écran.
- 2026-10-30 — 7 I : l'interface de Cap 82-0 écran par écran — chaque écran tient en un écran (la page ne défile plus), la Boîte en boîte de réception et le choix en plein écran, l'ouverture d'un pack en plein écran (la déchirure, la pile, le walkout d'une étoile, l'étalage), les packs en paquets, la carte de plan de jeu en carton 5:7, ton cinq en cartons.
- 2026-10-30 — Les gestes du doigt, repris de Cap 82-0 : le balayage entre onglets et sections qui montre où il mène, tirer une couche vers le bas pour la fermer, le banc glissé sur son titulaire au Cinq.
- 2026-10-30 — Les quinze Mondiaux rebâtis par l'Action, avec les sorts d'invocateur de chaque joueur sur chacun de ses champions ; `tout.mjs` et le smoke verts sur ces shards.
- 2026-10-30 — Le glisser-déposer à la souris (JP : *drag and drop sur pc aussi*) : la photo d'une carte partait en glisser natif du navigateur et annulait le geste ; js/deposer.js l'empêche, et la main dit au survol qu'une carte du Cinq se prend. Essayé à 1280 px, une vraie photo dans chaque carte.
- 2026-11-02 — **La parité avec Cap 82-0, mesurée** (JP : *utilise Claude-Code-Game-Studios pour analyser le jeu hockey afin que Faille soit « exactement » le même jeu, mais avec LoL*).
  - **L'index** : 138 systèmes de Cap 82-0 3.2.14, chacun avec son état ici et la gravité de l'écart (`docs/parite-cap82.md`). Faille suit le Cap 82-0 d'avant le 25 octobre, plus le coach-personnage de la V21 ; manquent le gros match et son duel, les adjoints de la V22, les histoires de la semaine, et quatre fondations (l'impact en chiffres de partie, un canal par joueur, le robot à trois politiques, `essai_rogue`).
  - **La méthode** : `/reverse-document`, `/map-systems` et `/adopt` de Claude-Code-Game-Studios, par cinq relecteurs qui ont lu les deux dépôts.
  - **Le plan** : le jalon 8, en vingt tranches dans l'ordre des couches.
  - **Les seize questions**, tranchées sur la demande de JP (*ajuste selon ce qui est logique*), Cap 82-0 faisant foi (`docs/parite-cap82.md` § 6). Le plan de jeu part. La stratégie devient des plans par partie. Les cotes sur 20 entrent. L'édition et le galon jouent. Pas de « Sur la Faille » pour l'instant.
  - **Le studio de Faille** : cinq agents, `/parite`, `/revue-design`, `/equilibrer`, `/rapport-essai`, le gabarit de devis.
  - Aucun code du jeu ne change.
- 2026-11-02 — **Les juges d'abord (jalon 8, P1)**. Trois robots, défaut, attentif et distrait, jouent les mêmes dés (`scripts/lib/robot.mjs`).
  - `check_robot` (vert, dans `tout.mjs`) : le robot « premier Signer » ne gagne pas le titre.
  - `check_profondeur` (rouge, hors du CI) : l'attentif gagne dès sa première run, et mener ne vaut que +2,8 V par split.
  - `essai_rogue` (vert, au CI) : un premier split à 390 × 844, rien à moins de 8 px du bord, et la hauteur de chaque écran.
  - Le smoke juge les cibles de 44 px et que tout s'atteint ; six sortes de boutons sont passées à 44 px.
- 2026-11-02 — **Les améliorations de Cap 82-0 depuis l'index, relues** (JP : *tu peux voir les améliorations en cours dans hockey pour aussi les adapter ici*). Trois tranches de sa V23 sont livrées : G1, B et E.
  - **G1 (les finis), deux adaptés ici** : au Proprio, la journée se compte de 1 (« Journée 0 sur 18 » au premier matin, js/bureau.js) ; le toast se pose au-dessus de la barre d'action et ne cache plus « Jouer ce soir » (js/main.js `avis`).
  - **B (les choix en cartes) et E (les suites et les rares)** sont rangées dans P8 et P10. Les cinq histoires neuves de E ont leur transposition dans `docs/parite-cap82.md` § 4, dont le pentakill pour le tour du chapeau.
- 2026-11-02 — **L'impact en chiffres de partie (jalon 8, P2)**. Ce qu'une carte, un adjoint, un lien, un pouvoir, une stratégie ou un repêchage change se dit en vraies stats de partie : « ≈ +1,1 élimination · −0,7 min par partie ». C'est mesuré en paires, une ligne sous le bruit ne se dit pas, et `dire` est parti.
  - `scripts/impact.mjs` écrit `js/impacts.js` (64 effets, 102 672 parties) ; `js/impact.js` le dit.
  - `check_impact` juge que la table est à jour et ses mots ; `check_chiffres` la remesure sur d'autres ligues (188 lignes).
  - `check_rogue` partage son banc (`scripts/lib/paires.mjs`), avec une sortie identique. sw.js 0.15.0.
- 2026-11-03 — **Le mandat au classement (jalon 8, P3)**. Le proprio juge le rang du split, pas une série : les séries, puis les trois, les deux premiers, premier. Le premier split de ta première run laisse bâtir (les huit premiers, séries ou pas), et ta vedette prend la case du haut du classeur. La sauvegarde passe à la version 7 ; une partie d'avant garde ses mandats aux séries.
  - `check_gestion` et `check_meta` le prouvent. `check_profondeur` reste rouge : le mandat n'était pas la cause, l'attentif gagne toujours au premier split.
  - sw.js 0.16.0.
- 2026-11-03 — **Des plans par partie (jalon 8, P4)**. La stratégie devient le plan de match de la V17 de Cap 82-0 : six plans, choisis partie par partie, qui changent la forme et pas la force. Chacun est réglé à zéro victoire, aucun ne domine, et le héraut ne se joue que là où il existe. La sauvegarde passe à la version 8 ; une partie d'avant garde sa stratégie au fit.
  - `check_plan_de_match` (neuf) le prouve. Le robot attentif lit le moteur contre chaque adversaire.
  - `check_profondeur` : mener vaut moins (+2,1 V contre +2,8), et l'attentif gagne moins souvent après son premier titre (73 % contre 93 %), mais toujours dès la run 1.
  - sw.js 0.17.0.
- 2026-11-03 — **Les adjoints de la V22, et le plan de jeu qui part (jalon 8, P5)**. Ton coach a une main : huit styles d'adjoint, deux par coach, qu'on poste pour un séjour, puis qui se reposent ; ils s'offrent un parmi trois aux journées 2, 7, 11 et 15. Le staff et le plan de jeu de quinze cartes sont partis. La sauvegarde passe à la version 9 : une vieille partie se rejoue avec les règles d'aujourd'hui, seul son moteur reste le sien, et le méta ne se réécrit jamais.
  - `check_sauvegardes` (neuf) le prouve sur dix parties gelées par le code d'avant ; `check_rogue` juge chaque style sous sa borne.
  - `check_profondeur` : le distrait ne gagne plus, et l'attentif regagne une run sur deux après son premier titre, mais toujours dès la run 1 ou 2.
  - sw.js 0.18.0.
