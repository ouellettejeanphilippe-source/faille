/*
 * LES RÈGLES, en une page (le manuel de Cap 82-0). Chaque chiffre vient de la
 * constante que le jeu joue : changer une règle change sa page.
 */
import { esc } from './util.js';
import { PLAFOND, TARIFS } from './cotes.js';
import { RELANCES } from './gestion.js';
import { REGLE, EFFECTIF } from './saison.js';
import { PIECES, CASES_DU_BANC, PALIERS } from './pieces.js';
import { ARRETS, BUDGET, MAIN_DEPART, PIGE, MAIN_MAX, INTENTIONS } from './cartes.js';
import { COACHS, REGLES } from './rogue.js';
import { BANS } from './repechage.js';
import { MEDAILLES, RANGS, DEBLOCAGES, EDITIONS, EXIGENCES, PRIME_EXIGENCE, MODES } from './meta.js';
import { TROPHEES, GALONS } from './palmares.js';
import { SERIES, TIRAGE_HOLO } from './fiche.js';

const liste = items => `<ul class="regles-liste">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;

/** La page des règles. */
export function ecranRegles() {
  const J = REGLE.jetons, P = REGLE.prix;
  return `<h2>Les règles</h2>
    <h3>Les deux modes</h3>
    ${liste(Object.values(MODES).map(x => `<b>${esc(x.nom)}</b> : ${esc(x.mot)}`))}
    <h3>L'année</h3>
    ${liste([
    'Dix équipes, deux splits de dix-huit parties. Les six premiers vont en séries, au meilleur de cinq.',
    'Le printemps : ses deux finalistes vont au MSI, huit équipes au meilleur de cinq. Le perdre ne finit rien.',
    'L\'été compte double aux points de l\'année. Le champion d\'été et les deux meilleurs totaux vont au Mondial.',
    'Le Mondial : seize équipes, une ronde suisse (trois victoires qualifient, trois défaites éliminent), puis quarts, demies et finale au meilleur de cinq. Le gagner gagne l\'année.',
  ])}
    <h3>Le proprio et ses cœurs</h3>
    ${liste([
    `Chaque split a deux quarts de ${REGLE.quart} parties ; à chacun, trois demandes. Moins de deux tenues : un ❤️ de moins. À zéro, tu es congédié.`,
    `Tu pars avec ${REGLE.coeurs} ❤️. Ta première année : ${REGLE.coeursPremiere} ❤️, et une demande tenue suffit.`,
    `Le rival : dans les quatre derniers soirs du quart. Le battre donne une pièce, un joueur et ${J.rival} jetons.`,
    'L\'élite, dès le deuxième quart : mets-y l\'enjeu, ou joue-la comme un soir ordinaire.',
    `Les affiches : ${REGLE.affiches} par quart, sur les soirs que tu choisis. Gagnée, elle donne ${J.affiche} jetons et un joueur parmi trois.`,
  ])}
    <h3>Tes ${EFFECTIF} signés et le plafond</h3>
    ${liste([
    `Deux joueurs par rôle, sous ${REGLE.plafond} points : ${TARIFS.map(([n, c]) => `${esc(n)} ${c}`).join(' · ')}. Une sortie laisse la moitié de son coût au plafond, arrondie en bas.`,
    `La fraîcheur : ${REGLE.fraicheur} crans. Jouer en coûte un, se reposer en rend deux ; en séries, une partie sur deux. Un joueur vidé joue moins bien.`,
    'Une édition ✦ fait mieux jouer un joueur, et chacun de ses badges compte un de plus à ton banc.',
  ])}
    <h3>Le banc de ton coach</h3>
    ${liste([
    `${CASES_DU_BANC} places. Une pièce compte les badges de tes signés (${Object.entries(PALIERS).map(([n, k]) => `${n} ${k}`).join(', ')}) et monte trois marches.`,
    ...Object.values(PIECES).map(x => `${x.ico} <b>${esc(x.nom)}</b> (${x.badges.map(esc).join(', ')} ; ${x.seuils.join(', ')}) : ${esc(x.fait.toLowerCase())}.`),
    ...Object.entries(COACHS).map(([id, co]) => `${co.ico} <b>${esc(co.nom)}</b> paie ${J.regle} jetons chaque fois que tu réussis à ${esc(REGLES[id].mot)}. Ses pouvoirs : ${co.pouvoirs.map(x => esc(x.nom)).join(', ')}.`),
  ])}
    <h3>Le match à cartes</h3>
    ${liste([
    `Un gros match (le rival, l'élite jouée avec son enjeu, une affiche, chaque partie de séries ou de tournoi) s'arrête à l'ouverture, puis à ${ARRETS.slice(1).join(', ')} minutes.`,
    `À chaque arrêt, ${BUDGET.join(', ')} appels à dépenser. Ta main part à ${MAIN_DEPART} cartes, en pige ${PIGE} à chaque arrêt, en tient ${MAIN_MAX}.`,
    'Une carte joue à partir de cette minute-là. ★ : elle pèse moitié plus quand un joueur du cinq porte son badge.',
    `L'adversaire annonce ce qu'il prépare : ${Object.values(INTENTIONS).map(x => `${x[0]} ${esc(x[1].toLowerCase())}`).join(' ; ')}. La carte qui le contre lui en enlève les trois quarts.`,
    `Avant chaque partie, le repêchage des champions : ${BANS} bannissements de chaque côté. Le bouton « Repêchage » te laisse choisir ; sinon ton coach s'en charge.`,
  ])}
    <h3>Les jetons 🪙</h3>
    ${liste([
    `Une victoire ${J.v}, une défaite ${J.d}, une série gagnée ${J.ronde}, chaque demande tenue ${J.demande}, passer un choix ${J.passer}.`,
    `Le marché de fin de quart : une pièce ${P.piece}, monter une carte ${P.monter}, une carte de match ou en retirer une ${P.carte}. Une pochette de trois joueurs, une par quart : ${P.pochette}. Relancer une offre : ${P.relance}, puis le double.`,
  ])}
    <h3>Le 18-0</h3>
    ${liste([
    `Un joueur par rôle, sous ${PLAFOND} points. La roulette sort un split et une équipe ; ${Object.values(RELANCES).map(([m, n]) => `${n} « ${esc(m)} »`).join(', ')}. Puis le split d'un coup, et les séries partie par partie.`,
  ])}
    <h3>Les médailles 🏅 et la collection</h3>
    ${liste([
    `Une année rapporte ${MEDAILLES.demande} par demande tenue, ${MEDAILLES.ronde} par série gagnée, ${MEDAILLES.titre} par titre de split, ${MEDAILLES.msi} pour le MSI, ${MEDAILLES.mondial} pour le Mondial, et une par tranche de ${MEDAILLES.jetons} jetons en caisse à la fin.`,
    `Les rangs, à vie : ${RANGS.map(([n, r]) => `${esc(r)} ${n}`).join(' · ')}.`,
    `Les déblocages : ${Object.values(DEBLOCAGES).map(d => `${d.ico} ${esc(d.nom)} ${d.prix}`).join(' · ')}.`,
    `La collection : une copie par partie où le joueur est passé chez toi ; ses copies font l'édition de sa carte — ${EDITIONS.slice().reverse().map(([n, f]) => `${esc(f)} à ${n}`).join(' · ')}. Une carte porte la série de son année (${Object.values(SERIES).map(x => `${x.annee} ${esc(x.nom)}`).join(', ')}), son numéro, et une Holo son tirage sur ${TIRAGE_HOLO}.`,
    `Les exigences 🔺, après un premier Mondial gagné : un cran à la fois, chacun ajouté à ceux d'avant — ${EXIGENCES.map((x, k) => `${k + 1}. ${esc(x.nom)} (${esc(x.mot)})`).join(' ; ')}. Chaque cran paie ${Math.round(100 * PRIME_EXIGENCE)} % de médailles de plus ; gagner au plus haut ouvre le suivant.`,
  ])}
    <h3>Les trophées et les galons</h3>
    ${liste([
    ...Object.values(TROPHEES).map(([ico, nom, mot]) => `${ico} ${esc(nom)} : ${esc(mot)}.`),
    ...Object.values(GALONS).map(([ico, nom, mot]) => `${ico} ${esc(nom)}, un galon : ${esc(mot)}.`),
  ])}
    <h3>Les sources</h3>
    ${liste([
    'Les joueurs, les équipes, les parties : Leaguepedia (lol.fandom.com), CC BY-SA 3.0. Les champions et leurs illustrations : Data Dragon (Riot Games).',
    'Faille n\'est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque officiellement impliqué dans la production ou la gestion des propriétés de Riot Games. Riot Games et toutes les propriétés associées sont des marques de commerce ou des marques déposées de Riot Games, Inc.',
  ])}`;
}
