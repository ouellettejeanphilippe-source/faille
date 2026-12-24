---
name: equilibrer
description: "Mesure l'équilibre d'un sujet de Faille (une carte de match, une pièce du banc, un coach, un pouvoir, un lien, le repêchage, la courbe de l'année, Sur la Faille) avec les juges du dépôt, en paires, et propose un réglage chiffré. Ne change rien sans accord."
argument-hint: "[sujet : cartes | pieces | pouvoirs | liens | repechage | annee | coach | <nom>]"
user-invocable: true
---

# Équilibrer — le Rogue de Faille, mesuré

Le sujet : `$ARGUMENTS` (vide : tout ce que `check_cartes` et `check_pouvoirs` mesurent).

Adapté de la commande `/equilibrer` de Cap 82-0 (`ouellettejeanphilippe-source/hockey`), elle-même tirée de `/balance-check` de Claude-Code-Game-Studios (Donchitos, licence MIT : https://github.com/Donchitos/Claude-Code-Game-Studios).

## 1. Lire avant de mesurer

- `CLAUDE.md`, « La saison » et « Sur la Faille » : les bornes du sujet.
- `MOTEUR.md`, la section du sujet (§7 le repêchage, §8 les cartes et le banc, §9 les liens, §10 les intentions, §11 les pouvoirs).
- Le code du sujet : la constante qui le règle, son fichier.

## 2. Le juge

| Sujet | Juge | Temps |
|---|---|---|
| cartes, pièces, intentions | `node scripts/check_cartes.mjs` (`MESURE=1`, `PAIRES`) | ~20 s |
| pouvoirs, liens, classes, repêchage | `node scripts/check_pouvoirs.mjs` | ~20 s |
| Sur la Faille | `node scripts/check_coach.mjs`, `node scripts/check_consignes.mjs` | ~1 min |
| la forme d'une partie (durée, éliminations, objectifs) | `node scripts/check_feuilles.mjs` | ~3 s |
| les jetons, l'année | `node scripts/check_saison.mjs` · `check_meta.mjs` | ~10 s chacun |
| la courbe de l'année | `node scripts/mesure_saison.mjs` (`GRAINES`, `ROBOTS`, `PREMIERE`) | ~1 min |

Dis la commande et sa durée avant de la lancer. Un repère décimal se juge sur plusieurs graines, jamais sur une seule.

## 3. Lancer et lire

Cite le verdict tel que `scripts/verdict.mjs` l'imprime : les lignes rouges, les chiffres contre leurs bornes.

## 4. Rapporter

En français québécois, avec les mots du vocabulaire :

```
## Équilibre — <sujet> (<date>, <commit>)

Mesuré : <commande> — <durée>

| Ce qu'on mesure | Borne | Mesuré | État |
|---|---|---|---|
| <carte, pouvoir…> | <±V par split> | <V> | sous la borne / au-dessus / mort / piège |

**Le problème** : <une phrase, chiffrée>
**Le réglage proposé** : `<CONSTANTE>` (<fichier>) de <avant> à <après> — effet attendu : <V>
**Le jumeau** : ce que Cap 82-0 fait du même problème (<règle>, <juge>)
**La preuve** : <le juge, et ce qu'il doit dire après>
**À trancher par JP** : <s'il y a lieu>
```

« Mort » : ne se voit jamais sur la feuille d'une partie où il joue. « Piège » : le prendre fait perdre.

## 5. Appliquer, seulement si JP dit oui

Un réglage à la fois. Un moteur qui ne rejoue plus une partie pareil monte `VERSION` (js/partie.js) et garde l'ancien pour les vieilles sauvegardes ; le juge relancé ; la table d'impact refaite (`node scripts/impact.mjs`) ; `node scripts/tout.mjs` ; une ligne au journal de `LIVRAISON.md`. Pour un avis de design, passe la main à `faille-design` ; pour l'argent de la run, à `faille-economie`.
