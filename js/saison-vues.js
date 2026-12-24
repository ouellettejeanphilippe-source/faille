/*
 * LES SCÈNES DE LA SAISON (docs/refonte-saison.md) : des fonctions (R, V) → HTML, tirées de l'état (js/saison.js) et de ce
 * que l'écran retient (`V` : l'onglet, le joueur tenu, la carte qu'on regarde). Rien ne se calcule ici qui changerait une
 * partie ; js/saison-jeu.js branche les gestes. Chaque scène rend { corps, actions }.
 *
 * Aucune cote : le niveau, les badges, de vraies stats.
 */
import { esc, pts, virgule, nomCourt } from './util.js';
import { ROLES, vignette, badge, coutHtml } from './fiche.js';
import { imageLP } from './images.js';
import { cleDe } from './gestion.js';
import { classement } from './sim.js';
import { horloge, serieDe, tableauClassement, calendrier, tableauSeries, tableauMeneurs } from './split.js';
import { laUne, nouvelles, autourDeLaLigue } from './soir.js';
import { nomDeRonde } from './tournoi.js';
import { PIECES, marcheDe, CASES_DU_BANC, PALIERS } from './pieces.js';
import { CARTES, INTENTIONS, ARRETS, BUDGET, intentionA, porteurDe } from './cartes.js';
import { HISTOIRES } from './histoires.js';
import { COACHS, REGLES, LIENS, liensDe, pouvoirsOuverts } from './rogue.js';
import { REGLE, EFFECTIF, competDe, adversaireDe, sorteDe, cinqDe, etatDeLaDemande, resteDe, masseDe, placesPour, signablesDe, mainDuMatch, appelsQuiRestent, aMonter, prixDeRelance, rangDuClub, qualifies, chanceContre, causesDesCartes } from './saison.js';

const rang = k => (k === 1 ? '1er' : `${k}e`);
const s = n => (n > 1 ? 's' : '');
const ETAPES = { depart: 'Le repêchage', printemps: 'Printemps', msi: 'Le MSI', ete: 'Été', mondial: 'Le Mondial' };
const MOIS = ['le début du printemps', 'la fin du printemps', 'le début de l\'été', 'la fin de l\'été'];
const SORTES = { rival: ['⚔️', 'Le rival'], elite: ['👑', 'L\'élite'], affiche: ['📌', 'Une affiche'], serie: ['🏆', 'Les séries'] };
const pips = (n, max, mot) => `<span class="pips" aria-label="${n} ${mot} sur ${max}">${Array.from({ length: max }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`;
const fraicheur = c => `<span class="frais${c.f <= 2 ? ' vide' : ''}">${pips(c.f, REGLE.fraicheur, 'de fraîcheur')}</span>`;
const editions = c => (c.ed ? ` <span class="ed-marque">${'✦'.repeat(c.ed)}</span>` : '');

/** Où en est l'année, en une ligne : pour le tableau indicateur et l'index des parties. */
export function ouOnEnEst(R) {
  if (R.etape === 'depart') return `${ETAPES.depart} · ${R.eff.length} / ${EFFECTIF}`;
  if (R.run.fin) return R.run.fin === 'gagnee' ? 'Champion du monde' : 'L\'année est finie';
  if (R.T) return `${ETAPES[R.etape]} · ${nomDeRonde(R.T, R.T.rondes.length - 1)}`;
  if (R.L.series) return `${ETAPES[R.etape]} · les séries`;
  return `${ETAPES[R.etape]} · ${Math.min(R.L.jour + 1, R.L.journees.length)} / ${R.L.journees.length}`;
}

/** Une demande du proprio, en mots. */
function motDeLaDemande(R, d) {
  const Q = R.quart;
  const rival = () => { const x = R.L.journees[Q.rival].find(y => y.a === 0 || y.b === 0); return R.L.equipes[x.a === 0 ? x.b : x.a].nom; };
  return { victoires: () => `Gagner ${d.cible} des ${REGLE.quart} parties`, rival: () => `Battre ton rival, ${rival()}`, place: () => `Finir le quart ${rang(d.cible)} ou mieux`,
    affiche: () => `Gagner ${d.cible} affiche${s(d.cible)}`, regle: () => `${d.cible} fois : ${REGLES[R.coach].mot}` }[d.cle]();
}
const demandes = (R, ds, fini = false) => `<ul class="demandes">${ds.map(d => {
  const x = fini ? d : etatDeLaDemande(R, d);
  const classe = x.ok ? 'tenue' : fini || !x.encore ? 'ratee' : '';
  return `<li class="demande ${classe}"><i>${x.ok ? '✓' : fini || !x.encore ? '✕' : '·'}</i><span>${esc(motDeLaDemande(R, d))}</span><b>${d.cle === 'place' ? rang(x.fait) : `${x.fait}/${d.cible}`}</b></li>`;
}).join('')}</ul>`;

