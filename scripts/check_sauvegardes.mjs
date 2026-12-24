/*
 * LES VIEILLES PARTIES. Une partie en cours se rejoue avec les règles d'aujourd'hui : un geste que le jeu ne connaît plus
 * s'ignore, compté, et l'écran le dit une fois. Un 18-0 d'avant se reprend ; une run de l'ancien Rogue (version 9 et
 * moins) est soldée : ses médailles et ses cartes sont au méta, elle ne se rejoue plus (js/main.js, `soldee`).
 *
 * Les 18-0 gelés (scripts/lib/sauvegardes-18.json) l'ont été par le code d'avant la saison, avec ce qu'ils donnaient : ils
 * doivent redonner le même classement et le même champion, au moteur de leur version (la 5 : js/moteur-v1.js). Rebâtis,
 * les shards changent les joueurs ; ailleurs que sur les leurs, le juge le dit.
 *
 *   node scripts/check_sauvegardes.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { rejouer, sauvegarde } from '../js/partie.js';
import { nouveauMeta, noter } from '../js/meta.js';
import { classement } from '../js/sim.js';
import { jouerPartieV1 } from '../js/moteur-v1.js';
import { COACHS } from '../js/rogue.js';
import { lireMonde } from './lib/monde.mjs';
import { exiger, informer, verdict } from './verdict.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), DOSSIER = path.join(ROOT, 'data/splits');
const { ctx } = lireMonde();
const shards = createHash('sha1').update(Buffer.concat(fs.readdirSync(DOSSIER).filter(f => f.endsWith('.json')).sort().map(f => fs.readFileSync(path.join(DOSSIER, f))))).digest('hex').slice(0, 16);
const empreinte = P => JSON.stringify({ etape: P.etape, fin: P.run.fin, table: classement(P.L).map(l => [l.i, l.v, l.d]), champion: P.L.series ? P.L.series.champion : null });
const relire = sv => { try { return rejouer(JSON.parse(JSON.stringify(sv)), ctx); } catch (err) { return { plante: err.message }; } };

const geles = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/lib/sauvegardes-18.json'), 'utf8'));
if (shards !== geles.shards) informer('les 18-0 gelés le sont sur d\'autres shards', `les leurs ${geles.shards}, ceux-ci ${shards}`);
else {
  const fautes = [], restes = [];
  for (const g of geles.saves) {
    const P = relire(g.sv);
    if (P.plante || empreinte(P) !== JSON.stringify(g.attendu) || P.L.moteur !== g.moteur) { fautes.push(`${g.nom} : ${P.plante || empreinte(P).slice(0, 90)}`); continue; }
    const R = relire(sauvegarde(P));
    if (R.plante || R.ignores || empreinte(R) !== empreinte(P)) restes.push(g.nom);
  }
  exiger('chaque 18-0 d\'avant redonne son classement et son champion, au moteur de sa version', !fautes.length, fautes.slice(0, 2).join(' · ') || `${geles.saves.length} parties`);
  exiger('regardé, il ne garde que ses gestes qui jouent', !restes.length, restes.join(', ') || 'rechargé, rien ne s\'ignore plus');
  const g = geles.saves[0].sv, P = relire({ ...g, log: [{ t: 'geste d\'avant' }, ...g.log] });
  exiger('un geste inconnu s\'ignore, compté', !P.plante && P.ignores === 1 && empreinte(P) === JSON.stringify(geles.saves[0].attendu), P.plante || `${P.ignores} ignoré`);
}

/*
 * LE MOTEUR D'AVANT LA VERSION 6 : 75 parties jouées le 30 octobre 2026 par le code d'alors (scripts/lib/moteur-v1.json : six
 * vraies équipes, leurs cartes, leurs coachs, l'empreinte de chaque partie). js/moteur-v1.js les redonne au tirage près ; les
 * équipes sont dans le fichier, une donnée corrigée à Leaguepedia n'y change rien.
 */
{
  const hacher = x => createHash('sha1').update(x).digest('hex').slice(0, 16);
  const empreinteV1 = f => hacher(JSON.stringify([f.duree, f.gagnant, f.equipes.map(e => [e.k, e.or, e.tours, e.dragons, e.barons, e.herauts, e.inhib, e.joueurs.map(j => [j.k, j.m, j.a, j.or])]), f.fil.length, f.pouvoirs.map(p => [p.t, p.camp, p.id])]));
  const gelees = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/lib/moteur-v1.json'), 'utf8'));
  const autrement = gelees.parties.filter(p => {
    const eq = [p.a, p.b].map((x, k) => ({ ...gelees.equipes[x], ...(p.equipeEffets[k] ? { effets: p.equipeEffets[k] } : {}), ...(p.coachs[k] ? { pouvoirs: COACHS[p.coachs[k]].pouvoirs } : {}) }));
    return empreinteV1(jouerPartieV1(eq[0], eq[1], p.graine, p.effets)) !== p.empreinte;
  });
  exiger('le moteur d\'avant la version 6 redonne ses parties gelées', !autrement.length, `${gelees.parties.length - autrement.length} sur ${gelees.parties.length}`);
}

/* LE MÉTA n'est jamais réécrit : un split noté reste tel qu'il a été joué, une fin notée reste notée, une carte y reste. */
{
  const m = nouveauMeta(), passe = plus => ({ n: 1, rempli: true, champion: false, rang: 4, fiche: [11, 7], rondes: 1, trophees: [], galons: [], records: {}, ...plus });
  const faux = { mode: 'rogue', club: { nom: 'X' }, coach: 'stratege', deb: [], exig: 0, jetons: 0, cartes: ['a|b|c|haut', 'a|b|d|jungle'], run: { passes: [passe({})], fin: null } };
  noter(m, 'p', faux, 1);
  const avant = JSON.stringify(m.parties.p.passes);
  faux.run.passes = [passe({ rempli: false, rang: 9, fiche: [5, 13], rondes: 0 }), passe({ n: 2, champion: true, rang: 1, fiche: [15, 3], rondes: 3 })];
  faux.cartes = ['a|b|c|haut'];
  faux.run.fin = 'gagnee';
  noter(m, 'p', faux, 2);
  const r = m.parties.p;
  exiger('un split noté reste tel quel, le suivant s\'y ajoute, une carte reste à la collection', JSON.stringify(r.passes.slice(0, 1)) === avant && r.passes.length === 2 && r.cartes.includes('a|b|d|jungle') && r.debut === 1, `${r.passes.length} splits, ${r.cartes.length} cartes`);
  faux.run.fin = 'perdue';
  noter(m, 'p', faux, 3);
  exiger('une fin notée reste notée', m.parties.p.fin === 'gagnee');
}
verdict('Les vieilles parties');
