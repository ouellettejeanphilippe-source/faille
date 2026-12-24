/*
 * LES VÉRIFICATIONS RAPIDES, D'UN COUP. Lance les scripts, quatre
 * à la fois au plus, et sort en échec si un seul échoue. La CI l'appelle ; en local :
 *
 *   node scripts/tout.mjs                  # la liste rapide
 *   node scripts/tout.mjs check_graine     # seulement celui-là
 */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RAPIDES = ['check_graine', 'check_coquille', 'check_mort', 'check_cotes', 'check_plafond', 'check_saison', 'check_cartes', 'check_pouvoirs', 'check_coach', 'check_consignes', 'check_sauvegardes', 'check_meta', 'check_feuilles', 'check_commentaire', 'check_terrain', 'check_impact', 'check_chiffres'];
const liste = process.argv.slice(2).length ? process.argv.slice(2) : RAPIDES;
const largeur = Math.min(4, availableParallelism());
let echecs = 0;
const jouer = nom => new Promise(fini => {
  const t0 = Date.now(), enfant = spawn(process.execPath, [path.join(ICI, `${nom.replace(/\.mjs$/, '')}.mjs`)], { env: process.env });
  let sortie = '';
  for (const flux of [enfant.stdout, enfant.stderr]) flux.on('data', d => { sortie += d; });
  enfant.on('close', code => {
    if (code !== 0) echecs++;
    console.log(`${code === 0 ? '✓' : '✗'} ${nom.padEnd(18)} ${((Date.now() - t0) / 1000).toFixed(1).padStart(5)} s`);
    if (code !== 0) console.log(sortie.split('\n').filter(l => /✗|Error|at /.test(l)).slice(0, 8).map(l => `    ${l}`).join('\n'));
    fini();
  });
});
const file = [...liste];
await Promise.all(Array.from({ length: largeur }, async () => { while (file.length) await jouer(file.shift()); }));
console.log(echecs ? `\n${echecs} script(s) en échec.` : `\n${liste.length} scripts, tous verts.`);
process.exitCode = echecs ? 1 : 0;
