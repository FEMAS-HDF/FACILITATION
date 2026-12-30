// Listes de choix, équipes et demandes, filtres, alertes, choses à faire, carte d'une demande

const mspCorrespond = m => {
  const t = sansAccent(m.n + ' ' + m.c + ' ' + m.f);
  return sansAccent(filtres.q)
    .split(/\s+/)
    .every(w => t.includes(w));
};
const nouvelleEquipe = (id, nom, commune, dep, lon, lat, o) => ({
  id,
  nom,
  commune,
  dep,
  lon,
  lat,
  finess: '',
  exist: 'Existante',
  site: 'Mono site',
  nbs: 1,
  adr: '',
  cpts: '',
  adhesion: '',
  ps: '',
  aci: '',
  forme: '',
  statuts: '',
  ri: '',
  pro: [],
  leader: '',
  coordo: '',
  coType: '',
  coTps: '',
  ct: [],
  docs: [],
  aut: [],
  ...o
});
const autreDemande = (d, t, s) => ({
  d,
  t,
  s
});
let equipes = [];
let demandes = [];
const nouvelleDemande = (id, e, date, o) => ({
  id,
  e,
  date,
  code: '',
  canal: 'Téléphone',
  origine: 'Équipe',
  portee: 'Individuelle',
  par: '',
  demande: '',
  themes: [],
  motif: '',
  urg: 'Modérée',
  parcours: 'Complet',
  etape: 1,
  statut: 'En cours',
  type: '',
  phase: '',
  ref: '',
  main: 'FEMAS',
  accord: '',
  suite: '',
  sol: '',
  point: '',
  dossier: '',
  ech: [],
  act: [],
  sv: [],
  nv: [],
  ...o,
  j: {
    demande: date,
    ...o.j
  }
});
const ligneSuivi = (D, k, t, h) => ({
  d: D,
  k,
  t,
  h: h || 0
});
const DESSINS = {
  Appel:
    'M5 4h3.500l1.7 4.3-2.2 1.500a11 11 0 0 0 6.2 6.200l1.5-2.200L20 15.500V19a1.5 1.5 0 0 1-1.6 1.500A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z',
  Mail: 'M3.5 6h17v12h-17zM4 6.500l8 6.5 8-6.5',
  Rencontre:
    'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.5 19c.4-3.3 2.6-5 5.5-5s5.1 1.7 5.5 5M15.5 5.200a3 3 0 0 1 0 5.600M17 14.200c2 .6 3.2 2.3 3.5 4.8',
  Visio: 'M3.5 7h11v10h-11zM14.5 11l6-3.500v9l-6-3.5',
  Entretien: 'M3.5 5h12v8.500H9L5.5 17v-3.500h-2zM18.5 9h2v8.500H19V20l-3-2.500h-4',
  Atelier: 'M4 4.500h7v7H4zM14 4.500h6v7h-6zM4 14.500h7v5H4zM17 14v6M14 17h6',
  Commission:
    'M7 9.500h10v5H7zM9 6.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM15 6.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM9 19.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM15 19.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM4 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM20 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  'Travail interne': 'M4 5.500h16v10.500H4zM2.5 19h19M8 9h8M8 12h5',
  Note: 'M4.5 19.500l1-4L16 5l3 3L8.5 18.500zM14 7l3 3',
  ok: 'M5 12.5 10 17.5 19.5 7',
  main: 'M12 20.500c4.5-2.5 7-5.6 7-9.500V6l-7-2.500L5 6v5c0 3.9 2.5 7 7 9.500Z',
  cal: 'M4 6h16v14H4zM4 10.500h16M8.5 3.500V8M15.5 3.500V8',
  al: 'M12 4 2.8 19.500h18.400zM12 10v4.500M12 17v.2',
  dos: 'M3.5 6h6l2 2.500h9V19h-17z',
  nav: 'M4 8.500h14M14.5 5 18 8.5 14.5 12M20 15.500H6M9.5 12 6 15.5 9.5 19',
  plus: 'M12 5v14M5 12h14'
};
const icone = (k, t) =>
  `<svg class="ic" viewBox="0 0 24 24" ${t ? `role="img" aria-label="${t}"><title>${t}</title>` : 'aria-hidden="true">'}<path d="${DESSINS[k] || DESSINS.Note}"/></svg>`;