/* ---- LES CHOIX : une pièce, une carte, un joueur ---- */
function tuilePiece(R, id, { geste = '', bas = '' } = {}) {
  const P = PIECES[id], x = marcheDe(id, R.eff);
  const suite = x.manque === null ? 'Au sommet' : `Encore ${x.manque} pour la marche ${x.m + 1}`;
  const corps = `<span class="tuile-ico">${P.ico}</span><span class="tuile-id"><b>${esc(P.nom)}</b><small>${esc(P.fait)}</small>
    <small class="tuile-badges">${P.badges.map(esc).join(' · ')}</small></span><span class="marches" aria-label="marche ${x.m} sur 3">${pips(x.m, 3, 'marche')}<small>${R.eff.length ? `${x.n} · ${suite}` : `Marches à ${P.seuils.join(', ')}`}</small></span>${bas}`;
  return geste ? `<li><button class="tuile" ${geste}>${corps}</button></li>` : `<li class="tuile fixe">${corps}</li>`;
}
/* La pièce qui sort d'un banc plein. */
const quiSort = (R, geste) => `<h3>Ton banc est plein : laquelle sort ?</h3><ul class="tuiles">${R.banc.map(id => tuilePiece(R, id, { geste: `${geste}="${id}"` })).join('')}</ul>`;

function tuileCarte(cle, { cinq = [], geste = '', refus = null, paquet = null } = {}) {
  const C = CARTES[cle], qui = porteurDe(cle, cinq);
  const corps = `<span class="mc-cout" aria-label="${C.cout} appel${s(C.cout)}">${C.cout}</span><span class="mc-ico">${C.ico}</span><b>${esc(C.nom)}</b><small>${esc(C.fait)}</small>
    <small class="mc-metier${qui ? ' porte' : ''}">${C.metier ? (qui ? `★ ${esc(nomCourt(qui))}` : `★ avec ${esc(C.metier)}`) : ''}</small>${C.contre ? `<small class="mc-contre">Contre ${INTENTIONS[C.contre][0]}</small>` : ''}${C.siDit && !refus ? `<small class="mc-si">${esc(C.siDit)}</small>` : ''}${refus ? `<small class="mc-refus">${esc(refus)}</small>` : ''}${paquet ? `<small class="mc-si">${paquet}</small>` : ''}`;
  return geste ? `<li><button class="mcarte" ${geste}${refus ? ' disabled' : ''}>${corps}</button></li>` : `<li class="mcarte">${corps}</li>`;
}

/* Les dix signés, en tête d'un choix de joueur : ce qui manque se voit. */
function effectifCourt(R) {
  return `<ul class="courte">${Object.entries(ROLES).map(([r, mot]) => {
    const xs = R.eff.filter(c => c.r === r);
    return `<li><small>${mot}</small>${[0, 1].map(k => `<span class="${xs[k] ? '' : 'vide'}">${xs[k] ? `${esc(nomCourt(xs[k].n))} <b>${xs[k].cout}</b>` : '—'}</span>`).join('')}</li>`;
  }).join('')}</ul>`;
}
const plafond = R => `<p class="sa-plafond"><b>${masseDe(R)}</b> sur ${R.plafond} points${R.mort ? ` · dont ${R.mort} de sorties` : ''} · reste <b>${resteDe(R)}</b></p>`;

/* Combien un joueur avance ton banc : ses badges que tes pièces comptent. */
const avance = (R, badges) => R.banc.filter(id => badges.some(b => PIECES[id].badges.includes(b.nom))).map(id => `${PIECES[id].ico} +${badges.reduce((t, b) => t + (PIECES[id].badges.includes(b.nom) ? PALIERS[b.palier] : 0), 0)}`).join(' ');

