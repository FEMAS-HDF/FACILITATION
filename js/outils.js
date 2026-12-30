// Petits outils partagés : recherche dans la page, dates, textes, date du jour

const donnees = window.FACDATA;
let aujourdhui = donnees.demo ? '2026-12-29' : donnees.auj();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const echappe = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ETAPES = ['', 'Accueillir', 'Diagnostiquer', 'Accompagner', 'Évaluer'];
const couleurEtape = n => `--c:var(--e${n});--o:${n == 1 ? '#262048' : 'light-dark(#fff,#14122A)'}`;
const TYPES_ACCOMPAGNEMENT = [
  'Conseil ponctuel',
  'Soutien collaboratif',
  'Capitalisation & partage',
  'Compagnonnage',
  'Audit fonctionnel'
];
const PHASES_DE_VIE = [
  'Préfiguration / Émergence',
  'Création / Installation',
  'Consolidation / Développement',
  'Reconfiguration / Évolution'
];
const THEMATIQUES = [
  'Règles et statuts',
  'Ressources et ACI',
  'Projets et priorités',
  "Engagement de l'équipe",
  'Tensions interpersonnelles',
  'Coordination pluriprofessionnelle',
  'Fonction de coordination',
  'Leadership et transmission',
  'Locaux, bail, assurance',
  'Réécriture du projet de santé',
  'Outils numériques'
];
const THEME_PROJET_SANTE = 9;
const motifTexte = (f, v) =>
  f.motif !== '' ? THEMATIQUES[f.motif] : f.themes.includes(THEME_PROJET_SANTE) ? THEMATIQUES[THEME_PROJET_SANTE] : v;
const SOLUTIONS = [
  "Plan d'action mis en œuvre",
  "Résolu par l'équipe",
  'Relais prestataire',
  'Relais appui FEMAS',
  'Orientée vers une médiation',
  'Orientée ailleurs',
  "Refusé par l'équipe"
];
const CANAUX = ['Téléphone', 'Mail', 'Rencontre', 'Formulaire', 'Autre'];
const ORIGINES = ['Équipe', 'ARS', 'CPAM', 'CPTS', 'FEMAS', 'Autre'];
const TYPES_ECHANGE = ['Appel', 'Mail', 'Rencontre', 'Visio', 'Entretien', 'Atelier', 'Commission', 'Travail interne', 'Note'];
let referentsConnus = ['Référent A', 'Référent B', 'Référent C'];
const JALONS = [
  ['demande', 'Demande', 1, 1],
  ['regulation', 'Régulation', 1, 1],
  ['activation', 'Activation', 2, 2],
  ['primo', 'Primo diagnostic', 2, 2],
  ['cadrage', 'Cadrage', 3, 2],
  ['plan', "Plan d'action remis", 3, 3],
  ['oeuvre', 'Mise en œuvre', 4, 3],
  ['eval', "Bilan avec l'équipe", 4, 4],
  ['cloture', 'Clôture', 4, 4]
];
const estDemo = () => !window.FACDATA || FACDATA.demo;
const dateLongue = x =>
  new Date(x + 'T12:00')
    .toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
    .replace(/^1 /, '1er ');
const paragraphes = t =>
  echappe(t)
    .split(/\n\s*\n/)
    .map(q => `<p>${q.replace(/\n/g, '<br>')}</p>`)
    .join('');
