/* LES SPLITS POUR LES ROBOTS : le `ctx` de js/saison.js et de js/partie.js, lu du disque. */
import fs from 'node:fs';
import { profilsDuSplit } from '../../js/cotes.js';
import { propre } from '../../js/data.js';
import { tempoDuSplit } from '../../js/sim.js';

const racine = new URL('../../', import.meta.url);
const lire = f => JSON.parse(fs.readFileSync(new URL(f, racine), 'utf8'));
export function lireMonde() {
  const splits = new Map();
  const ids = lire('data/index.json').splits.map(s => s.id);
  for (const id of ids) { const split = propre(lire(`data/splits/${id}.json`)); splits.set(id, { split, profils: profilsDuSplit(split), tempo: tempoDuSplit(split) }); }
  const champions = lire('data/champions.json');
  return { ids, ctx: { splits, classes: champions.classes, champions } };
}
