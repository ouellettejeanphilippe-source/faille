/*
 * LA SAISON (js/saison.js), jouée par des robots (scripts/lib/robot.mjs) :
 *
 *   la sauvegarde    la graine et le journal redonnent la même année, au même point, coupée n'importe où ;
 *   le plafond       ton effectif et tes sorties tiennent dessous après chaque geste ; dix signés, deux par rôle ;
 *   les comptes      jamais un jeton ni un cœur sous zéro ; jamais plus de cinq pièces ;
 *   un seul coup     un geste refusé ne change rien à la partie ;
 *   l'année          elle finit toujours : le Mondial gagné, ou perdu, ou manqué, ou le proprio à bout ;
 *   la courbe        l'habile gagne plus que le distrait, qui ne joue pas ses cartes gagne moins de gros matchs ; le
 *                    Mondial se gagne rarement à la première année.
 *
 *   node scripts/check_saison.mjs           (une demi-minute)
 */
import { CASES_DU_BANC } from '../js/pieces.js';
import { EFFECTIF, appliquerSaison, causesDesCartes, masseDe, nouvelleSaison, rejouerSaison, sauvegardeSaison, sceneDe } from '../js/saison.js';
import { cleDe } from '../js/gestion.js';
import { appelsDe } from '../js/cartes.js';
import { contratDe, refDe } from '../js/partie.js';
import { classement, prochainePartie } from '../js/sim.js';
import { lireMonde } from './lib/monde.mjs';
import { jouerUneAnnee } from './lib/robot.mjs';
import { borne, exiger, informer, verdict } from './verdict.mjs';

const monde = lireMonde(), { ctx } = monde;
const N = Number(process.env.GRAINES ?? 16);
const copie = x => JSON.parse(JSON.stringify(x));
const etat = R => JSON.stringify({ scene: sceneDe(R), file: R.file, eff: R.eff.map(c => [c.ref, c.f, c.ed, c.pj]), banc: R.banc, paquet: R.paquet, jetons: R.jetons, coeurs: R.coeurs, points: R.points, fin: R.run.fin, passes: R.run.passes, table: R.L && classement(R.L).map(l => [l.i, l.v]), tours: R.match && R.match.tours });

/* LA SAUVEGARDE : une année au complet, puis coupée en trois endroits. */
const fautes = [];
let coupes = 0;
for (const [g, genre] of [[3, 'malin'], [8, 'distrait'], [21, 'malin']]) {
  const jalons = [], total = jouerUneAnnee(g, monde, genre, { premiere: g === 3 }).log.length, ou = [0.1, 0.45, 0.8].map(p => Math.floor(p * total));
  const R = jouerUneAnnee(g, monde, genre, { premiere: g === 3 }, x => { if (ou.includes(x.log.length)) jalons.push([copie(sauvegardeSaison(x)), etat(x)]); });
  jalons.push([copie(sauvegardeSaison(R)), etat(R)]);
  for (const [sv, attendu] of jalons) { coupes++; const relu = rejouerSaison(sv, ctx); if (etat(relu) !== attendu || relu.ignores) fautes.push(`graine ${g}, ${sv.log.length} gestes${relu.ignores ? `, ${relu.ignores} ignorés` : ''}`); }
}
exiger('la graine et le journal redonnent la même année', !fautes.length, fautes.join(' · ') || `${coupes} sauvegardes`);

/* CHAQUE GESTE, SUIVI. */
const ennuis = new Map(), noter = (quoi, detail) => { if (!ennuis.has(quoi)) ennuis.set(quoi, detail); };
const bilan = Object.fromEntries(['malin', 'muet', 'distrait'].map(k => [k, { v: 0, mondial: 0, gros: [0, 0], fins: 0 }]));
let gestes = 0;
for (const genre of Object.keys(bilan)) for (let g = 1; g <= N; g++) {
  const B = bilan[genre];
  let vu = null;
  const R = jouerUneAnnee(100 + g, monde, genre, { premiere: g % 2 === 0 }, x => {
    gestes++;
    if (masseDe(x) > x.plafond) noter('plafond', `${masseDe(x)} sur ${x.plafond}, graine ${g}, ${genre}`);
    if (x.jetons < 0 || x.coeurs < 0) noter('comptes', `${x.jetons} jetons, ${x.coeurs} cœurs`);
    if (x.banc.length > CASES_DU_BANC || new Set(x.banc).size !== x.banc.length) noter('banc', x.banc.join(', '));
    if (x.etape !== 'depart' && (x.eff.length !== EFFECTIF || ['haut', 'jungle', 'milieu', 'bas', 'soutien'].some(r => x.eff.filter(c => c.r === r).length !== 2))) noter('effectif', `${x.eff.length} signés à ${x.etape}`);
    if (x.dernier && x.dernier !== vu) { vu = x.dernier; if (vu.sorte) { B.gros[1]++; if (vu.gagne) B.gros[0]++; } }
  });
  if (sceneDe(R) !== 'fin' || !R.run.fin) noter('fin', `graine ${g}, ${genre} : ${sceneDe(R)}`);
  if (R.run.fin === 'gagnee') B.mondial++;
  B.v += R.run.passes[0] ? R.run.passes[0].fiche[0] : 0;
}
for (const [quoi, nom] of [['plafond', 'le plafond tient après chaque geste'], ['effectif', 'dix signés, deux par rôle, dès le printemps'], ['comptes', 'ni jeton ni cœur sous zéro'], ['banc', 'cinq pièces au plus, jamais deux fois la même'], ['fin', 'chaque année finit']]) exiger(nom, !ennuis.has(quoi), ennuis.get(quoi) || `${gestes} gestes`);

