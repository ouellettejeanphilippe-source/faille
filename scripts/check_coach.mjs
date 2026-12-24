/*
 * SUR LA FAILLE (js/coach-sim.js), le mode coach, joué sans écran :
 *
 *   la graine        la même graine et les mêmes ordres redonnent la même partie ;
 *   la partie        elle finit ; sa durée, ses éliminations et ses dragons restent dans l'ordre d'une vraie ;
 *   les côtés        à équipes et coachs égaux, ni le bleu ni le rouge n'a l'avantage ;
 *   la voix          un coach qui parle bat un cinq laissé à lui-même, et un meilleur coach en bat un tranquille ;
 *   le brouillard    un ordre coûte sa voix, se refuse sans elle, et un joueur qui va mourir rentre quand même.
 *
 *   node scripts/check_coach.mjs           (une demi-minute)
 */
import { avancer, ordonner, idees, creerFaille, pvMax, VOIX, RASSEMBLER } from '../js/coach-sim.js';
import { equipeReelle } from '../js/sim.js';
import { lireMonde } from './lib/monde.mjs';
import { jouerFaille, picksDe } from './lib/faille.mjs';
import { borne, exiger, informer, verdict } from './verdict.mjs';

const monde = lireMonde(), moyenne = xs => xs.reduce((s, x) => s + x, 0) / xs.length;
const empreinte = M => JSON.stringify([M.t, M.gagnant, M.champs.map(c => [c.n, c.k, c.m, c.a, Math.round(c.x * 1000), Math.round(c.or)]), M.fil.length]);

exiger('la même graine redonne la même partie', empreinte(jouerFaille(monde, 7, ['serieux', 'serieux'])) === empreinte(jouerFaille(monde, 7, ['serieux', 'serieux'])));

/* À ÉGALITÉ : la même équipe des deux côtés, deux coachs sérieux. */
const egales = Array.from({ length: 24 }, (_, i) => jouerFaille(monde, 300 + i, ['serieux', 'serieux'], { memes: true }));
exiger('chaque partie finit avant l\'heure', egales.every(M => M.gagnant !== null), `${egales.filter(M => M.gagnant === null).length} sans gagnant`);
borne('la durée moyenne, en minutes', moyenne(egales.map(M => M.t / 60)), 25, 45);
borne('les éliminations par partie', moyenne(egales.map(M => M.cotes[0].kills + M.cotes[1].kills)), 20, 60);
exiger('le pointage est la somme des éliminations des joueurs', egales.every(M => [0, 1].every(k => M.cotes[k].kills === M.champs.filter(c => c.camp === k).reduce((s, c) => s + c.k, 0))));
borne('les morts laissées à une tour, par partie', moyenne(egales.map(M => M.fil.filter(x => x.quoi === 'elim' && x.texte.startsWith('Une tour')).length)), 0, 7);
borne('les dragons par partie', moyenne(egales.map(M => M.cotes[0].dragons + M.cotes[1].dragons)), 2.5, 8);
// À 24 parties, deux écarts types et demi font vingt-cinq points.
borne('le côté bleu gagne la moitié du temps', egales.filter(M => M.gagnant === 0).length / egales.length, 0.25, 0.75);

/* LA VOIX : parler vaut mieux que se taire. */
const duel = (coachs, n, de) => Array.from({ length: n }, (_, i) => jouerFaille(monde, de + i, i % 2 ? coachs : [...coachs].reverse(), { memes: true }).gagnant === (i % 2 ? 0 : 1)).filter(Boolean).length / n;
borne('un coach qui parle bat un cinq laissé à lui-même', duel(['serieux', null], 10, 500), 0.8, 1);
borne('un coach du Mondial bat un coach tranquille', duel(['mondial', 'tranquille'], 10, 600), 0.6, 1);

/* L'ADJOINT de l'écran (`idees`) : toucher sa première proposition vaut mieux que se taire ; et un ordre au dragon, avant qu'il arrive, y mène. */
{
  const suivi = M => { if (M.pas % 32 === 0 && M.gagnant === null) { const i = idees(M, 0)[0]; if (i) ordonner(M, 0, i.ordre, i.qui); } };
  borne('suivre son adjoint bat un cinq laissé à lui-même', Array.from({ length: 10 }, (_, i) => jouerFaille(monde, 800 + i, [null, null], { memes: true, suivre: suivi }).gagnant === 0).filter(Boolean).length / 10, 0.7, 1);
  let la = 0;
  jouerFaille(monde, 9, [null, null], { memes: true, max: 299, suivre: M => { const d = M.objectifs.dragon; if (M.t === 300 - RASSEMBLER) ordonner(M, 0, { quoi: 'objectif', objectif: 'dragon' }); if (M.t === 299) la = M.champs.filter(c => c.camp === 0 && Math.hypot(c.x - d.x, c.y - d.y) < 8).length; } });
  borne('envoyés au dragon avant qu\'il arrive, ils y sont', la, 3, 5);
}

/* UN ORDRE : son prix, son refus, et le joueur qui n'écoute plus. */
{
  const { split, profils } = monde.ctx.splits.get(monde.ids[8]), [A, B] = split.equipes.map(e => equipeReelle(split, e, profils)).filter(Boolean), pris = new Set();
  const M = creerFaille([A, B], { graine: 4, picks: [picksDe(A.cinq, pris), picksDe(B.cinq, pris)], classes: monde.ctx.classes });
  let n = 0;
  while (ordonner(M, 0, { quoi: 'aller', x: 50, y: 50 })) n++;
  exiger('la voix se paie, puis manque', n === VOIX.max / VOIX.equipe && M.cotes[0].voix < VOIX.equipe, `${n} ordres d'équipe`);
  for (let k = 0; k < 120; k++) avancer(M);
  exiger('l\'ordre est entendu', M.champs.slice(0, 5).filter(c => c.ordre || c.attente.length).length >= 4 && M.champs.slice(0, 5).some(c => c.ordre), M.champs.slice(0, 5).map(c => c.dit && c.dit.mot).join(' · '));
  const c = M.champs[2], x = M.champs[7];
  Object.assign(c, { x: 50, y: 50, pv: 0.1 * pvMax(M, c), ordre: { quoi: 'aller', x: 88, y: 12, finit: M.t + 60 } });
  Object.assign(x, { x: 58, y: 42, mort: null });
  const avant = Math.hypot(c.x - 7, c.y - 93);
  for (let k = 0; k < 8 && c.mort === null; k++) avancer(M);
  exiger('un joueur qui va mourir rentre, ordre ou pas', c.mort !== null || Math.hypot(c.x - 7, c.y - 93) < avant, c.dit ? `« ${c.dit.mot} »` : '');
}
informer('les parties jouées', '56, sans écran');
verdict('Sur la Faille, le mode coach');