/* ---- LES SCÈNES DE LA FILE ---- */
const DE_PIECE = { depart: 'La façon de jouer de ton coach', rival: 'Le rival battu', elite: 'L\'élite battue', msi: 'Champion du MSI' };
const ANNONCES = {
  series: R => ['🏆', 'Les séries', `Tu finis ${rang(rangDuClub(R))}. Six équipes, au meilleur de cinq. Chaque partie est un gros match : tes cartes, tes appels, leur intention.`],
  titre: R => ['🏆', R.etape === 'printemps' ? 'Champion du printemps' : 'Champion de l\'été', R.etape === 'printemps' ? 'La finale t\'ouvre le MSI.' : 'Le titre d\'été t\'envoie au Mondial.'],
  finDeSplit(R) {
    const fin = R.run.passes[R.run.passes.length - 1], champion = R.L.equipes[R.L.series.champion].nom;
    if (R.etape === 'printemps') return ['🌷', 'Le printemps est fini', `${champion} prend le titre. Tu finis ${rang(fin.rang)} avec ${R.points[0]} point${s(R.points[0])} de l'année.`];
    return qualifies(R).includes(0) ? ['🎟️', 'Qualifié pour le Mondial', `${champion} prend le titre d'été ; tes ${R.points[0]} points de l'année t'envoient au Mondial.`]
      : ['🧳', 'Pas de Mondial', `${champion} prend le titre d'été. Il te fallait un des deux meilleurs totaux de l'année ; tu en as ${R.points[0]}.`];
  },
  msi: R => ['🌍', 'Le MSI', `Huit équipes, les finalistes de partout, au meilleur de cinq. Le gagner paie ${REGLE.jetons.msi} jetons et une pièce de banc. Le perdre ne coûte rien.`],
  titreMsi: () => ['🌍', 'Champion du MSI', 'Le trophée voyage avec toi. L\'été commence.'],
  finDuMsi: R => ['🌍', 'Le MSI est fini', `${R.T.equipes[R.T.champion].nom} l'emporte. L'été commence.`],
  mondial: () => ['🌐', 'Le Mondial', 'Seize équipes. La ronde suisse d\'abord : trois victoires qualifient, trois défaites éliminent. Puis quarts, demie, finale au meilleur de cinq.'],
};
const FILE = {
  piece(R, V, x) {
    const plein = R.banc.length >= CASES_DU_BANC;
    if (plein && V.tenu) return { corps: `${quiSort(R, 'data-sa-sort')}`, actions: '<button data-sa-lacher>Choisir une autre pièce</button>' };
    return { corps: `<h2 class="sa-titre">${DE_PIECE[x.pourquoi]}</h2><p class="sous">${x.pourquoi === 'depart' ? `Pièce ${x.k + 1} de ton banc. Elle compte les badges des joueurs que tu vas signer : choisis pour qui tu veux bâtir.` : 'Une pièce de plus pour ton banc.'}</p>
      <ul class="tuiles">${x.choix.map(id => tuilePiece(R, id, { geste: `data-sa-piece="${id}"` })).join('')}</ul>${R.banc.length ? `<h3>Ton banc</h3><ul class="tuiles">${R.banc.map(id => tuilePiece(R, id)).join('')}</ul>` : ''}`,
    actions: x.pourquoi === 'depart' ? '' : `<button data-sa-piece="">Passer · +${REGLE.jetons.passer} 🪙</button>` };
  },
  classeur: (R, V) => ({ corps: `<h2 class="sa-titre">Ton classeur</h2><p class="sous">Six joueurs t'attendent : un par rôle, et un de plus. ${R.col.length ? 'Ils sortent de ta collection quand elle peut les fournir.' : 'Ta collection est vide : ce sont des bouche-trous. Les prochains classeurs sortiront de tes cartes.'}</p>
    <h3>Ton banc</h3><ul class="tuiles">${R.banc.map(id => tuilePiece(R, id)).join('')}</ul>`, actions: `<button class="go" data-sa-classeur${V.ouvre ? ' disabled' : ''}>Ouvrir ton classeur</button>` }),
  vestiaire(R, V, x) {
    const { split, equipe, profils } = V.vestiaire(x.v);
    const ok = signablesDe(R, V.ctx, x);
    const lignes = equipe.joueurs.map(j => {
      const p = profils.joueurs.get(j), y = ok.find(z => z.ref.n === j.n && z.r === j.r);
      const non = y ? null : R.eff.filter(c => c.r === j.r).length >= 2 ? 'Comblé' : R.eff.some(c => c.n === j.n) ? 'Déjà là' : 'Trop cher';
      const cle = cleDe({ ...x.v, n: j.n, r: j.r }), a = avance(R, p.badges);
      return `<li class="joueur${non ? ' pris' : ''}" data-sa-carte="${esc(cle)}" tabindex="0">${vignette(j)}<span class="joueur-id"><b>${esc(j.n)}</b><small>${ROLES[j.r]} · ${esc(p.niveau)}${a ? ` · ${a}` : ''}</small><span>${p.badges.map(badge).join('')}</span></span>${coutHtml(p.cout)}
        <button class="signer" data-sa-signer="${esc(j.n)}|${j.r}"${non ? ' disabled' : ''}>${non || 'Signer'}</button></li>`;
    }).join('');
    return { corps: `<div class="bandeau">${equipe.logo ? `<img src="${imageLP(equipe.logo)}" alt="">` : ''}<span class="bandeau-id"><small>Tour ${x.k + 1} · ${esc(split.nom)}</small><h2>${esc(equipe.nom)}</h2></span></div>
      ${plafond(R)}<ul class="liste-joueurs">${lignes}</ul><h3>Tes signés</h3>${effectifCourt(R)}`,
    actions: `<button data-sa-relancer${R.relances ? '' : ' disabled'}>Autre vestiaire <span class="compte">${R.relances}</span></button>` };
  },
  offre(R, V, x) {
    if (V.tenu) {
      const c = V.contrat(V.tenu), places = placesPour(R, c);
      return { corps: `<h2 class="sa-titre">${esc(nomCourt(c.n))} prend la place de…</h2><p class="sous">Il coûte ${pts(c.cout)}. Celui qui part laisse la moitié de son coût au plafond.</p>${plafond(R)}
        <ul class="liste-joueurs">${R.eff.filter(y => y.r === c.r).map(y => {
    const p = places.find(z => z.sort === cleDe(y.ref));
    return `<li class="joueur">${vignette(y)}<span class="joueur-id"><b>${esc(y.n)}${editions(y)}</b><small>${esc(y.niveau)} ${p ? ` · il restera ${p.reste} au plafond` : ''}</small><span>${y.badges.map(badge).join('')}</span></span>${coutHtml(y.cout)}<button class="signer" data-sa-prendre="${esc(cleDe(y.ref))}"${p ? '' : ' disabled'}>${p ? 'Remplacer' : 'Trop cher'}</button></li>`;
  }).join('')}${places.some(p => p.sort === null) ? '<li class="joueur"><span class="joueur-id"><b>Une place vide</b></span><button class="signer" data-sa-prendre="">Signer</button></li>' : ''}</ul>`, actions: '<button data-sa-lacher>Revoir les trois</button>' };
    }
    const cartes = x.refs.map(ref => {
      const c = V.contrat(cleDe(ref)), n = placesPour(R, c).length, eux = x.eux && ref.id === x.eux.id && ref.e === x.eux.e, a = avance(R, V.badges(ref));
      return `<li class="loto-carte">${V.carteDe(ref)}<b>${esc(nomCourt(ref.n))}</b><small>${ROLES[ref.r]} · ${esc(c.niveau)}</small><span class="offre-badges">${V.badges(ref).map(badge).join('')}</span><small class="offre-mot">${eux ? 'Du vestiaire battu ' : ''}${a}</small><button class="signer" data-sa-tenir="${esc(cleDe(ref))}"${n ? '' : ' disabled'}>${n ? `Prendre · ${pts(c.cout)}` : 'Trop cher'}</button></li>`;
    }).join('');
    return { corps: `<h2 class="sa-titre">${x.pochette ? 'La pochette' : 'Trois joueurs t\'écoutent'}</h2>${plafond(R)}<ul class="loto bande-cartes">${cartes}</ul>`,
      actions: `<button data-sa-relancer${R.jetons >= prixDeRelance(x) ? '' : ' disabled'}>Trois autres · ${prixDeRelance(x)} 🪙</button><button data-sa-personne>Personne${x.pochette ? '' : ` · +${REGLE.jetons.passer} 🪙`}</button>` };
  },
  carte: (R, V, x) => ({ corps: `<h2 class="sa-titre">Une carte pour ton paquet</h2><p class="sous">Elle se pige dans tes gros matchs. ★ : elle pèse moitié plus quand un joueur du cinq porte ce badge.</p><ul class="mcartes">${x.choix.map(id => tuileCarte(id, { cinq: R.eff, geste: `data-sa-carte-prise="${id}"` })).join('')}</ul>`, actions: `<button data-sa-carte-prise="">Aucune · +${REGLE.jetons.passer} 🪙</button>` }),
  histoire(R, V, x) {
    const H = HISTOIRES[x.id], lui = R.eff.find(c => cleDe(c.ref) === x.cle);
    return { corps: `<article class="histoire"><header><span class="histoire-ico">${H.ico}</span><span><small>${esc(H.qui)}</small><h2 class="sa-titre">${esc(H.titre)}</h2></span></header><p>${esc(H.texte(nomCourt(lui ? lui.n : x.cle.split('|')[2])))}</p></article>
      <ul class="tuiles">${H.choix.map(([mot, fait, f], k) => `<li><button class="tuile reponse" data-sa-reponse="${k}"${-(f.jetons || 0) > R.jetons ? ' disabled' : ''}><b>${esc(mot)}</b><small>${esc(fait)}</small></button></li>`).join('')}</ul>`, actions: '' };
  },
  quart(R) {
    const Q = R.quart, eq = j => { const y = R.L.journees[j].find(z => z.a === 0 || z.b === 0); return R.L.equipes[y.a === 0 ? y.b : y.a]; };
    return { corps: `<h2 class="sa-titre">Quart ${Q.n + 1} : ${MOIS[Q.n]}</h2><p class="sous">${REGLE.quart} parties, trois demandes du proprio. ${R.premiere ? 'C\'est ta première année : une seule tenue suffit.' : 'Deux tenues sur trois, sinon il t\'en coûte un cœur.'}</p>
      ${demandes(R, Q.demandes)}
      <ul class="tuiles"><li class="tuile fixe"><span class="tuile-ico">⚔️</span><span class="tuile-id"><b>${esc(eq(Q.rival).nom)}</b><small>Ton rival, à la partie ${Q.rival + 1}. Le battre donne une pièce de banc et ${REGLE.jetons.rival} jetons.</small></span></li>
      ${Q.elite !== null ? `<li class="tuile fixe"><span class="tuile-ico">👑</span><span class="tuile-id"><b>${esc(eq(Q.elite).nom)}</b><small>L'élite, à la partie ${Q.elite + 1}. Si tu y mets l'enjeu : une pièce et ${Q.prime} jetons, ou ${Math.round(Q.prime / 2)} jetons perdus et un cinq vidé.</small></span></li>` : ''}
      <li class="tuile fixe"><span class="tuile-ico">📌</span><span class="tuile-id"><b>${REGLE.affiches + R.fx.affiche} affiches à poser</b><small>Sur les soirs de ton choix : chacune fait un gros match, et le gagner t'offre un joueur.</small></span></li></ul>`, actions: '<button class="go" data-sa-lu>On y va</button>' };
  },
  bilan(R, V, x) {
    return { corps: `<h2 class="sa-titre">${x.perd ? 'Le proprio n\'est pas content' : 'Le proprio est content'}</h2><p class="sous">${x.tenues} demande${s(x.tenues)} tenue${s(x.tenues)} sur trois.${x.perd ? ` Un cœur de moins : il en reste ${R.coeurs}.` : ` +${REGLE.jetons.demande * x.tenues} 🪙.`}</p>${demandes(R, x.demandes, true)}
      <h3>Le classement</h3>${tableauClassement(R.L)}`, actions: '<button class="go" data-sa-lu>Continuer</button>' };
  },
  annonce(R, V, x) {
    const [ico, titre, mot] = ANNONCES[x.id](R);
    return { corps: `<article class="annonce"><span>${ico}</span><h2 class="sa-titre">${esc(titre)}</h2><p>${esc(mot)}</p></article>${['titre', 'finDeSplit'].includes(x.id) ? tableauPoints(R) : ''}`, actions: '<button class="go" data-sa-lu>Continuer</button>' };
  },
  marche(R, V, x) {
    const P = REGLE.prix, fait = q => x.achats.includes(q);
    if (V.tenu && R.banc.length >= CASES_DU_BANC) return { corps: quiSort(R, 'data-sa-sort'), actions: '<button data-sa-lacher>Revenir au marché</button>' };
    const bloc = (q, titre, prix, corps) => `<h3>${titre} · ${prix} 🪙${fait(q) ? ' · fait' : ''}</h3>${fait(q) ? '' : corps}`;
    const cher = p => (R.jetons < p ? ' disabled' : '');
    return { corps: `<h2 class="sa-titre">Le marché du quart</h2><p class="sous">Un achat de chaque sorte. Tu as <b>${R.jetons}</b> jetons.</p>
      ${bloc('piece', 'Une pièce de banc', P.piece, `<ul class="tuiles">${x.piece.map(id => tuilePiece(R, id, { geste: `data-sa-piece="${id}"${cher(P.piece)}` })).join('')}</ul>`)}
      ${bloc('monter', 'Monter une carte d\'une édition', P.monter, `<p class="sous">Il joue mieux, et chacun de ses badges compte un de plus à ton banc.</p><ul class="montes">${[...aMonter(R)].sort((a, b) => b.cout - a.cout).map(c => `<li><button data-sa-monter="${esc(cleDe(c.ref))}"${cher(P.monter)}>${esc(nomCourt(c.n))}${editions(c)}<small>${ROLES[c.r]}</small></button></li>`).join('')}</ul>`)}
      ${bloc('carte', 'Une carte de match', P.carte, `<ul class="mcartes">${x.carte.map(id => tuileCarte(id, { cinq: R.eff, geste: `data-sa-carte-prise="${id}"${cher(P.carte)}` })).join('')}</ul>`)}
      ${bloc('retirer', 'Retirer une carte de ton paquet', P.carte, `<ul class="montes">${[...new Set(R.paquet)].map(id => `<li><button data-sa-retirer="${id}"${cher(P.carte)}>${CARTES[id].ico} ${esc(CARTES[id].nom)}</button></li>`).join('')}</ul>`)}`,
    actions: '<button class="go" data-sa-fermer>Fermer le marché</button>' };
  },
};
/** La scène en tête de la file. */
export const sceneDeLaFile = (R, V) => FILE[R.file[0].quoi](R, V, R.file[0]);

