// Fiche navette : rubriques par moment, textes proposés, pièces à demander

const MOMENTS = {
  Activation: 'Activation',
  Étape: "Point d'étape",
  Clôture: 'Bilan et clôture'
};

/* Fiche navette : contenu du mail */
const RUBRIQUES = [
  ['pt', "Où en est l'accompagnement"],
  ['dem', 'Demande'],
  ['id', "Constitution de l'équipe"],
  ['act', 'Acteurs identifiés'],
  ['coo', 'Téléphones et mails'],
  ['rap', 'Demande'],
  ['fait', 'Ce qui a été fait'],
  ['bil', "Bilan de l'accompagnement"],
  ['syn', 'Synthèse à rédiger'],
  ['suite', 'La suite'],
  ['apr', 'Après la facilitation'],
  ['eng', 'Engagements'],
  ['ech', 'Échanges réalisés'],
  ['doc', 'Documents remis'],
  ['ret', 'Compléments et pièces'],
  ['ref', 'Contact FEMAS']
];

// Trois moments, trois buts : vérifier (activation), partager et décider (point d'étape), faire le bilan (clôture). Ordre = ordre de la fiche ; le reste s'ajoute au besoin
const RUBRIQUES_PAR_MOMENT = {
  Activation: ['pt', 'dem', 'id', 'act', 'coo', 'suite', 'eng', 'ret', 'ref'],
  Étape: ['pt', 'rap', 'fait', 'syn', 'suite', 'ret', 'ref'],
  Clôture: ['pt', 'rap', 'fait', 'bil', 'ref']
};

// Clôture : on propose d'abord un temps d'échange ; ce qui en ressort ne se rédige qu'une fois le bilan fait. Une seule rubrique « Demande » par moment
// « Suivi » : cochée d'office dans la démonstration seulement ; dans la vraie appli, à ajouter au besoin tant que les titres n'ont pas été relus
const rubriquesCochees = (f, m) => {
  const l = rubriquesDeBase(f, m),
    i = l.indexOf('fait');
  return i < 0 || l.includes('ech') ? l : [...l.slice(0, i + 1), 'ech', ...l.slice(i + 1)];
};
const rubriquesDeBase = (f, m) =>
  m != 'Clôture'
    ? RUBRIQUES_PAR_MOMENT[m]
    : f.j.eval
      ? ['pt', 'rap', 'fait', 'syn', 'doc', 'apr', 'ref']
      : f.statut == 'Clos'
        ? ['pt', 'rap', 'fait', 'bil', 'doc', 'apr', 'ref']
        : RUBRIQUES_PAR_MOMENT[m];
const RUBRIQUES_EXCLUES = {
  Activation: ['rap', 'bil'],
  Étape: ['dem', 'bil'],
  Clôture: ['dem', 'ret']
};
const rubriquesDeFin = l => (l.includes('ret') ? 2 : 1);
const ordreRubriques = (f, m) => [
  ...rubriquesCochees(f, m),
  ...RUBRIQUES.map(x => x[0]).filter(
    k =>
      !rubriquesCochees(f, m).includes(k) &&
      !RUBRIQUES_EXCLUES[m].includes(k) &&
      !(k == 'bil' && f.j.eval) &&
      !(k == 'syn' && m == 'Clôture' && !f.j.eval)
  )
];
const nomRubrique = (m, k) =>
  k == 'ech'
    ? 'Suivi'
    : {
        Activationret: 'Compléments et pièces',
        Étaperet: 'À confirmer ou compléter',
        Étapesyn: 'Points retenus',
        Clôturesyn: 'Conclusions du bilan',
        Activationsuite: 'Déroulement prévu',
        Étapesuite: 'Qui fait quoi'
      }[m + k] || RUBRIQUES.find(x => x[0] == k)[1];

