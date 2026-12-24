/*
 * L'IMPACT DE CHAQUE EFFET, MESURÉ EN PAIRES — écrit par scripts/impact.mjs, ne pas éditer à la main.
 *
 * Par partie, à l'équipe qui porte l'effet : ses éliminations (elim), ses morts, ses dragons, ses Nashor, ses hérauts,
 * ses tours, la durée en minutes ; chaque chiffre [moyenne, erreur type].
 * 40 ligues d'essai, 12000 parties mesurées. js/impact.js le dit à l'écran ; check_impact juge que la table
 * est à jour (MOTEUR_MESURE, les signatures), check_chiffres qu'elle égale ce que le moteur joue.
 */
export const MOTEUR_MESURE = 3160229717;
export const IMPACTS = {
  "classe:assassin": {"sig":4215475419,"n":2000,"d":{"elim":[0.551,0.104],"morts":[0.462,0.096],"dragons":[-0.061,0.019],"nashor":[-0.013,0.016],"herauts":[-0.003,0.007],"tours":[-0.037,0.053],"duree":[-0.8,0.106]}},
  "classe:tireur": {"sig":1898692035,"n":2000,"d":{"elim":[0.115,0.046],"morts":[0.191,0.039],"dragons":[0.018,0.01],"nashor":[0.011,0.009],"herauts":[-0.007,0.003],"tours":[-0.003,0.027],"duree":[0.31,0.07]}},
  "classe:tank": {"sig":1158888892,"n":2000,"d":{"elim":[-0.405,0.067],"morts":[-0.445,0.088],"dragons":[0.032,0.015],"nashor":[0.025,0.011],"herauts":[0.006,0.007],"tours":[0.022,0.04],"duree":[0.245,0.115]}},
  "classe:mage": {"sig":3614175076,"n":2000,"d":{"elim":[-0.085,0.059],"morts":[-0.083,0.068],"dragons":[-0.012,0.018],"nashor":[-0.008,0.012],"herauts":[-0.002,0.006],"tours":[0.028,0.034],"duree":[-0.315,0.078]}},
  "classe:combattant": {"sig":2216583945,"n":2000,"d":{"elim":[0.227,0.051],"morts":[-0.102,0.046],"dragons":[0.054,0.012],"nashor":[0.016,0.008],"herauts":[0.012,0.004],"tours":[0.129,0.031],"duree":[0.15,0.066]}},
  "classe:soutien": {"sig":3004614046,"n":2000,"d":{"elim":[-0.263,0.053],"morts":[-0.307,0.086],"dragons":[0.029,0.016],"nashor":[0.025,0.01],"herauts":[0.001,0.005],"tours":[0.036,0.038],"duree":[0.227,0.098]}},
};