/* ---- CE SOIR ---- */
const code = nom => nom.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).map((m, _, t) => (t.length > 1 ? m[0] : m.slice(0, 3))).join('').slice(0, 3).toUpperCase();
/* Les neuf soirs du quart ; un soir libre se touche pour y poser une affiche. */
function leQuart(R) {
  const L = R.L, Q = R.quart, n = REGLE.affiches + R.fx.affiche;
  const cases = Array.from({ length: REGLE.quart }, (_, k) => {
    const j = Q.debut + k, x = L.journees[j].find(y => y.a === 0 || y.b === 0), adv = L.equipes[x.a === 0 ? x.b : x.a], joue = x.gagnant !== null;
    const sorte = j === Q.rival ? 'rival' : j === Q.elite ? 'elite' : Q.affiches.includes(j) ? 'affiche' : null;
    const fixe = joue || sorte === 'rival' || sorte === 'elite' || (!sorte && Q.affiches.length >= n);
    const classe = `soir${j === L.jour ? ' ici' : ''}${joue ? (x.gagnant === 0 ? ' gagne' : ' perdu') : ''}`;
    return `<li><button class="${classe}" data-sa-affiche="${j}"${fixe ? ' disabled' : ''} title="${esc(adv.nom)}"><small>${sorte ? SORTES[sorte][0] : j + 1}</small><b>${esc(code(adv.nom))}</b><i>${joue ? (x.gagnant === 0 ? 'V' : 'D') : rang(classement(L).findIndex(l => L.equipes[l.i] === adv) + 1)}</i></button></li>`;
  }).join('');
  const reste = n - Q.affiches.length;
  return `<h3>Le quart${reste ? ` · ${reste} affiche${s(reste)} 📌 à poser` : ''}</h3><ol class="quart">${cases}</ol>`;
}
/* Ton cinq de ce soir : toucher un joueur fait entrer l'autre de son rôle. */
function leCinq(R) {
  const cinq = cinqDe(R);
  return `<h3>Ton cinq</h3><ul class="cinq-soir">${Object.entries(ROLES).map(([r, mot]) => {
    const c = cinq[r], autre = R.eff.find(y => y.r === r && y !== c);
    return `<li><button data-sa-aligner="${autre ? esc(cleDe(autre.ref)) : ''}"${autre ? '' : ' disabled'}>${vignette(c)}<span class="qui"><b>${esc(nomCourt(c.n))}${editions(c)}</b><small>${mot} · ${esc(c.niveau)}</small></span>${fraicheur(c)}${autre ? `<span class="releve"><small>Relève</small>${esc(nomCourt(autre.n))}${fraicheur(autre)}</span>` : ''}</button></li>`;
  }).join('')}</ul>`;
}
const chanceEnMots = p => (p > 0.72 ? 'Tu es largement favori' : p > 0.57 ? 'Tu es favori' : p > 0.43 ? 'Tout peut arriver' : p > 0.28 ? 'Ils sont favoris' : 'Personne ne te donne gagnant');