/* CHAQUE JOUEUR se retrouve par la clé de sa carte, même celui dont le nom est un nombre (369). */
{
  const perdus = [];
  let n = 0;
  for (const [id, { split }] of ctx.splits) for (const e of split.equipes) for (const j of e.joueurs) {
    const cle = cleDe({ id, e: e.nom, n: j.n, r: j.r });
    n++;
    try { contratDe(ctx, refDe(cle)); } catch { perdus.push(cle); }
  }
  exiger('chaque joueur se retrouve par sa clé', !perdus.length, perdus.slice(0, 4).join(', ') || `${n} joueurs`);
}

/* CE QUE TES CARTES ONT CHANGÉ : la partie rejouée avec ses cartes est la même, à la feuille près ; ce que l'écran en dit se retrouve. */
{
  const ecarts = [];
  let vus = 0, changes = 0, vu = null;
  for (const g of [41, 42, 43]) jouerUneAnnee(g, monde, 'malin', {}, x => {
    const D = x.dernier;
    if (!D || D === vu) return;
    vu = D;
    if (!D.sorte) { if (causesDesCartes(D)) ecarts.push('un soir sans carte a une cause'); return; }
    const { s, k, tours, contexte } = D.revoir, rejouer = ts => prochainePartie(D.revoir, { ...s, parties: s.parties.slice(0, k), appelsParPartie: { [k]: appelsDe(ts, contexte) } });
    vus++;
    if (JSON.stringify(rejouer(tours).f) !== JSON.stringify(s.parties[k].feuille)) ecarts.push(`graine ${g}, ${D.cle} partie ${k + 1}`);
    const c = causesDesCartes(D);
    if (!c) return;
    if (c.sans !== D.gagne) changes++;
    for (const id of c.decisives) { const { camps, f } = rejouer(tours.map(t => t.filter(y => y !== id))); if ((camps[f.gagnant] === 0) === D.gagne) ecarts.push(`${id} ne décidait rien`); }
  });
  exiger('ce que tes cartes ont changé se rejoue pour vrai', vus > 0 && changes > 0 && !ecarts.length, ecarts.slice(0, 3).join(' · ') || `${vus} gros matchs, ${changes} changés par tes cartes`);
}

/* UN GESTE REFUSÉ ne change rien. */
{
  const R = nouvelleSaison(5, { ids: monde.ids, coach: 'stratege' }, ctx), mauvais = [{ t: 'jouer' }, { t: 'piece', id: 'inconnue' }, { t: 'appel', cle: 'visite' }, { t: 'acheter', quoi: 'piece', id: 'front' }, { t: 'prendre', cle: null }, { t: 'inconnu' }];
  const avant = etat(R), log = R.log.length;
  const passes = mauvais.filter(a => { try { appliquerSaison(R, a, ctx); return true; } catch { return false; } });
  exiger('un geste refusé ne change rien', !passes.length && etat(R) === avant && R.log.length === log, passes.map(a => a.t).join(', ') || `${mauvais.length} gestes essayés`);
}

/* LA COURBE, sur les mêmes dés. */
const part = B => B.gros[0] / B.gros[1];
informer('les victoires du printemps', Object.entries(bilan).map(([k, B]) => `${k} ${(B.v / N).toFixed(1).replace('.', ',')}`).join(' · '));
exiger('jouer ses cartes gagne plus de gros matchs', part(bilan.malin) > part(bilan.muet) + 0.04, `${Math.round(100 * part(bilan.malin))} % contre ${Math.round(100 * part(bilan.muet))} %`);
exiger('l\'habile fait mieux que le distrait', bilan.malin.v > bilan.distrait.v && bilan.malin.mondial >= bilan.distrait.mondial);
borne('le Mondial se gagne rarement (l\'habile)', bilan.malin.mondial / N, 0, 0.35);

verdict('La saison');