// Le point d'étape s'adapte au dernier jalon daté
const TEXTES_JALON = {
  primo: [
    'premier point',
    'Un premier échange a eu lieu. La fiche ci-dessous reprend ce qui en est retenu et ce qui est proposé pour préparer le cadrage. Toute correction ou précision est utile.'
  ],
  cadrage: [
    'cadrage',
    "Le cadrage est posé. La fiche ci-dessous présente les points retenus et la répartition des actions d'ici au prochain rendez-vous. Toute correction ou précision est utile."
  ],
  plan: [
    "plan d'action remis",
    "Le plan d'action a été remis. La fiche ci-dessous présente les points retenus et les premières actions, côté équipe et côté FEMAS. Les ajustements nécessaires peuvent être signalés en retour."
  ],
  oeuvre: [
    'mise en œuvre',
    "La mise en œuvre du plan d'action a commencé. La fiche ci-dessous présente ce qui avance et ce qui reste à faire. Les difficultés rencontrées peuvent être signalées en retour."
  ],
  eval: [
    'bilan',
    "Le bilan de l'accompagnement a été fait avec l'équipe. La fiche ci-dessous en présente les conclusions. Toute correction ou précision est utile."
  ]
};
const dernierJalon = f =>
  Object.keys(TEXTES_JALON)
    .filter(k => f.j[k])
    .pop();
const nomMoment = (f, m) =>
  MOMENTS[m].toLowerCase() + (m == 'Étape' && dernierJalon(f) ? ', ' + TEXTES_JALON[dernierJalon(f)][0] : '');

// Textes envoyés : factuels, à la troisième personne. Le lecteur n'est pas connu, donc ni « vous » ni « votre »
const mailPropose = (f, m) =>
  'Bonjour,\n\n' +
  (m == 'Activation'
    ? "La demande de facilitation est activée. La fiche ci-dessous présente la demande, l'équipe et le déroulement prévu. Les informations manquantes ou inexactes peuvent être complétées en retour."
    : m == 'Clôture'
      ? f.j.eval || (f.statut == 'Clos' && f.nv.some(x => x.m == 'Clôture'))
        ? "La facilitation se termine. La fiche ci-dessous présente le chemin parcouru depuis la demande, les conclusions du bilan et les actions qui restent portées par l'équipe. La FEMAS remercie l'ensemble de l'équipe pour le temps et la confiance accordés."
        : etatBilan(f).k == 'prevu' && etatBilan(f).d >= aujourdhui
          ? "Le bilan de l'accompagnement est prévu le " +
            dateCourte(etatBilan(f).d) +
            ". Il portera sur ce qui a changé, ce qui a été utile et ce qui a manqué. La fiche ci-dessous rappelle le chemin parcouru, pour préparer cet échange. En cas d'empêchement, une autre date peut être proposée en retour."
          : "L'accompagnement arrive à l'étape du bilan. Un échange est proposé à l'équipe pour revenir sur ce qui a changé, ce qui a été utile et ce qui a manqué. Deux ou trois dates possibles peuvent être indiquées en retour, avec une préférence pour un échange sur place ou en visio."
      : dernierJalon(f)
        ? TEXTES_JALON[dernierJalon(f)][1]
        : "La fiche ci-dessous fait le point sur l'accompagnement : ce qui a été fait, les points retenus et la répartition des actions pour la suite. Toute correction ou précision est utile.");

// Rubriques et textes proposés pour un moment donné
const prepareNavette = (f, m, o = {}) => {
  const par = {
    ...o.par
  };
  if (o.m)
    par[o.m] = {
      s: o.s,
      p: o.p
    };
  return {
    m,
    par,
    mots: o.mots,
    syn: o.syn,
    mot: o.mots?.[m] ?? mailPropose(f, m),
    s: par[m]?.s ?? Object.fromEntries(RUBRIQUES.map(([k]) => [k, rubriquesCochees(f, m).includes(k)])),
    p: par[m]?.p
  };
};
const PIECES = [
  ["Projet de santé validé par l'ARS", /projet de sante/],
  ['Statuts de la structure', /statut/],
  ['Règlement intérieur ou charte', /reglement|charte/],
  ["Liste des professionnels de l'équipe", /liste des pro|effectif/],
  ["Date de signature de l'ACI", e => !!e.aci],
  ['Bilan financier ou clé de répartition', /bilan fin|repartition/, 1],
  ['Budget prévisionnel', /budget/, 1],
  ['Protocoles pluriprofessionnels', /protocole/, 1]
];
const piecesDemandees = (e, f) =>
  (navetteCourante(f).p ??= PIECES.map(
    ([t, x, opt]) =>
      navetteCourante(f).m == 'Activation' && !opt && !(typeof x == 'function' ? x(e) : e.docs.some(q => x.test(sansAccent(q.n))))
  ));
