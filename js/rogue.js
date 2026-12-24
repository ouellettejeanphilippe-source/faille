/*
 * TON COACH ET LES LIENS D'ORIGINE. Un coach fait l'année : ses trois pouvoirs s'ouvrent au fil des quarts, et sa RÈGLE
 * paie chaque partie jouée à sa façon (Cap 82-0, js/coachs.js). Un lien : des joueurs de ton cinq qui ont joué ensemble
 * pour vrai. Tout passe par les canaux du moteur (js/canaux.js).
 */
/*
 * LES COACHS : leurs trois pouvoirs, un de plus à chaque étape de l'année
 * (`OUVERTURE`). Un pouvoir : [id, nom, phase ('lignes', 'milieu', 'tardif'),
 * sa condition en mots, quand(etat), effet]. `etat` : ce qui est déjà joué, vu
 * de ton camp — bleu, avance (l'or), tours, dragons, k (les éliminations).
 */
const pouvoir = (id, nom, phase, condition, quand, effet) => ({ id, nom, phase, condition, quand, effet });
export const COACHS = {
  agresseur: { ico: '🐺', nom: 'L\'agresseur', pouvoirs: [
    pouvoir('traque', 'La traque', 'lignes', 'en phase de lignes, du côté rouge', e => !e.bleu, { ligne: 0.18, rythme: 1.25 }),
    pouvoir('curee', 'La curée', 'milieu', 'au milieu de partie, en avance à l\'or', e => e.avance > 0, { combat: 0.15, rythme: 1.3, fin: 1.4 }),
    pouvoir('carnage', 'Le carnage', 'tardif', 'en fin de partie, en retard à l\'or', e => e.avance < 0, { combat: 0.22, rythme: 1.4 }),
  ] },
  stratege: { ico: '🐉', nom: 'Le stratège', pouvoirs: [
    pouvoir('controle', 'Le contrôle du fleuve', 'milieu', 'au milieu de partie, pas en avance aux dragons', e => e.dragons <= 0, { dragons: 2.2, objectifs: 0.12 }),
    pouvoir('vision', 'La vision du héraut', 'lignes', 'en phase de lignes, du côté bleu', e => e.bleu, { heraut: 2.5, objectifs: 0.3 }),
    pouvoir('baron', 'L\'appel du Nashor', 'tardif', 'en fin de partie, à 4 000 d\'or ou moins d\'écart', e => Math.abs(e.avance) <= 4000, { nashor: 2.2, objectifs: 0.25 }),
  ] },
  patient: { ico: '⏳', nom: 'Le patient', pouvoirs: [
    pouvoir('ferme', 'La ferme', 'lignes', 'en phase de lignes, du côté rouge', e => !e.bleu, { ligne: 0.14, rythme: 0.8 }),
    pouvoir('endurance', 'L\'endurance', 'tardif', 'en fin de partie, en retard à l\'or', e => e.avance < 0, { fin: 0.7, tardif: 0.3 }),
    pouvoir('dernierMot', 'Le dernier mot', 'tardif', 'en fin de partie, à 4 000 d\'or ou moins d\'écart', e => Math.abs(e.avance) <= 4000, { combat: 0.2, tardif: 0.3, rythme: 1.3 }),
  ] },
  assiegeant: { ico: '🏰', nom: 'L\'assiégeant', pouvoirs: [
    pouvoir('siege', 'Le siège', 'milieu', 'au milieu de partie, autant de tours ou plus', e => e.tours >= 0, { siege: 1.35, split: 1.6 }),
    pouvoir('beton', 'Le héraut au front', 'lignes', 'en phase de lignes, du côté bleu', e => e.bleu, { heraut: 2.2, siege: 1.2 }),
    pouvoir('percee', 'La percée', 'tardif', 'en fin de partie, en avance à l\'or', e => e.avance > 0, { fin: 1.4, siege: 1.3, combat: 0.1 }),
  ] },
};
/** Un pouvoir par son id : [coach, pouvoir]. */
export const pouvoirDe = id => Object.entries(COACHS).map(([c, co]) => [c, co.pouvoirs.find(x => x.id === id)]).find(([, x]) => x) || [null, null];


/* LA RÈGLE DE CHAQUE COACH : ce qu'une partie doit porter, lu dans sa feuille (`x` : ton camp), pour payer. */
export const REGLES = {
  agresseur: { mot: 'gagner en 30 minutes ou moins', juge: (f, x) => f.gagnant === x && f.duree <= 30 },
  stratege: { mot: 'prendre deux dragons de plus qu\'eux', juge: (f, x) => f.equipes[x].dragons >= f.equipes[1 - x].dragons + 2 },
  patient: { mot: 'gagner en mourant moins de dix fois', juge: (f, x) => f.gagnant === x && f.equipes[1 - x].k < 10 },
  assiegeant: { mot: 'faire tomber neuf tours', juge: (f, x) => f.equipes[x].tours >= 9 },
};
/* Combien de pouvoirs à chaque quart de l'année. */
const OUVERTURE = [1, 2, 2, 3];
/** Les pouvoirs que ton coach joue au quart `n` (0 à 3). */
export const pouvoirsOuverts = (coach, n) => COACHS[coach].pouvoirs.slice(0, OUVERTURE[n]);

/*
 * LES LIENS D'ORIGINE (repris des « liens » de LoL Esports Manager) : des
 * joueurs de ton cinq qui ont joué ensemble pour vrai. Une vraie équipe a
 * déjà les siens dans la partie calibrée ; un lien rend à ton cinq, fait de
 * plusieurs vestiaires, une part de ce qu'elle a. Chacun passe par les
 * canaux et se mesure en paires comme une carte, à sa rareté (check_pouvoirs).
 *   [icône, nom, rareté, effets, condition sur les contrats du cinq]
 */
const memeVestiaire = (a, b) => a && b && a.ref.id === b.ref.id && a.ref.e === b.ref.e;
const plusGrand = (cinq, cle) => Math.max(0, ...Object.values([...cinq].reduce((n, c) => ({ ...n, [cle(c)]: (n[cle(c)] || 0) + 1 }), {})));
export const LIENS = {
  duoBas: ['🤝', 'Duo d\'origine au bas', 'peu', { ligne: 0.05 }, c => memeVestiaire(c.bas, c.soutien)],
  duoCentre: ['🧭', 'Duo d\'origine milieu-jungle', 'peu', { ligne: 0.03, rythme: 1.06 }, c => memeVestiaire(c.milieu, c.jungle)],
  vestiaire: ['🏠', 'Vestiaire d\'origine', 'peu', { combat: 0.04 }, c => plusGrand(Object.values(c), x => `${x.ref.id}|${x.ref.e}`) >= 3],
  couleurs: ['🎽', 'Les couleurs du club', 'commune', { objectifs: 0.06 }, c => plusGrand(Object.values(c), x => x.ref.e) >= 3],
};

/** Les liens actifs d'un cinq ({ rôle : contrat }). */
export const liensDe = cinq => Object.keys(LIENS).filter(id => LIENS[id][4](cinq));