const HEXA_EXTERIEUR = '50,0 25,-43.3 -25,-43.3 -50,0 -25,43.3 25,43.3';
const HEXA_INTERIEUR = '37,0 18.5,-32 -18.5,-32 -37,0 -18.5,32 18.5,32';
const hexagone = (t, c = '') =>
  `<svg class="hx ${c}" viewBox="-52 -46 104 92" aria-hidden="true">
    <polygon class="o" points="${HEXA_EXTERIEUR}" />
    <polygon class="i" points="${HEXA_INTERIEUR}" />
    <path class="k" d="M39 -19 25 -43.3 4 -43.300M-39 19-25 43.3-4 43.3" />
    ${t === 'ok' ? '<path class="v" d="M-14 1-4 11 15-10"/>' : t !== '' ? `<text y="13">${t}</text>` : ''}
  </svg>`;
const envoiNavette = (d, m, rd, t) => ({
  d,
  m,
  r: rd
    ? {
        d: rd,
        t: t || ''
      }
    : null
});
let mspRegion = [];
let mspVisibles = true;
let mspChoisie = null;
let ecran = 'carte';
let equipeOuverte = null;
let demandeOuverte = null;
let anneeIndicateurs = aujourdhui.slice(0, 4);
let onglet = 'suivi';
let equipeCadree = null;
let filtres = {
  et: 0,
  st: 'En cours',
  q: '',
  y: []
};
let brouillonFenetre = {};
let actionAnnuler = null;
let navettes = {};
const dateCourte = x =>
  x
    ? x
        .split('-')
        .reverse()
        .join('/')
        .replace(/\/20(\d\d)$/, '/$1')
    : '';
const joursEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const equipeDe = f => equipes.find(e => e.id == f.e);
const effectif = e => e.pro.reduce((t, p) => t + p[1], 0);
const dernierEchange = f => f.sv.reduce((m, l) => (l.d > m ? l.d : m), f.date);

// Prochaine échéance à venir
const prochaineEcheance = f => f.ech.filter(x => !x.ok).sort((a, b) => (a.d < b.d ? -1 : 1))[0];
const heuresTotales = f => f.sv.reduce((t, l) => t + (+l.h || 0), 0);
const dureeTexte = x =>
  x > 0 && x < 1 ? Math.round(x * 60) + ' min' : String(Math.round(x * 100) / 100).replace('.', ',') + ' h';
const anneeDemande = f => (f.date || f.dossier || '').slice(0, 4);
const anneeDossier = f => (f.dossier || f.date || '').slice(0, 4);
const estActivee = f => !!f.j.activation || f.suite == 'Activée';
const couleurDemande = f => (f.statut == 'En cours' ? couleurEtape(f.etape) : '--c:var(--out);--o:light-dark(#fff,#14122A)');
const pluriel = (n, a, b) => n + ' ' + (n > 1 ? b || a + 's' : a);
const sitesTexte = e => (e.site == 'Multisite' ? 'Multisite, ' + e.nbs + ' sites' : e.site);

// Alertes calculées d'une demande
function alertes(f) {
  const o = [];
  if (f.statut == 'À préciser') o.push('Statut à préciser');
  if (!f.date) o.push('Date de la demande à préciser');
  if (f.statut != 'En cours') return o;
  if (estActivee(f) && !f.j.activation) o.push('Activation à dater');
  const n = prochaineEcheance(f);
  if (!estActivee(f) && !f.j.regulation && joursEntre(f.date, aujourdhui) > 7)
    o.push('À qualifier depuis ' + pluriel(joursEntre(f.date, aujourdhui), 'jour'));
  if (f.etape > 1 && !f.accord) o.push('Accord ARS non daté');
  if (n && n.d < aujourdhui) o.push('Échéance dépassée');
  if (f.etape > 1 && !n) o.push("Pas d'échéance prévue");
  if (f.main != 'FEMAS' && dernierEchange(f) && joursEntre(dernierEchange(f), aujourdhui) > 42)
    o.push('Sans échange depuis ' + Math.floor(joursEntre(dernierEchange(f), aujourdhui) / 7) + ' semaines');
  return o;
}
const sansAccent = t =>
  String(t)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// Années d'un dossier : celle de la demande et toutes celles où il s'est passé quelque chose
const anneesDemande = f =>
  new Set(
    [f.date || f.dossier || '', ...f.sv.map(l => l.d), ...f.ech.filter(x => !x.ok).map(x => x.d), ...Object.values(f.j)]
      .map(d => String(d || '').slice(0, 4))
      .filter(a => /^20\d\d$/.test(a))
  );

