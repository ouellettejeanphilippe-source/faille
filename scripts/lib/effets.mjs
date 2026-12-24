/*
 * LES EFFETS QUE L'ÉCRAN CHIFFRE (js/impact.js), un registre pour scripts/impact.mjs, check_impact et check_chiffres : une
 * classe de champion de plus que la référence au repêchage ; la composition d'un cinq se somme de là. Pour chacun : sa clé
 * dans js/impacts.js, ce que le banc de mesure lui donne (scripts/lib/paires.mjs) et sa signature — une empreinte de sa
 * définition, pour qu'un effet qu'on retouche sans remesurer se voie. Les cartes de match et les pièces de banc se jugent
 * dans check_cartes : l'écran les dit en mots.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { graineDe } from '../../js/hasard.js';
import { REFERENCE, effetsDeComposition } from '../../js/repechage.js';

const ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));

/* L'empreinte d'une valeur : son texte (une fonction par sa source), haché. */
const empreinte = v => graineDe(0, JSON.stringify(v, (k, x) => (typeof x === 'function' ? String(x) : x)));

/* Le moteur qu'on mesure : ce qui joue une partie et ses canaux. Une table mesurée sur un autre moteur est périmée. */
const FICHIERS_DU_MOTEUR = ['js/moteur.js', 'js/canaux.js', 'js/sim.js', 'js/repechage.js'];
export const empreinteDuMoteur = () => empreinte(FICHIERS_DU_MOTEUR.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')));

/** [{ cle, sig, opts }] : opts, ce que `mesurer` reçoit. */
export const effetsAChiffrer = () => Object.keys(REFERENCE).map(cl => {
  const effet = effetsDeComposition({ ...REFERENCE, [cl]: REFERENCE[cl] + 1 });
  return { cle: `classe:${cl}`, sig: empreinte(effet), opts: { effet } };
});
