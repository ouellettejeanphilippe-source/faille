# Faille

Jeu web statique en français québécois : la roulette sort un split et une équipe pro de League of Legends, tu piges un joueur dans ce vestiaire, tu bâtis ton cinq, et tu joues le split.

Le petit frère de [Cap 82-0](https://github.com/ouellettejeanphilippe-source/hockey) : mêmes principes (statique, modules ES, aucune dépendance npm, le hasard à graine, aucune cote à l'écran), autre jeu.

## Jouer en local

```
python3 -m http.server 8000
```

puis `localhost:8000`. Les modules ES ne marchent pas en `file://`.

## Les données

`node scripts/build_splits.mjs` interroge Leaguepedia et écrit `data/splits/` et `data/index.json`. L'API limite le débit : c'est lent. Sinon, l'Action « Bâtir les splits » le fait et commite. Voir `docs/donnees.md`.

## Le jeu

- **La saison** : une année dont tu es le DG et le coach. Le printemps, le MSI, l'été, le Mondial, contre de vrais vestiaires de toutes les époques. Dix joueurs sous un plafond de 22 points, trois demandes du proprio par quart, un banc de cinq pièces qui comptent les badges de tes joueurs. Les gros matchs s'arrêtent quatre fois : tu vois ce que l'adversaire prépare et tu joues tes cartes en pleine partie.
- **Le 18-0** : juste le repêchage. La roulette, ton cinq sous 15 points, le split d'un coup, les séries partie par partie.
- **Sur la Faille** : un mode coach en temps réel. Tu donnes des consignes à l'équipe et à chaque joueur, et la partie s'arrête quand il y a un choix à faire. Tu peux aussi toucher la carte pour un ordre ; tes cinq joueurs l'entendent, puis font ce qu'ils peuvent.
- **L'exhibition** : deux vrais vestiaires, une partie en direct.

Chaque partie se garde dans le navigateur, s'exporte en fichier et s'importe sur un autre appareil.

## Le direct et la Faille

Chaque partie de ton cinq se regarde : la Faille dessinée, ses tours qui tombent, les éliminations là où elles arrivent, et ce qui se passe, nommé — un gank, une plongée sous la tour, une escarmouche, un combat d'équipe, la bataille du dragon ou du Nashor, une poussée de côté, l'assaut final ; le pointage, la courbe de l'or et le commentateur. Tout est lu dans la feuille de la partie ; seule la place exacte est illustrative. `node scripts/check_terrain.mjs` et `node scripts/check_commentaire.mjs` le vérifient.

## Le méta et la collection

Une année rapporte des médailles : par demande tenue, ronde de séries gagnée, titre, MSI, Mondial, et la caisse qui reste. Elles achètent le contrôle de ton club (un plafond plus haut, une relance, une carte de plus en main…), son nom et sa couleur ; leur total à vie fait ton rang. Chaque joueur passé chez toi entre dans ta collection, une copie par année, avec ses galons. Au bilan d'un split, cinq trophées se décernent, chacun par une colonne, et tes records vont au panthéon. `node scripts/check_meta.mjs` le vérifie.

## Le plafond

Au 18-0, ton cinq tient sous 15 points ; dans la saison, tes dix signés, sous 22 ; un joueur coûte selon son niveau (Remplaçant 1, Régulier 2, Pilier 3, ★ Étoile 5, ★ Phénomène 7). `node scripts/check_plafond.mjs` vérifie que le coût ne dit rien de plus que le niveau et que le cinq se complète toujours.

## Le moteur

`js/sim.js` joue chaque partie par événements, un tour de 30 secondes à la fois, de 15 à 80 minutes, calibré sur les vraies parties des shards. `MOTEUR.md` en est la spécification ; `node scripts/check_feuilles.mjs` vérifie la feuille de match et rejoue chaque vraie partie contre ce qui s'est passé.

## L'équilibre

Tout ce qui change une partie passe par les canaux du moteur et se mesure en paires, la même partie avec et sans : les cartes et les pièces (`check_cartes`), les pouvoirs du coach, les liens et le repêchage (`check_pouvoirs`). `check_saison` joue des années entières et les rejoue ; `check_coach` et `check_consignes` jugent Sur la Faille. `node scripts/tout.mjs` lance tout.

## L'interface

La peau de Cap 82-0 : ses jetons de style, son tableau indicateur, une action principale par écran, la barre du bas. Les sons sont synthétisés (Web Audio), jamais téléchargés. `node scripts/smoke.mjs http://localhost:8000` joue le parcours entier à 390 px dans Chromium (Playwright), comme l'Action `verifier.yml`. La police d'affichage, Barlow Condensed, est sous licence SIL Open Font License 1.1 (`fonts/OFL.txt`).

## Mention légale

Faille n'est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque officiellement impliqué dans la production ou la gestion des propriétés de Riot Games. Riot Games et toutes les propriétés associées sont des marques de commerce ou des marques déposées de Riot Games, Inc.

Statistiques : Leaguepedia (lol.fandom.com), CC BY-SA 3.0.
