/*
 * LES HISTOIRES DE L'ANNÉE (Cap 82-0, js/histoires.js) : une scène de vestiaire, deux réponses, chacune son prix. Une
 * histoire nomme un joueur de ton effectif et lit un fait vrai de ta saison (`si`) ; aucune ne revient dans une run.
 *
 * `si(F)` rend le joueur dont elle parle, ou null ; `F` : les faits (js/saison.js `faits`) — { eff, suite (positive : des
 * victoires de suite ; négative : des défaites), cinq, jetons, etape, rang }. `choix` : [ce que tu réponds, ce que ça
 * fait, le fait]. Un fait : `jetons`, `lui` (sa fraîcheur), `tous` (celle de tout le monde), `ed` (il monte d'une édition),
 * `carte` (une carte de match parmi trois), `plafond`.
 */
const pire = xs => [...xs].sort((a, b) => a.f - b.f)[0] || null;
const cher = xs => [...xs].sort((a, b) => b.cout - a.cout)[0] || null;
const banc = F => F.eff.filter(c => !F.cinq.includes(c));
const role = (F, r) => F.cinq.find(c => c.r === r) || null;

export const HISTOIRES = {
  scrims: { ico: '🌙', qui: 'Ton coach', titre: 'Les entraînements de nuit',
    si: F => (F.suite <= -2 ? cher(F.cinq) : null), texte: j => `Deux défaites de suite. ${j} demande six parties d'entraînement de plus ce soir, jusqu'à trois heures du matin.`,
    choix: [['On y va', 'Une carte de match parmi trois ; tout le monde perd un cran de fraîcheur', { carte: true, tous: -1 }], ['Tout le monde au lit', 'Tout le monde reprend un cran de fraîcheur', { tous: 1 }]] },
  banc: { ico: '🪑', qui: 'Le vestiaire', titre: 'Celui qui ne joue pas',
    si: F => banc(F).find(c => c.f === 5) || null, texte: j => `${j} n'a pas touché à la scène depuis des jours. Son café est froid, sa souris est branchée quand même.`,
    choix: [['Lui donner du temps avec le coach', 'Sa carte monte d\'une édition ; 12 jetons', { ed: 1, jetons: -12 }], ['Lui dire la vérité', '5 jetons, et il attend', { jetons: 5 }]] },
  flux: { ico: '📹', qui: 'Le gérant', titre: 'La diffusion du dimanche',
    si: F => cher(F.eff), texte: j => `Un commanditaire paierait pour que ${j} diffuse six heures dimanche. C'est son seul jour de congé.`,
    choix: [['Il diffuse', '15 jetons ; il perd deux crans de fraîcheur', { jetons: 15, lui: -2 }], ['Il dort', 'Il reprend deux crans de fraîcheur', { lui: 2 }]] },
  poignet: { ico: '🩹', qui: 'La kiné', titre: 'Un poignet qui chauffe',
    si: F => { const j = pire(F.cinq); return j && j.f <= 2 ? j : null; }, texte: j => `${j} secoue la main entre les parties. Rien de cassé, mais ça ne partira pas tout seul.`,
    choix: [['Payer la clinique', '10 jetons ; sa fraîcheur revient au complet', { jetons: -10, lui: 5 }], ['Une attelle et on continue', 'Rien ne change, et rien ne guérit', {}]] },
  jungle: { ico: '🌲', qui: 'Ton jungler', titre: 'Le chemin de la forêt',
    si: F => (F.suite >= 2 ? role(F, 'jungle') : null), texte: j => `${j} a trouvé une route neuve entre ses camps. Six secondes gagnées. Il veut la garder secrète jusqu'au prochain gros match.`,
    choix: [['La garder secrète', 'Une carte de match parmi trois', { carte: true }], ['La montrer ce soir', '10 jetons, et tout le monde l\'aura vue', { jetons: 10 }]] },
  duo: { ico: '🎧', qui: 'Ton soutien', titre: 'Deux voix dans le casque',
    si: F => role(F, 'soutien'), texte: j => `${j} et ton tireur parlent en même temps depuis trois parties. Personne n'entend personne.`,
    choix: [['Une journée à deux, sans écran', 'Il reprend deux crans de fraîcheur ; 6 jetons', { lui: 2, jetons: -6 }], ['Une seule voix décide', 'Une carte de match parmi trois ; il perd un cran', { carte: true, lui: -1 }]] },
  parents: { ico: '🏡', qui: 'Le vestiaire', titre: 'La visite',
    si: F => role(F, 'haut'), texte: j => `Les parents de ${j} arrivent de loin pour le voir jouer. Ils n'ont jamais compris le jeu. Ils ont acheté le chandail.`,
    choix: [['Loge et souper', '8 jetons ; tout le monde reprend un cran de fraîcheur', { jetons: -8, tous: 1 }], ['Des billets dans la foule', 'Il reprend un cran', { lui: 1 }]] },
  serie: { ico: '🔥', qui: 'Le proprio', titre: 'Quatre de suite',
    si: F => (F.suite >= 4 ? cher(F.cinq) : null), texte: j => `Quatre victoires. Le proprio veut une bannière de ${j} de trois étages sur la façade.`,
    choix: [['La bannière', '18 jetons ; il la voit chaque matin, et perd deux crans de fraîcheur', { jetons: 18, lui: -2 }], ['Un tableau blanc avec la fiche', 'Tout le monde reprend un cran', { tous: 1 }]] },
  contrat: { ico: '✍️', qui: 'Un agent', titre: 'Une petite clause',
    si: F => F.eff.find(c => c.cout >= 3) || null, texte: j => `L'agent de ${j} accepte d'étaler son salaire. Il veut une prime tout de suite.`,
    choix: [['Payer la prime', '20 jetons ; un point de plafond de plus', { jetons: -20, plafond: 1 }], ['Refuser', 'Rien ne change', {}]] },
  mage: { ico: '🔮', qui: 'Ton milieu', titre: 'Le champion que personne ne joue',
    si: F => role(F, 'milieu'), texte: j => `${j} a joué quarante parties cette semaine sur un champion que tout le monde trouve mauvais. Il en a gagné trente et une.`,
    choix: [['Lui faire confiance', 'Sa carte monte d\'une édition ; il perd trois crans de fraîcheur', { ed: 1, lui: -3 }], ['Pas cette année', '6 jetons', { jetons: 6 }]] },
  hotel: { ico: '🛏️', qui: 'La gérante', titre: 'L\'hôtel de la gare',
    si: F => (F.jetons >= 14 ? pire(F.eff) : null), texte: j => `Le train passe à quatre heures dix, sous la chambre de ${j}. À quatre heures onze, tout l'étage est réveillé.`,
    choix: [['Changer d\'hôtel', '14 jetons ; tout le monde reprend deux crans', { jetons: -14, tous: 2 }], ['Des bouchons pour tous', 'Il perd un cran', { lui: -1 }]] },
  ancien: { ico: '🧳', qui: 'Un visiteur', titre: 'L\'ancien joueur',
    si: F => banc(F)[0] || null, texte: j => `Un ancien champion passe au local. Il regarde ${j} jouer dix minutes et ne dit qu'une phrase, à lui seul.`,
    choix: [['L\'inviter à rester la semaine', '16 jetons ; la carte de ton réserviste monte d\'une édition', { jetons: -16, ed: 1 }], ['Lui offrir un café', 'Une carte de match parmi trois', { carte: true }]] },
};