/* Ce que tes cartes ont changé au dernier gros match : la même partie, rejouée sans elles. */
function lesCauses(D) {
  const x = (D.causes ??= causesDesCartes(D));
  if (!x) return '';
  const mots = x.decisives.map(id => `<li>${CARTES[id].ico} <b>${esc(CARTES[id].nom)}</b> ${D.gagne ? 'a fait la différence : sans elle, tu perdais' : 't\'a coûté la partie : sans elle, tu gagnais'}.</li>`).join('');
  const tout = x.sans === D.gagne ? `Sans tes cartes, tu ${D.gagne ? 'gagnais' : 'perdais'} quand même.` : D.gagne ? 'Sans tes cartes, tu perdais.' : 'Sans tes cartes, tu gagnais.';
  return `<div class="causes"><p>${tout}</p>${mots ? `<ul>${mots}</ul>` : ''}</div>`;
}

/** CE SOIR : la partie qui vient, le quart et ses demandes, ton cinq, hier. */
export function vueSoir(R) {
  const { eq, s: serie, nous } = adversaireDe(R), sorte = sorteDe(R), L = R.L, Q = R.quart, C = competDe(R);
  const saison = !R.T && !L.series, elite = saison && L.jour === Q.elite;
  const moi = saison || !R.T ? classement(L).find(l => l.i === 0) : null, lui = saison || !R.T ? classement(L).find(l => L.equipes[l.i] === eq) : null;
  const quand = R.T ? `${nomDeRonde(R.T, R.T.rondes.length - 1)} · partie ${serie.parties.length + 1} de ${serie.bo}` : L.series ? `Les séries · partie ${serie.parties.length + 1} de ${serie.bo}` : `Partie ${L.jour + 1}`;
  const D = R.dernier, une = saison && L.jour ? laUne(L) : null;
  const hier = D && D.ou === R.etape && serieDe(C, D.cle) ? D : null;
  return { corps: `${hier ? `<div class="hier-ligne ${hier.gagne ? 'bon' : 'mauvais'}"><span><b>${hier.gagne ? 'Victoire' : 'Défaite'}</b> contre ${esc(hier.adv)} · ${hier.gain >= 0 ? '+' : '−'}${Math.abs(hier.gain)} 🪙${hier.regle ? ` · ${COACHS[R.coach].ico}` : ''}${une ? `<small>${esc(une.titre)} : ${esc(une.fait)}</small>` : ''}</span><button class="mini" data-sommaire="${hier.cle}|${hier.k}">Sommaire</button><button class="mini" data-direct="${hier.cle}|${hier.k}" aria-label="Regarder">▶</button></div>${lesCauses(hier)}` : ''}
    <div class="affiche${sorte ? ` grosse sorte-${sorte}` : ''}"><div class="affiche-equipe aff-toi"><small>${nous ? 'Rouge' : 'Bleu'}</small><b>${esc(R.club.nom)}</b><small>${serie.bo > 1 ? `${serie.v[nous]} victoire${s(serie.v[nous])}` : moi ? `${rang(rangDuClub(R))} · ${moi.v}-${moi.d}` : R.T.fiches[0].join('-')}</small></div>
      <span class="affiche-contre">${sorte ? SORTES[sorte][0] : 'contre'}</span>
      <div class="affiche-equipe"><small>${esc(eq.split || '')}</small><b>${esc(eq.nom)}</b><small>${serie.bo > 1 ? `${serie.v[1 - nous]} victoire${s(serie.v[1 - nous])}` : lui ? `${rang(classement(L).findIndex(l => l.i === lui.i) + 1)} · ${lui.v}-${lui.d}` : ''}</small></div></div>
    <p class="affiche-mot">${quand} · ${chanceEnMots(chanceContre(R, eq.force))}</p>
    ${elite ? `<button class="enjeu${Q.enjeu ? ' on' : ''}" data-sa-enjeu><b>${Q.enjeu ? '👑 L\'enjeu est mis' : '👑 Mettre l\'enjeu'}</b><small>Gagner : une pièce, ${Q.prime} 🪙, un joueur. Perdre : ${Math.round(Q.prime / 2)} 🪙 et deux crans de fraîcheur.</small></button>` : ''}
    ${saison ? `${leQuart(R)}<h3>Le proprio ${'❤️'.repeat(R.coeurs)}</h3>${demandes(R, Q.demandes)}` : ''}
    ${leCinq(R)}`,
  actions: `<button class="go" data-sa-jouer>${sorte ? `Jouer ${sorte === 'serie' ? `la partie ${serie.parties.length + 1}` : 'le gros match'}` : 'Jouer la partie'}</button><button data-sa-repechage>Repêchage</button>${saison && !sorte ? '<button data-sa-saut>Au prochain gros match</button>' : ''}` };
}

