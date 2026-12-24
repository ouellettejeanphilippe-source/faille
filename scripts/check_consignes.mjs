/*
 * LES CONSIGNES ET LES MOMENTS de Sur la Faille (js/coach-sim.js), joués sans écran, ton capitaine à la barre :
 *
 *   les consignes    aucune n'est la seule bonne ni une perte sûre ; chacune se voit dans ce qu'elle promet ;
 *   les moments      il y en a assez pour décider et pas trop pour jouer ; chacun offre deux ou trois choix différents ;
 *   les réponses     bien répondre bat mal répondre ; un moment et sa réponse ne coûtent pas de voix.
 *
 *   node scripts/check_consignes.mjs           (une minute)
 */
import { CONSIGNES, PLANS, VOIX, mener, moment, repondre, suites } from '../js/coach-sim.js';
import { lireMonde } from './lib/monde.mjs';
import { jouerFaille } from './lib/faille.mjs';
import { borne, exiger, informer, verdict } from './verdict.mjs';

const monde = lireMonde(), N = 12;
const part = xs => xs.filter(M => M.gagnant === 0).length / xs.length, somme = (xs, f) => xs.reduce((s, x) => s + f(x), 0);

/* La même équipe des deux côtés, deux capitaines ; seule la consigne du bleu change. */
const partie = (graine, poser) => { let fait = false; return jouerFaille(monde, graine, [null, null], { memes: true, suivre: M => { if (!fait) { fait = true; poser(M); } mener(M, 0); mener(M, 1); } }); };
const plans = Object.fromEntries(Object.keys(PLANS).map(p => [p, Array.from({ length: N }, (_, i) => partie(1000 + i, M => { M.cotes[0].plan = p; }))]));
// À 12 parties, deux écarts types font vingt-neuf points.
for (const [p, xs] of Object.entries(plans)) borne(`la consigne « ${PLANS[p][1]} » : ni la seule bonne, ni une perte sûre`, part(xs), 0.1, 0.9);
const elims = xs => somme(xs, M => M.cotes[0].kills + M.cotes[1].kills) / N;
exiger('« Combat » fait plus d\'éliminations que « Prudent »', elims(plans.combat) > elims(plans.prudent), `${elims(plans.combat)} contre ${elims(plans.prudent)}`);
const dragons = xs => somme(xs, M => M.cotes[0].dragons) / N;
exiger('« Dragons » en prend plus que « Équilibré »', dragons(plans.dragons) > dragons(plans.equilibre), `${dragons(plans.dragons)} contre ${dragons(plans.equilibre)}`);
/* Un joueur : sa consigne passe avant celle de l'équipe, et change la partie. */
const cle = M => JSON.stringify(M.champs.map(c => [c.k, c.m, c.a, Math.round(c.or + c.equip)]));
const seul = (r, consigne) => { let fait = false; return jouerFaille(monde, 1000, [null, null], { memes: true, max: 900, suivre: M => { if (!fait) { fait = true; M.champs.find(c => c.r === r).consigne = consigne; } mener(M, 0); mener(M, 1); } }); };
const muettes = Object.entries(CONSIGNES).flatMap(([r, x]) => (r === 'haut' || r === 'jungle' ? Object.keys(x).filter(c => c !== 'son_jeu' && cle(seul(r, c)) === cle(seul(r, 'son_jeu'))).map(c => `${r} ${c}`) : []));
exiger('chaque consigne d\'un joueur change sa partie', !muettes.length, muettes.join(', '));

/* LES MOMENTS : contre un coach sérieux, le premier choix à chaque fois, ou le moins bon qu'on ait mesuré. */
const vus = [], reponses = rang => Array.from({ length: N }, (_, i) => {
  const xs = [], M = jouerFaille(monde, 3000 + i, [null, 'serieux'], { memes: true, suivre: M => { mener(M, 0); const voix = M.cotes[0].voix, x = moment(M, 0); if (!x) return; repondre(M, 0, x.choix[rang(x)]); xs.push({ ...x, t: M.t, gratuit: M.cotes[0].voix === voix && voix <= VOIX.max }); } });
  vus.push(xs);
  return M;
});
const bien = part(reponses(() => 0)), mal = part(reponses(x => (/dragon|avance/.test(x.cle) ? x.choix.length - 1 : x.cle === 'siege' ? 1 : 0)));
exiger('bien répondre gagne plus que mal répondre', bien > mal, `${Math.round(bien * 100)} % contre ${Math.round(mal * 100)} %`);
borne('les moments par partie', somme(vus, x => x.length) / vus.length, 12, 26);
const tous = vus.flat();
exiger('chaque moment offre deux ou trois choix, tous différents', tous.every(x => x.choix.length >= 2 && x.choix.length <= 3 && new Set(x.choix.map(c => JSON.stringify([c.ico, c.ordres]))).size === x.choix.length));
exiger('jamais deux moments à moins de 25 secondes', vus.every(xs => xs.every((x, i) => !i || x.t - xs[i - 1].t >= 25)));
exiger('répondre ne coûte pas de voix', tous.every(x => x.gratuit));
const M = plans.equilibre[0], [n, e] = suites(M, 0, M.t);
exiger('la suite d\'un choix dit les vrais chiffres', n.elim === M.cotes[0].kills && n.tour === M.cotes[0].tours && e.dragon === M.cotes[1].dragons, `${n.elim} éliminations, ${n.tour} tours`);
const sortes = {}; for (const x of tous) { const q = x.cle.split('-')[0]; sortes[q] = (sortes[q] || 0) + 1; }
informer('les moments vus', Object.entries(sortes).map(([q, k]) => `${q} ${k}`).join(', '));
verdict('Sur la Faille, les consignes et les moments');