// Demandes retenues par les filtres
const demandesFiltrees = () =>
  demandes.filter(f => {
    const e = equipeDe(f),
      t = sansAccent([e.nom, e.commune, e.finess, f.demande, f.code, f.ref, f.sv.map(l => l.t).join(' ')].join(' '));
    return (
      (!filtres.y.length || filtres.y.some(a => anneesDemande(f).has(a))) &&
      sansAccent(filtres.q)
        .split(/\s+/)
        .every(w => t.includes(w) || t.replace(/ /g, '').includes(w))
    );
  });
const demandesAffichees = () =>
  demandesFiltrees()
    .filter(f => (!filtres.st || f.statut == filtres.st) && (!filtres.et || (f.etape == filtres.et && f.statut == 'En cours')))
    .sort((a, b) => alertes(b).length - alertes(a).length || (a.date < b.date ? 1 : -1));

// Mot clé de la carte : la nature de la facilitation, tirée du motif principal, sinon de la première thématique
const MOTS_CLES = [
  'Gouvernance',
  'ACI',
  'Priorités',
  "Dynamique d'équipe",
  'Tensions',
  'Organisation',
  'Poste de coordination',
  'Leadership',
  'Locaux',
  'Projet de santé',
  'Outils numériques'
];
const motCle = f => MOTS_CLES[f.motif !== '' ? f.motif : f.themes[0]] || '';

// À faire, dans l'ordre : échéances dépassées, actions, prochains rendez-vous, alertes, puis ce qui manque pour piloter
const aFaire = f => {
  if (f.statut != 'En cours') return [];
  const e = f.ech.filter(x => !x.ok).sort((a, b) => (a.d < b.d ? -1 : 1)),
    L = (x, r) => ({
      q: dateCourte(x.d),
      t: x.o,
      r
    });
  return [
    ...e.filter(x => x.d < aujourdhui).map(x => L(x, 1)),
    ...(bilanPropose(f)
      ? [
          {
            q: dateCourte(bilanPropose(f)),
            t: "Bilan avec l'équipe, date à fixer",
            r: bilanPropose(f) < aujourdhui
          }
        ]
      : estActivee(f) && f.etape == 4
        ? {
            afaire: [
              {
                q: 'FEMAS',
                t: "Bilan avec l'équipe à proposer"
              }
            ],
            propose: [
              {
                q: 'Équipe',
                t: 'Date du bilan à fixer'
              }
            ]
          }[etatBilan(f).k] || []
        : []),
    ...f.act.map(a => ({
      q: a.q,
      t: a.t
    })),
    ...e.filter(x => x.d >= aujourdhui).map(x => L(x)),
    ...alertes(f)
      .filter(t => t != 'Échéance dépassée')
      .map(t => ({
        t,
        r: 1
      })),
    ...(f.point
      ? []
      : [
          {
            t: 'Point de situation à écrire'
          }
        ]),
    ...(!f.ref || /^(—|-|à )/i.test(f.ref)
      ? [
          {
            t: 'Référent à désigner'
          }
        ]
      : [])
  ];
};
const carteDemande = (f, x = '') => {
  const l = aFaire(f),
    e = equipeDe(f),
    kb = !!x,
    n = kb ? 2 : l.length > 3 ? 2 : 3;
  return `<button
    class="it ${equipeCadree == e.id && ecran == 'carte' ? 'on' : ''}"
    data-it="${f.id}"
    style="${couleurDemande(f)}"
    title="${echappe(e.commune)}"
    ${x}
    >${hexagone(f.statut == 'En cours' ? f.etape : '')}${motCle(f) ? `<span class="mc" title="${echappe(motifTexte(f, ''))}">${motCle(f)}</span>` : ''}<b
      >${echappe(e.nom)}</b
    ><span class="tf"
      >${
        f.statut != 'En cours'
          ? `<span class="mute">${echappe(f.sol || f.statut)}</span>`
          : l.length
            ? l
                .slice(0, n)
                .map(
                  (a, i) =>
                    `<span class="${a.r ? 'al' : ''}"
                      >${a.q ? `<i>${echappe(a.q)}</i>` : ''}<span>${echappe(a.t)}</span>${kb && i && l.length > n ? `<em>+${l.length - n}</em>` : ''}</span
                    >`
                )
                .join('') + (l.length > n && !kb ? `<span class="mute">et ${l.length - n} autres</span>` : '')
            : '<span class="mute">Rien à faire pour le moment</span>'
      }</span
    ></button
  >`;
};