/* ---- LE MATCH À CARTES ---- */
/** Un arrêt : le pointage, la Faille telle qu'elle est, leur intention, ta main et tes appels. */
export function vueMatch(R, carteFaille) {
  const M = R.match, { eq } = adversaireDe(R), t = ARRETS[M.k], E = M.etat, cinq = M.contexte.cinq;
  const id = intentionA(M.contexte.graine, M.k, M.contexte.identite), [ico, mot] = INTENTIONS[id];
  const jouees = M.tours[M.k], contree = jouees.some(x => CARTES[x].contre === id);
  const compte = (quoi, camp) => M.f.fil.filter(x => x.quoi === quoi && x.t <= t && x.camp === camp).length;
  const reste = appelsQuiRestent(M), nous = M.camp;
  const ligne = (nom, camp) => `<li class="score-camp ${camp ? 'rouge' : 'bleu'}"><b>${esc(nom)}</b><span class="score-k">${compte('elim', camp)}</span><small>${compte('tour', camp)} 🏰 ${compte('dragon', camp)} 🐉 ${compte('nashor', camp)} 🟣</small></li>`;
  const avanceMot = Math.abs(E.avance) < 200 ? 'Or égal' : `${E.avance > 0 ? 'Tu mènes' : 'Ils mènent'} de ${virgule(Math.abs(E.avance) / 1000)} k d'or`;
  const lignes = [[0, nous === 0 ? R.club.nom : eq.nom], [1, nous === 1 ? R.club.nom : eq.nom]];
  return { corps: `<ul class="score">${lignes.map(([k, n]) => ligne(n, k)).join('')}</ul>
    <p class="match-ou"><b>${t ? horloge(t) : 'L\'ouverture'}</b> · ${t ? avanceMot : 'Arrêt 1 de 4'}</p>
    ${t ? `<div class="match-carte">${carteFaille}</div>` : ''}
    <p class="intention${contree ? ' contree' : ''}"><span>${ico}</span><b>${esc(mot)}</b><small>${contree ? 'Contré : il en reste le quart' : 'Une carte qui porte cette marque la contre'}</small></p>
    ${jouees.length ? `<p class="jouees">Joué : ${jouees.map(x => `${CARTES[x].ico} ${esc(CARTES[x].nom)}`).join(' · ')}</p>` : ''}
    <h3 class="appels-tete">Ta main <span class="appels">${pips(reste, BUDGET[M.k], 'appels')} ${reste} appel${s(reste)}</span></h3>
    <ul class="mcartes main">${mainDuMatch(M).map(x => tuileCarte(x.cle, { cinq, refus: x.refus, geste: `data-sa-appel="${x.cle}"` })).join('') || '<li class="sous">Ta main est vide.</li>'}</ul>`,
  actions: `<button class="go" data-sa-reprendre>▶ ${M.k < 3 ? `Jouer jusqu'à ${ARRETS[M.k + 1]} minutes` : 'Jouer jusqu\'au bout'}</button><button data-sa-laisser>Laisser finir</button>` };
}

/* ---- L'ÉQUIPE ---- */
export function vueEquipe(R, sous) {
  if (sous === 'banc') {
    const co = COACHS[R.coach], ouverts = pouvoirsOuverts(R.coach, R.quart ? R.quart.n : 0);
    return `<h3>Ton banc · ${R.banc.length} sur ${CASES_DU_BANC}</h3><ul class="tuiles">${R.banc.map(id => tuilePiece(R, id)).join('')}</ul>
      <h3>${co.ico} ${esc(co.nom)}</h3><p class="sous">Sa règle : ${REGLES[R.coach].mot}. Chaque fois, ${REGLE.jetons.regle} 🪙.</p>
      <ul class="coach-pouvoirs">${co.pouvoirs.map(x => `<li class="${ouverts.includes(x) ? 'ouvert' : ''}"><b>${esc(x.nom)}</b> ${ouverts.includes(x) ? esc(x.condition) : 'plus tard dans l\'année'}</li>`).join('')}</ul>`;
  }
  if (sous === 'cartes') {
    const n = id => R.paquet.filter(x => x === id).length;
    return `<h3>Ton paquet · ${R.paquet.length} cartes</h3><ul class="mcartes">${[...new Set(R.paquet)].sort((a, b) => CARTES[a].cout - CARTES[b].cout).map(id => tuileCarte(id, { cinq: R.eff, paquet: `${n(id) > 1 ? `×${n(id)} · ` : ''}${CARTES[id].arrets.map(k => (ARRETS[k] ? `${ARRETS[k]} min` : 'ouverture')).join(', ')}` })).join('')}</ul>`;
  }
  const liens = liensDe(cinqDe(R)), cinq = Object.values(cinqDe(R)), offert = R.quart && !R.quart.pochette;
  return `${plafond(R)}<ul class="liste-joueurs">${Object.keys(ROLES).flatMap(r => R.eff.filter(c => c.r === r)).map(c => `<li class="joueur" data-sa-carte="${esc(cleDe(c.ref))}" tabindex="0">${vignette(c)}<span class="joueur-id"><b>${esc(c.n)}${editions(c)}</b><small>${ROLES[c.r]} · ${esc(c.niveau)} · ${c.pj} partie${s(c.pj)}${cinq.includes(c) ? ' · ce soir' : ''}</small><span>${c.badges.map(badge).join('')}</span></span>${fraicheur(c)}${coutHtml(c.cout)}</li>`).join('')}</ul>
    ${liens.length ? `<h3>Ils ont joué ensemble pour vrai</h3><ul class="liens">${liens.map(id => `<li class="actif"><b>${LIENS[id][0]} ${esc(LIENS[id][1])}</b></li>`).join('')}</ul>` : ''}
    ${offert ? `<button class="enjeu" data-sa-pochette${R.jetons >= REGLE.prix.pochette ? '' : ' disabled'}><b>🎴 Une pochette · ${REGLE.prix.pochette} 🪙</b><small>Trois joueurs, tu en signes un. Une par quart.</small></button>` : ''}`;
}

/* ---- LA LIGUE ---- */
function tableauPoints(R) {
  const q = R.etape === 'ete' && R.L.series && R.L.series.champion !== null ? qualifies(R) : null;
  return `<h3>Les points de l'année</h3><ol class="classement">${R.points.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([p, i], k) => `<li class="${i === 0 ? 'toi' : ''}"><span class="rang">${k + 1}</span><span class="equipe"><b>${esc(R.L.equipes[i].nom)}</b>${q && q.includes(i) ? ' <small>au Mondial</small>' : ''}</span><span class="fiche">${p}</span></li>`).join('')}</ol>
    <p class="sous">Le champion d'été va au Mondial, avec les deux meilleurs totaux de l'année. L'été compte double.</p>`;
}
function tableauTournoi(T) {
  const nom = i => `<span class="equipe${i === 0 ? ' toi' : ''}"><b>${esc(T.equipes[i].nom)}</b>${T.equipes[i].split ? ` <small>${esc(T.equipes[i].split)}</small>` : ''}</span>`;
  return T.rondes.map((r, k) => `<h3>${nomDeRonde(T, k)}</h3><ul class="series">${r.map(x => `<li class="serie${x.a === 0 || x.b === 0 ? ' toi' : ''}"${x.gagnant !== null ? ` data-serie="${x.cle}" tabindex="0"` : ''}>${nom(x.a)}<span class="pointage">${x.parties.length ? `${x.v[0]}-${x.v[1]}` : 'contre'}</span>${nom(x.b)}</li>`).join('')}</ul>`).reverse().join('');
}
export function vueLigue(R, sous) {
  if (sous === 'tournoi' && R.T) return tableauTournoi(R.T);
  const L = R.L;
  if (sous === 'points') return tableauPoints(R);
  if (sous === 'series' && L.series) return tableauSeries(L);
  if (sous === 'calendrier') return calendrier(L);
  if (sous === 'meneurs') return tableauMeneurs(L);
  const autour = autourDeLaLigue(L), nv = nouvelles(L);
  return `${tableauClassement(L)}${nv.length ? `<h3>Ton vestiaire</h3><ul class="autour">${nv.map(x => `<li>${x.feu ? '🔥' : '🧊'} <b>${esc(nomCourt(x.n))}</b> : ${esc(x.mot)}.</li>`).join('')}</ul>` : ''}${autour.length ? `<h3>Autour de la ligue</h3><ul class="autour">${autour.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}`;
}

/* ---- LA FIN ---- */
export function vueFin(R, medailles) {
  const gagnee = R.run.fin === 'gagnee', conge = R.coeurs <= 0;
  const etapes = R.run.passes.map(p => `<li class="trophee"><span class="jeu-ico">${p.champion ? '🏆' : '·'}</span><span class="jeu-id"><b>${ETAPES[p.etape]} · ${p.champion ? 'champion' : p.rang ? rang(p.rang) : 'éliminé'}</b><small>${p.fiche[0]}-${p.fiche[1]}${p.rondes ? ` · ${p.rondes} série${s(p.rondes)} gagnée${s(p.rondes)}` : ''}${p.trophees.length ? ` · ${p.trophees.map(t => esc(t.n)).join(', ')} décoré${s(p.trophees.length)}` : ''}</small></span></li>`).join('');
  const cl = [...R.eff].sort((a, b) => b.pj - a.pj).slice(0, 5);
  return { corps: `<article class="annonce"><span>${gagnee ? '🌐' : conge ? '📦' : '🧳'}</span><h2 class="sa-titre">${gagnee ? 'Champion du monde' : conge ? 'Congédié' : 'L\'année est finie'}</h2>
    <p>${gagnee ? `${esc(R.club.nom)} gagne le Mondial, et le monde entier apprend ton nom.` : conge ? 'Le proprio a perdu patience. Ta collection et tes médailles te restent.' : R.etape === 'mondial' ? `${esc(R.T.equipes[R.T.champion].nom)} gagne le Mondial.` : 'Le Mondial se jouera sans toi.'}</p></article>
    <p class="medailles-run">🏅 ${medailles} médaille${s(medailles)}</p><ul class="trophees">${etapes}</ul>
    <h3>Ceux qui ont le plus joué</h3><ul class="liste-joueurs">${cl.map(c => `<li class="joueur" data-sa-carte="${esc(cleDe(c.ref))}" tabindex="0">${vignette(c)}<span class="joueur-id"><b>${esc(c.n)}${editions(c)}</b><small>${ROLES[c.r]} · ${c.pj} parties</small></span></li>`).join('')}</ul>`,
  actions: '<button class="go" data-sa-nouvelle>Une autre année</button><button data-sa-titre>Au titre</button>' };
}
