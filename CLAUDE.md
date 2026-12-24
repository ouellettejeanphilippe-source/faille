# Faille — instructions pour l'agent

## Le projet en une phrase

Jeu web statique en français québécois, avec les vrais joueurs pros de League of Legends. Quatre modes : **la saison** (une année dont tu es le DG et le coach : le printemps, le MSI, l'été, le Mondial ; dix signés sous un plafond, un banc de cinq pièces, et des gros matchs qui s'arrêtent quatre fois pour que tu y joues tes cartes), **le 18-0** (la roulette, ton cinq sous 15 points, le split d'un coup, les séries partie par partie), **l'exhibition**, et **Sur la Faille** (un mode coach en temps réel : tu donnes des ordres, les cinq joueurs les suivent selon ce qu'ils voient).

Hébergé sur GitHub Pages. Aucun backend, aucune dépendance npm, aucun framework. Le petit frère de Cap 82-0 (`ouellettejeanphilippe-source/hockey`) : quand une question de principe se pose, la réponse de Cap 82-0 (son `CLAUDE.md`, son `docs/decisions.md`) est le point de départ.

## Avant de coder

Lis `LIVRAISON.md` — le plan de travail : les jalons, chaque item avec son fichier et le script qui le prouve. Coche les cases et ajoute une ligne au journal.

`PLAN.md` garde l'état court et les décisions prises. `docs/donnees.md` dit d'où viennent les données et sous quelles conditions. `MOTEUR.md` est la spécification du moteur et sa calibration.

`docs/refonte-saison.md` est le devis de la saison et de Sur la Faille (le 24 déc. 2026). `docs/parite-cap82.md` est l'index des systèmes de Cap 82-0, écrit le 2 novembre, avant la saison : à refaire par `/parite` ; le jalon 8 de `LIVRAISON.md`, son plan, est remplacé par le jalon 9. Avant de transposer un système de Cap 82-0, lis sa ligne, puis le code de Cap 82-0 d'aujourd'hui : il bouge vite.

## Les agents et les commandes

`.claude/agents/` garde des spécialistes à qui confier une question de leur terrain (l'outil Agent) :

| Agent | Son terrain |
|---|---|
| `faille-design` | le fun, les boucles, les vrais choix, la courbe d'une run |
| `faille-equilibre` | les bornes, mesurées en paires |
| `faille-economie` | les jetons, les packs, les médailles, les déblocages |
| `faille-ux` | le parcours, une info une maison, le pouce à 390 px |
| `faille-recit` | les histoires, les voix, la une |

`.claude/skills/` garde quatre commandes :

| Commande | Ce qu'elle fait |
|---|---|
| `/parite [terrain]` | refait l'audit contre Cap 82-0 et met l'index à jour |
| `/revue-design <devis>` | juge un devis avant le code, sur le gabarit `docs/gabarits/devis.md` |
| `/equilibrer <sujet>` | mesure un sujet et propose un réglage |
| `/rapport-essai <notes>` | ramène les reproches d'un essai à leur cause |

Ils sont repris des agents et des commandes de Cap 82-0, eux-mêmes adaptés de Claude-Code-Game-Studios (Donchitos, licence MIT : https://github.com/Donchitos/Claude-Code-Game-Studios).

## Structure

```
index.html            la page unique
style.css             tous les styles, mobile d'abord (390 px), sur le système de Cap 82-0
fonts/                Barlow Condensed (OFL 1.1), la condensée de Cap 82-0, et les quinze polices des séries de cartes (fonts/POLICES.txt)
sw.js                 travailleur de service : la coquille hors ligne (FICHIERS)
data/index.json       la liste des splits bâtis
data/splits/<id>.json un shard par split : équipes, fiches, joueurs et leurs vraies stats, chemins de leurs images
data/champions.json   les champions joués : nom → id de Data Dragon (leurs images) et leurs classes
img/lp/               les photos des joueurs et les logos des équipes, HORS DU DÉPÔT : copiés au déploiement (pages.yml, scripts/images.mjs)
docs/parite-cap82.md  l'index des systèmes de Cap 82-0 et leur état ici, les écarts de règle, les questions à JP (/parite)
docs/gabarits/devis.md le gabarit d'un devis, jugé par /revue-design avant le code
.claude/              les agents (faille-*) et les commandes (/parite, /revue-design, /equilibrer, /rapport-essai)

js/main.js            le contrôleur : l'aiguillage entre les modes, la sauvegarde, le méta, les couches partagées, l'exhibition
js/saison.js          la saison en journal d'actions : le départ, le quart et ses demandes, le soir, le match à cartes, le marché, l'année ; les réglages (`REGLE`) ; rejouer le journal redonne la même année
js/saison-vues.js     les scènes de la saison, du HTML : Ce soir, Équipe, Ligue, l'arrêt d'un gros match, l'offre, le marché, la fin
js/saison-jeu.js      la coquille de la saison : elle montre la scène et joue les gestes (`data-sa-*`)
js/cartes.js          les trente cartes de match (appels, arrêts, durée, badge ★) et les intentions de l'adversaire
js/pieces.js          le banc de ton coach : neuf pièces, trois marches, comptées sur les badges de tes dix signés
js/histoires.js       les histoires de la saison : une voix, un fait, deux réponses
js/tournoi.js         le MSI (huit équipes) et le Mondial (seize, une ronde suisse, puis l'arbre)
js/partie.js          le 18-0 en journal d'actions : appliquer, rejouer, la sauvegarde
js/dixhuit-jeu.js     le 18-0 à l'écran : la roulette, le vestiaire, le split, le bilan
js/coach-sim.js       Sur la Faille, sans écran : dix champions, un pas de 0,25 s, les ordres et la voix, le coach d'en face
js/coach-jeu.js       Sur la Faille à l'écran : la carte (canvas), les ordres au doigt, la fin
js/gestion.js         les outils partagés du DG : la roulette, les adversaires, les signables, les objectifs
js/soir.js            le sommaire d'une partie jouée ; la une, les nouvelles, autour de la ligue
js/meta.js            le méta entre les parties, rien de compté : médailles, rang, le contrôle du club (les déblocages), exigences, collection, panthéon
js/palmares.js        le palmarès d'un split, lu dans ses feuilles : stats, meneurs, trophées, galons, records
js/sauvegardes.js     les parties (un index, une clé chacune, l'export et l'import), le méta et les options, dans le stockage
js/menu.js            l'écran titre, le menu, les parties, le départ (le mode, le coach, le club), l'exhibition
js/vitrine.js         les déblocages et ton club, le palmarès, la collection et ses albums
js/regles.js          la page des règles, chaque chiffre lu de sa constante
js/direct.js          une partie en direct : la Faille, le pointage, la courbe de l'or, le fil
js/terrain.js         la Faille du direct : chaque événement à sa place, chaque moment nommé (gank, plongée, combat, bataille, poussée…)
js/commentaire.js     le commentateur du direct : des phrases montées pièce par pièce, tirées en paquet
js/sons.js            les sons, synthétisés (Web Audio)
js/ouverture.js       l'ouverture d'un pack en plein écran : le paquet, la déchirure, la pile qu'on balaie, le walkout d'une étoile, l'étalage
js/cotes.js           les cotes cachées : sous-cotes et leurs remplacements par époque, valeur, niveau, badges ; le plafond et le coût
js/fiche.js           la carte d'un joueur : un carton 5:7 recto verso dans la série de son année (SERIES, une par année 2011 → 2025), son édition ; le retournement, l'inclinaison ; ses petites images au vestiaire
js/images.js          d'où vient chaque image (img/lp, Data Dragon)
js/data.js            le chargeur (index, shard, champions)
js/sim.js             le split au jour le jour, les séries, le tempo et les vraies équipes ; il appelle le moteur de la partie (MOTEUR.md)
js/moteur.js          le moteur v2 : une partie comme une vraie — les sorts d'invocateur, les niveaux et l'ultime, les sbires, les combats, les monstres et les tours de chaque époque (MOTEUR.md)
js/moteur-v1.js       le moteur d'avant, gelé : il rejoue les 18-0 des sauvegardes v ≤ 5
js/canaux.js          les canaux d'une partie (`sommerEffets`) et les horaires des phases, partagés par les deux moteurs
js/split.js           la Ligue (classement, calendrier, meneurs, séries), hier soir, la feuille d'une série
js/repechage.js       le repêchage des champions : bannissements, bassins, confort, composition (MOTEUR.md §7)
js/tableau-repechage.js l'écran du repêchage
js/rogue.js           les quatre coachs, leur règle et leurs pouvoirs par quart, les liens d'origine (MOTEUR.md §9, §11)
js/impact.js          ce qu'une composition change sur la feuille, en chiffres de partie, au-dessus du bruit
js/impacts.js         la table mesurée de chaque effet (écrite par scripts/impact.mjs, ne pas éditer à la main)
js/hasard.js          tout le hasard du jeu, à graine
js/pile.js            le retour, un niveau à la fois (repris de Cap 82-0)
js/glisser.js         les gestes du doigt (repris de Cap 82-0) : balayer d'un onglet à l'autre, tirer une couche vers le bas pour la fermer
js/util.js            les petits outils partagés

scripts/build_splits.mjs   Leaguepedia + Data Dragon → data/ (lent : l'API limite le débit)
scripts/catalogue.mjs      la table Tournaments → scripts/splits.json (les splits des quatre ligues)
scripts/images.mjs         les photos et les logos des shards → img/lp/, une fois chacun ; les portraits recadrés à la copie
scripts/recadrer.py        le recadrage d'un portrait (Pillow, outil de fabrication) : la tête par la transparence, un 5:7 au fond transparent
scripts/splits.json        les splits à bâtir : les Mondiaux, puis le catalogue
scripts/lib/leaguepedia.mjs l'API Cargo, sa pause et ses attentes
scripts/verdict.mjs        le juge partagé : chaque script pose son code de sortie
scripts/tout.mjs           enchaîne les vérifications rapides
scripts/lib/vestiaires.mjs les vraies équipes des shards, pour les scripts du moteur
scripts/calibrer.mjs       cherche les réglages du moteur contre les repères (scripts/lib/reperes.mjs) ; ne juge rien
scripts/impact.mjs         mesure chaque effet en paires et écrit js/impacts.js ; ne juge rien
scripts/lib/paires.mjs     le banc de mesure en paires (check_pouvoirs, impact.mjs, check_chiffres) ; scripts/lib/effets.mjs, le registre des effets chiffrés
scripts/check_*.mjs        les vérifications (graine, coquille, code mort, cotes, plafond, saison, cartes, pouvoirs, coach, sauvegardes, méta, feuilles, commentaire, terrain, impact, chiffres, consignes)
scripts/lib/sauvegardes-18.json des 18-0 gelés par le code d'avant la saison (versions 5 et 9), que check_sauvegardes rejoue
scripts/mesure_saison.mjs  la courbe de la saison, trois robots sur les mêmes dés (`GRAINES`, `ROBOTS`, `PREMIERE`) ; ne juge rien
scripts/smoke.mjs          le test de fumée à 390 × 844 (Playwright) : une année, le 18-0, l'exhibition et Sur la Faille ; tout est atteignable, aucune cible sous 44 px, rien à moins de 8 px du bord
scripts/lib/robot.mjs      les robots qui jouent une année : le malin, le muet (sans cartes), le distrait ; scripts/lib/monde.mjs, leurs splits ; scripts/lib/faille.mjs, Sur la Faille sans écran
scripts/lib/bords.mjs, cibles.mjs  ce qui colle au bord, les cibles sous 44 px (repris de Cap 82-0)
```

## Règles fermes

Le pourquoi de chacune est, pour l'instant, dans le `docs/decisions.md` de Cap 82-0.

**Les règles qui vont changer.** Le 2 nov. 2026, les questions de la parité ont été tranchées (`docs/parite-cap82.md` § 6). La saison en a réglé la plupart ; une reste :

| La règle | Ce qu'elle devient | Tranche |
|---|---|---|
| « aucune cote dans le DOM » | les cotes sur 20 | P15 |

D'ici là, elle dit le code d'aujourd'hui et se respecte.

**Les données**
- Pas de scraping de pages web : l'API Cargo de Leaguepedia (CC BY-SA 3.0, attribution au pied de la page et dans chaque shard), plus tard Oracle's Elixir si ses conditions le permettent. Les conditions de chaque source sont dans `docs/donnees.md`.
- Ne commite pas `data/splits/*.json` à la main : c'est le job du script et de l'Action.
- La politique de Riot, lue le 24 déc. 2026 (`docs/donnees.md`) : elle interdit d'utiliser sa propriété intellectuelle dans un jeu, même gratuit. JP a tranché : on garde, et on retire si Riot le demande. Toujours : jeu gratuit, rien qui laisse croire qu'il est officiel, la mention légale de Riot au pied de la page, pas « League of Legends » ni « LoL » dans le nom du jeu.

**Les cotes**
- Aucune cote dans le DOM, jamais ; ce qui s'affiche est le niveau, les badges ou une vraie stat.
- Une seule implémentation des cotes (`js/cotes.js`, partagée par les scripts et le navigateur).
- Le coût sous le plafond suit le niveau et rien d'autre ; le cinq se complète toujours — `check_plafond`.
- Chaque sous-cote se juge contre le même rôle dans le même split ; la force d'équipe suit la vraie fiche — `check_cotes`.
- Une stat qu'une époque ne mesure pas n'est jamais inventée : on la lit par une formule de remplacement écrite dans `AXES`, ou l'axe reste neutre et ses badges ne se décernent pas — `check_cotes`.

**Le moteur (jalon 2)**
- Tout le hasard passe par `hasard()` (js/hasard.js) ; la même graine rejoue le même split — `check_graine`.
- Aucun chiffre de calibration inventé : chaque repère vient des vraies parties (durée, éliminations, or, tours, dragons, Nashor, côté bleu), et chaque partie rejouée retombe dans l'intervalle de la mesure — `check_feuilles`.
- Un objectif vaut ce qu'il vaut dans les vraies parties : le camp qui en prend le plus gagne aussi souvent qu'en vrai — `check_feuilles`.
- La feuille de match se ferme par construction (les éliminations des joueurs font celles de l'équipe et les morts de l'autre…) — `check_feuilles`.

**La saison**
- Chaque geste est une action de `js/saison.js` ; la graine et le journal redonnent la même année, coupée n'importe où, et c'est la sauvegarde ; un geste refusé ne change rien — `check_saison`.
- Dix signés, deux par rôle, sous 22 points après chaque geste ; ni jeton ni cœur sous zéro ; cinq pièces au plus — `check_saison`.
- Quatre quarts de neuf parties, trois demandes chacun ; deux manquées coûtent un ❤️ (la première année : 3 ❤️, une seule demande à tenir). Le printemps et le MSI perdus ne finissent rien ; le Mondial perdu ou manqué finit l'année.
- L'habile gagne plus que le distrait, et jouer ses cartes gagne plus de gros matchs ; le Mondial se gagne rarement la première année — `check_saison`, `mesure_saison`.
- Un gros match s'arrête à 0, 7, 14 et 24 minutes ; ce qui est joué avant un arrêt ne change jamais, quelle que soit la carte — `check_cartes`.
- Ce que tes cartes ont changé à un gros match se rejoue pour vrai : la même partie, le même dé, sans elles ; jamais estimé — `check_saison`.
- Une carte se paie en appels et reste sous la borne de son coût (9 points de victoire pour un appel, 14 pour deux, 19 pour trois) ; aucune n'est morte ; portée (★), elle vaut plus que nue ; chaque intention de l'adversaire coûte, et la contrer en rend — `check_cartes`.
- Une pièce au sommet vaut entre 0,5 et 12 points de victoire ; les cinq plus fortes ensemble, moins de 32 — `check_cartes`.
- Un pouvoir du coach lit ce qui est déjà joué au début d'une phase et la frappe par les canaux ; seul, il reste sous 1,5 victoire par split, joue dans 25 à 75 % des parties et se voit sur sa signature ; le coach entier reste sous 2,5. Un lien reste dans la borne de sa rareté — `check_pouvoirs`, MOTEUR.md § 11.
- Tout ce qui change une partie (repêchage, carte, pièce, coach, lien, fatigue, intention) passe par les canaux (`sommerEffets`, js/canaux.js), et par rien d'autre ; neutres, ils rejouent la partie calibrée — `check_graine`, `check_feuilles`.
- Ce que l'écran chiffre (la composition d'un repêchage) se dit en vraies stats de partie, mesuré en paires ; une ligne sous le bruit ne se dit pas — `check_impact`, `check_chiffres`. Un moteur qui change fait refaire la table (`node scripts/impact.mjs`, une demi-minute). Une carte et une pièce se disent en mots.
- Un 18-0 d'avant se rejoue pareil, au moteur de sa version ; une année de l'ancien Rogue (sauvegarde v ≤ 9) est soldée : ses médailles et ses cartes restent au méta — `check_sauvegardes`.

**Sur la Faille**
- La même graine et les mêmes ordres redonnent la même partie ; à égalité, ni le bleu ni le rouge n'a l'avantage ; elle finit — `check_coach`.
- On mène à moitié : un ordre coûte de la voix, arrive avec un délai, et un joueur presque mort rentre quand même ; un coach qui parle bat un cinq laissé à lui-même — `check_coach`.
- L'écran ne ment pas : un ordre accepté se fait (envoyés au dragon avant qu'il arrive, ils y sont), un ordre impossible se dit et ne coûte rien — `check_coach`.
- Le rythme : la partie file, ralentit dans un combat à trois ou plus, et s'arrête à chaque **moment** (12 à 26 par partie) sur deux ou trois choix ; y répondre ne coûte pas de voix, et bien répondre gagne plus — `check_consignes`.
- Une **consigne** tient jusqu'à la suivante, celle du joueur avant celle de l'équipe ; elle change leurs décisions, jamais leurs forces ; aucune n'est la seule bonne — `check_consignes`. Entre tes décisions, le **capitaine** mène la routine.
- La carte se lit : un champion fait 34 px à l'écran, au téléphone comme à l'ordinateur ; un combat ralentit le temps.
- Un joueur ne sait que ce que son équipe voit ; le coach d'en face paie sa voix comme toi.

**Le méta et le direct (jalon 6)**
- Le méta ne compte rien : il garde le résumé de chaque partie et tes achats ; médailles, rang, collection et panthéon s'en recomptent, et la même partie notée deux fois ne paie qu'une fois — `check_meta`. Il ne se réécrit jamais : un split noté reste tel qu'il a été joué, une fin notée reste notée, une carte entrée à la collection y reste — `check_sauvegardes`.
- Un déblocage, une exigence passent par une règle qui existe, posés au départ de la run et gardés dans sa sauvegarde ; jamais par le moteur. Un galon ne change rien au jeu ; une édition gagnée dans la saison, oui (0,1 écart type le cran, trois au plus), celle de la collection, non.
- Un trophée, un galon, un record se lisent dans les feuilles, par une colonne, jamais par un vote ; les seuils des galons sont mesurés sur le moteur — `check_meta`.
- Le direct rejoue la feuille, il ne décide rien ; le commentateur et la Faille tirent leur hasard de `hasard()`, et la même graine redit la même partie — `check_commentaire`, `check_terrain`.
- Au direct, les dix joueurs et leur champion se placent d'après la feuille (la phase, qui vient de tuer, d'aider ou de tomber, un mort à sa fontaine) — `check_terrain`.
- La Faille est lue de la feuille : un moment ne se nomme que si la feuille le porte (un gank, le jungler ; un combat, trois éliminations ; une poussée, personne ne meurt autour) ; seule la place est illustrative, et cohérente (une ligne tombe dans l'ordre, le nexus par une ligne ouverte) — `check_terrain`. La carte est un dessin à nous, jamais celle du jeu.

**Les images**
- Photos des joueurs et logos des équipes : copiés une fois dans `img/lp/`, hors du dépôt, par l'Action « Publier » qui garde son cache (le serveur de Leaguepedia refuse les autres sites ; on ne contourne pas ça). En local : `node scripts/images.mjs` (Pillow pour le recadrage). La photo d'un joueur est celle de son split, sinon la plus proche ; chaque portrait est recadré comme au hockey — la tête par la transparence, à la même place d'un 5:7, le fond transparent gardé (`scripts/recadrer.py`).
- Champions : Data Dragon, demandé à Riot, gardé par le travailleur de service.
- La carte d'un joueur est un carton 5:7 recto verso (Cap 82-0), dans la série de son année : chaque série s'inspire de l'esprit du client et des sites de l'esport de son année, sans en copier ni police, ni logo, ni élément ; ses polices sont libres (OFL, `fonts/POLICES.txt`). Le fond de la fenêtre est l'illustration de son champion (Data Dragon).

**L'interface**
- Mobile d'abord : rien ne déborde à 390 px ; la page ne défile jamais à l'horizontale.
- Un seul retour, un niveau à la fois (js/pile.js) ; rien de sélectionnable.
- Toute commande visible doit fonctionner — `scripts/smoke.mjs`.
- Rien sous 44 × 44 de ce qu'un doigt touche, et tout s'atteint (rien sous le pli sans défilement, rien de coupé) — smoke ; rien à moins de 8 px des bords de l'écran — smoke.
- La saison a trois portes dans la barre du bas : Ce soir (la partie qui vient, le quart, ton cinq), Équipe (Joueurs, Banc et coach, Cartes), Ligue (Classement, Calendrier, Meneurs, Séries, Points, Tournoi) ; une scène qui attend une réponse prend tout l'écran. Une maison par sujet.
- Ce qu'un texte affirme d'une partie (une suite, une panne, la une) est arrivé dans les feuilles déjà jouées, et il dit les vrais chiffres.
- Le noir est le décor.
- Le système de Cap 82-0 : sept tailles, trois rayons, les couleurs en jetons de `:root`, la condensée pour les titres, chiffres et boutons ; une action principale par écran, en bas ; le retour dans le tableau indicateur.

**Le code et les tests**
- Modules ES natifs, pas de build step, aucune dépendance npm.
- `sw.js` liste tout ce que la page charge — `check_coquille`.
- Zéro code inutile : aucune déclaration morte, aucun `export` ni import de trop, aucune classe CSS sans élément — `check_mort`.
- Chaque script passe par `scripts/verdict.mjs`, qui pose le code de sortie.
- Français québécois, partout.

## Le vocabulaire

- **split** : une saison d'une ligue (LCK 2019 · Printemps) ; c'est l'unité du découpage des données.
- **rôle** : haut, jungle, milieu, bas, soutien — la case d'un joueur dans le cinq.
- **vestiaire** : l'équipe d'un split où l'on pige.
- **champion** : le personnage joué ; on ne dit pas « perso ». Sa **classe** (tank, mage…) vient de Data Dragon.
- **plafond** : ce que ton cinq peut coûter (15 points) ; le **coût** d'un joueur suit son niveau.
- **niveau** : ce que le joueur valait dans son split, à son rôle — Remplaçant, Régulier, Pilier, ★ Étoile, ★ Phénomène. Pas « Soutien » : c'est un rôle.
- **sous-cote** : un axe caché de son jeu (ligne, pression, dégâts, implication, survie, vision, objectifs, bassin) ; jamais à l'écran.
- **badge** : ce qu'il fait, à un palier — Bronze, Argent, Or, Platine (« 🗡️ Bourreau de ligne Or ») ; deux au plus.
- **carte** : le carton 5:7 d'un joueur, recto verso ; sa **série** est celle de son année (Pionnier 2011 … Aurore 2025) ; son **édition** (Base, Cadre, Hors-cadre, Or, Holo) suit ses copies à ta collection et change la carte entière, jamais le jeu. Pas « finition ».
- **bassin** : les champions qu'un joueur a joués dans le split, avec ses parties et sa fiche sur chacun.
- **remplacement** : la formule qu'une sous-cote prend quand son époque ne mesure pas la stat de tête.
- **repêchage** : les bannissements et les champions d'une série de saison, ou d'une partie d'une série de séries ; le **confort** est ce qu'un joueur perd loin de son plus joué.
- **canal** : une prise du moteur par où passe un effet (ligne, combat, objectifs, tardif, rythme, siège, fin, confort).
- **la saison** : le mode principal, une **année** — le printemps, le **MSI**, l'été, le **Mondial** — sous les **demandes** du proprio et ses **❤️**. Dans le code, son id est `rogue`. **Le 18-0** : juste le repêchage, le split d'un coup.
- **quart** : neuf parties ; l'année en a quatre. Le **rival**, l'**affiche** (une partie que tu poses comme grosse), l'**élite** et son **enjeu**.
- **gros match** : une partie qui s'arrête quatre fois (un **arrêt**) ; ta **main** de **cartes**, payées en **appels** ; **★**, une carte portée par le badge d'un joueur de ton cinq ; l'**intention** de l'adversaire, et la carte qui la **contre**.
- **banc** : les cinq **pièces** de ton coach ; une pièce monte de **marche** en marche selon les badges de tes signés.
- **signé** : un de tes dix joueurs ; le **titulaire** et sa **relève** ; la **fraîcheur** ; le **classeur**, d'où sortent les six premiers ; l'**offre**, les trois joueurs après un gros match gagné.
- **marché du quart**, **pochette** : ce que les **jetons** 🪙 achètent.
- **coach** : choisi au départ ; sa **règle** paie des jetons ; ses **pouvoirs** s'ouvrent de quart en quart. **lien d'origine** : des joueurs qui ont joué ensemble pour vrai.
- **Sur la Faille** : le mode coach en temps réel ; un **ordre**, la **voix** qu'il coûte ; une **consigne**, qui tient ; un **moment**, où la partie s'arrête sur un choix.
- **médailles** 🏅 : la monnaie du méta, gagnée par les années ; elles achètent les **déblocages** et **ton club** (son nom, sa couleur) ; leur total à vie fait ton **rang**. Les **exigences** 🔺 : après un premier titre, les crans qu'une run monte au départ ; pas « difficulté » à l'écran.
- **collection** : les joueurs passés chez toi ; une **carte** y a ses **copies** (une par run), qui font son **édition** ; un **album** par split.
- **trophée** : décerné au bilan d'un split, par une colonne ; **galon** : ce qu'un de tes joueurs a fait chez toi, gravé à sa carte ; **record**, **panthéon** : le meilleur de tes runs.
- **le direct** : une partie rejouée dans le temps ; **la Faille** : sa carte ; un **moment** : ce qui s'y passe, nommé — gank, plongée sous la tour, duel, escarmouche, combat d'équipe, bataille (du dragon, de l'âme, du Nashor), poussée de côté, assaut final. **Hier soir** : ta dernière série, au Bureau ; **ce soir** : la partie qui vient, son affiche et son face-à-face ; le **sommaire** : une partie jouée, en un écran ; **la une** : le fait le plus lourd d'hier soir, dit par une voix ; les **nouvelles** : qui est en feu, qui est en panne.

## Tester

`python3 -m http.server 8000` puis `localhost:8000`. `node scripts/tout.mjs` enchaîne les vérifications rapides ; `node scripts/smoke.mjs http://localhost:8000` joue le parcours entier à 390 px (Playwright, installé à part ; `CHROMIUM=<chemin>` pour un Chromium déjà là) ; `node 