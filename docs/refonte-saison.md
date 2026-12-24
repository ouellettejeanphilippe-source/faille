# La refonte : une année, un match à cartes, un mode coach

JP (24 déc. 2026) : *regarde ce qu'on a fait avec le mode hockey et refait Faille pour que ça soit équivalent*. Ses trois réponses : *faire tout en équivalent LoL* ; *splits, MSI et Worlds* ; pour « Sur la Faille », *un genre de coach mode que je donne des ordres comme un RTS que je contrôle à moitié*.

## 1. Le constat

Le Rogue de Faille copie un Rogue de Cap 82-0 qui n'existe plus : la Boîte, les mandats au classement, la main d'adjoints, le marché à date limite, le commanditaire, l'entraînement. Cap 82-0 est passé à **La saison** (V30, V34) puis au **match à cartes** (V35 à V40). Une run de Faille se jouait un split à la fois, et le même geste revenait dix-huit fois : « Jouer ce soir ».

## 2. La run

| Cap 82-0 | Faille |
|---|---|
| 82 matchs, 32 clubs, les séries | L'année : printemps, MSI, été, Mondial ; une ligue de dix vrais vestiaires de toutes les époques |
| Quatre quarts, trois demandes, deux manquées coûtent un ❤️ | Quatre quarts de neuf parties ; pareil ; 3 ❤️ et une seule demande à tenir à la première run, 2 ❤️ ensuite |
| Le repêchage de 23 | Dix joueurs, deux par rôle : six de ton classeur, quatre à la roulette |
| Le choix du gardien | Qui joue ce soir : la fraîcheur, un titulaire et sa relève à chaque rôle |
| Le rival, l'élite, les affiches | Pareil : un rival par quart, une élite dès le deuxième, deux affiches que tu poses |
| Trois joueurs offerts après un gros match gagné | Pareil, dont un du vestiaire battu |
| Le plafond qui mord (rachat à 50 %) | Pareil, en points |
| Le banc de cinq pièces à marches | Pareil : les pièces comptent les badges de tes dix signés |
| Le marché du quart, les pochettes | Pareil |
| Le match à cartes : main, pige, budget 2-3-3-4 | Quatre arrêts (0, 7, 14 et 24 min), des **appels** à payer, l'intention de l'adversaire annoncée |
| Une série perdue finit la run | Le Mondial perdu, ou manqué, finit la run ; le printemps et le MSI, non |
| La Coupe | Le Mondial |

**L'année.** Le printemps : dix-huit parties, puis les six premiers en séries (3 de 5). Le MSI : huit équipes, 3 de 5, pour les deux finalistes du printemps ; le perdre ne coûte rien. L'été : dix-huit parties, puis les séries. Le Mondial : seize équipes pour le champion d'été et les deux meilleurs totaux de points de l'année ; une ronde suisse (trois victoires qualifient, trois défaites éliminent), puis quarts, demies, finale en 3 de 5.

**Le match à cartes.** Un gros match (le rival, une affiche, une élite avec son enjeu, chaque partie de séries, du MSI et du Mondial) s'arrête quatre fois. Quatre cartes en main au départ, deux pigées à chaque arrêt, sept au plus. Une carte coûte des appels, passe par les canaux du moteur le temps qu'elle dit, et pèse la moitié de plus si un joueur de ton cinq porte son badge (★). L'adversaire annonce son intention ; la carte qui la contre lui en enlève les trois quarts. La partie avant l'arrêt ne change jamais : chaque tour du moteur a son dé.

**Sur la Faille.** Un mode à part : la partie en temps réel, vue d'en haut, dix champions menés par l'ordinateur. Au téléphone, la carte se regarde de près et suit l'action, une petite carte montre tout ; un combat ralentit le temps ; des consignes, une pour l'équipe et une par joueur, tiennent ; la partie s'arrête sur chaque vrai choix (`moment`). Tu donnes des ordres (à l'équipe ou à un joueur) ; ils les suivent selon ce qu'ils voient : un joueur presque mort recule quand même.

## 3. Ce qui part

`js/adjoints.js`, `js/boutique.js`, `js/bureau.js`, `js/depart.js`, `js/deposer.js`, `js/strategie.js` ; dans `js/partie.js`, tout ce qui n'est pas le 18-0 (`casesDe`, `lotoDe`, `caseEnCours`, `attendPack`, `adjointEnAttente`, `talentEnAttente`, `mainDeLaPartie`, `finirEntrainement`) ; dans `js/gestion.js`, `agentsLibres`, `PACKS_JOUEURS`, `tirerPackJoueurs`, `MANDATS`, `objectifsDe`, `COMMANDITAIRES`, `ENTRAINEMENT`, `EVENEMENTS`, `tirerBoucheTrous`, `tirerEtoiles`, `prochaineVersion` ; dans `js/rogue.js`, `xpDe`, `jetonsDe`, `nouveauRogue` ; dans `js/soir.js`, l'avant-match et la boîte ; leurs juges (`check_gestion`, `check_rogue`, `check_plan_de_match`, `check_robot`, `check_profondeur`, `essai_rogue`) ; leurs styles.

Les bornes de `check_rogue` sur ce qui reste (les pouvoirs, les liens, le repêchage) ont suivi dans `check_pouvoirs`, telles quelles ; `check_impact` et `check_chiffres` ne gardent que la composition d'un repêchage.

**Ce qui reste**, et pourquoi : le moteur v2 (il est calibré et rend chaque partie d'avance connue de sa graine), les cotes, la carte 5:7, le direct, la Faille dessinée, le repêchage des champions, le 18-0, l'exhibition, la collection, le palmarès.

**Les runs en cours** du Rogue d'avant ne se reprennent pas : elles sont soldées, comme Cap 82-0 l'a fait le 9 nov. ; médailles et collection restent.

## 4. Les réglages

Dans `js/saison.js` (`REGLE`), `js/cartes.js` et `js/pieces.js`. Mesurés par `scripts/mesure_saison.mjs`, trois robots sur les mêmes graines : le distrait (le premier choix), le malin, et le malin qui ne joue pas ses cartes.

## 5. Les critères

- [x] La même graine et le même journal redonnent la même run ; le plafond tient ; une partie avant un arrêt ne change pas — `check_saison`, `check_cartes`
- [x] Chaque carte se joue quelque part et reste sous sa borne ; un contre contre — `check_cartes`
- [x] Le malin fait mieux que le distrait ; les cartes comptent — `check_saison`
- [x] Le coach en temps réel est déterministe, une partie finit, un ordre change la partie — `check_coach`
- [x] Le parcours à 390 px — `smoke`
- [ ] À juger par JP : le plaisir d'un arrêt, le rythme d'un quart, le poids des ordres