const CHAMPS_DEMANDE = [
  ['Demande exprimée', "ce que l'équipe demande, avec ses propres termes"],
  ['Contexte', 'ce qui a conduit à la demande : départ, arrivée, échéance, événement récent'],
  ['Attentes', 'ce qui aura changé si la démarche réussit'],
  ['Demande portée par', "qui a formulé la demande, et si toute l'équipe la partage"]
];

// Première rédaction, faite seulement avec ce qui est renseigné dans la demande
const enumere = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1] : a[0] || '');
const THEMES_EN_PHRASE = [
  'les règles et les statuts',
  "les ressources et l'ACI",
  'les projets et les priorités',
  "l'engagement de l'équipe",
  "les relations au sein de l'équipe",
  'la coordination pluriprofessionnelle',
  'la fonction de coordination',
  'le leadership et sa transmission',
  "les locaux, le bail ou l'assurance",
  'la réécriture du projet de santé',
  'les outils numériques'
];
const demandeDeveloppee = f => {
  if (!f.demande) return '';
  const o = f.origine,
    q =
      f.portee == 'Relayée'
        ? 'la demande a été relayée à la FEMAS'
        : o == 'Équipe'
          ? f.portee == 'Collective'
            ? "l'équipe a sollicité collectivement la FEMAS"
            : "une demande venant de l'équipe a été adressée à la FEMAS"
          : ['ARS', 'CPAM', 'CPTS'].includes(o)
            ? `${o == 'ARS' ? "l'" : 'la '}${o} a sollicité la FEMAS au sujet de l'équipe`
            : 'la FEMAS a reçu la demande',
    p =
      (f.date ? `Le ${dateCourte(f.date)}, ` : '') +
      q +
      (f.par ? ` (interlocuteur : ${/^[A-ZÉ]{2}/.test(f.par) ? f.par : f.par[0].toLowerCase() + f.par.slice(1)})` : '') +
      '.';
  return [
    p[0].toUpperCase() + p.slice(1),
    f.demande.trim(),
    f.themes.length ? `Cette demande concerne ${enumere(f.themes.map(t => THEMES_EN_PHRASE[t]).filter(Boolean))}.` : ''
  ]
    .filter(Boolean)
    .join('\n');
};
const litDemandeFormulee = f => {
  const o = ['', '', '', ''];
  if (!f.form) {
    o[0] = demandeDeveloppee(f);
    return o;
  }
  let i = 0;
  for (const l of f.form.replace(/^Vos attentes : /m, 'Attentes : ').split('\n')) {
    const k = CHAMPS_DEMANDE.findIndex(([t]) => l.startsWith(t + ' : ')),
      x = k < 0 ? l : l.slice(CHAMPS_DEMANDE[k][0].length + 3);
    if (k >= 0) {
      i = k;
      o[i] = x;
    } else o[i] += (o[i] ? '\n' : '') + x;
  }
  return o;
};
const ecritDemandeFormulee = a =>
  a.some(Boolean)
    ? CHAMPS_DEMANDE.map(([t], i) => (a[i] ? t + ' : ' + a[i] : ''))
        .filter(Boolean)
        .join('\n')
    : '';
// Journal et suivi : une seule saisie. Un passage = une ligne du Suivi (type, date, durée, résumé) + un récit facultatif (r), les présents (p) et l'auteur (a). Le Suivi ne fait que l'afficher en résumé. Le récit ne sort jamais dans la fiche navette. Le récit est rangé dans la colonne Journal de la liste
