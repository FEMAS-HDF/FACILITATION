// Carte d'identité de l'équipe et fiche identité à transmettre

// Fiche identité : export de la carte sur le modèle de la fiche navette (copie dans un mail, impression), à transmettre aux facilitateurs avec elle. Seules les lignes renseignées sortent ; ni journal, ni notes
let choixIdentite = {};
const RUBRIQUES_IDENTITE = [
  ['ide', 'Identité'],
  ['pro', 'Professionnels'],
  ['coo', 'Équipe et coordination'],
  ['pds', 'Projet de santé'],
  ['cad', 'Cadre général'],
  ['adh', 'Adhésion à la FEMAS'],
  ['ctc', 'Contacts'],
  ['tel', 'Téléphones et mails']
];
const rubriquesIdentite = e => (choixIdentite[e.id] ??= Object.fromEntries(RUBRIQUES_IDENTITE.map(([k]) => [k, true])));
const objetIdentite = e => `Fiche identité ${e.nom}`;

// Fiche identité, telle qu'elle est copiée
const ficheIdentite = e => {
  const o = rubriquesIdentite(e),
    C = '#15202D',
    FS = 'font-size:9.5pt;line-height:1.35;',
    T = {
      b: ['#2468A2', '#A4C1DA'],
      t: ['#2C7A74', '#A3C7C3'],
      v: ['#5B4B9E', '#BDB4DA'],
      g: ['#4A7A34', '#B5CDA8'],
      j: ['#A86F1A', '#D9C096'],
      m: ['#3B4868', '#B3BCCD']
    },
    z = c => `<span class="z" data-z="⬢" data-c="${c}" style="--c:${c};width:16px">${hexagone('', 'full')}</span>`,
    part = (k, c, t, a) => {
      a = a.filter(x => x[1]);
      const [A, B] = T[c];
      return o[k] && a.length
        ? `<div class="bl" style="--c:${A};margin:0 0 9px"
            ><table
              width="100%"
              cellspacing="0"
              cellpadding="0"
              style="width:100%;border-collapse:separate;border:1px solid ${B};border-radius:5px;background-color:#FFFFFF;background-image:radial-gradient(75% 120px at 0 0,${A}38 0%,${A}12 48%,${A}00 82%);${FS}color:${C}"
              ><tr
                ><td colspan="2" style="padding:5px 12px 4px">${z(A)} &nbsp;<b data-h style="font-size:10.5pt">${t}</b></td></tr
              >${a
                .map(([x, y]) =>
                  x == null
                    ? `<tr><td colspan="2" data-r style="border-top:1px solid #DFE5EC;padding:6px 12px">${y}</td></tr>`
                    : `<tr
                        ><td width="170" data-r valign="top" style="border-top:1px solid #DFE5EC;padding:3.5px 12px"
                          ><b>${x}</b></td
                        ><td data-r valign="top" style="border-top:1px solid #DFE5EC;padding:3.5px 12px">${y}</td></tr
                      >`
                )
                .join('')}</table
            ></div
          >`
        : '';
    },
    L = e.pro.slice().sort((a, b) => b[1] - a[1]),
    m = Math.ceil(L.length / 2),
    cl = l =>
      `<td width="50%" valign="top" style="padding:0"
        >${l.map(p => `${p[1] ? `<b>${p[1]}</b> &nbsp;` : ''}${echappe(p[0])}`).join('<br>')}</td
      >`,
    A = T.m[0],
    n = personneParFonction(e, 'leadN', /leader|^gérance|porteur/i);
  return `<table
    width="100%"
    cellspacing="0"
    cellpadding="0"
    style="width:100%;max-width:738px;font-family:Calibri,Arial,sans-serif;color:${C}"
    ><tr
      ><td style="padding:0;font-family:Calibri,Arial,sans-serif">
        <div class="hd0" style="--c:${A}"
          ><table
            width="100%"
            cellspacing="0"
            cellpadding="0"
            style="width:100%;border-collapse:separate;border-radius:5px;border:1px solid ${A};background-color:#F0F2F6;background-image:radial-gradient(65% 210% at 0 40%,${A}70 0%,${A}2B 48%,${A}00 85%),radial-gradient(45% 200% at 100% 50%,#8FA6BD59 0%,#8FA6BD00 80%);color:${C};${FS}"
            ><tr
              ><td valign="middle" style="padding:8px 13px;color:${C}"
                ><span style="font-size:14pt;line-height:1.25">${echappe(e.nom)}</span><br />${echappe(e.commune)}
                (${e.dep})${e.finess ? ', FINESS ' + echappe(e.finess) : ''}</td
              ><td align="right" valign="middle" style="padding:8px 13px;color:${C}"
                ><span style="font-size:10.5pt;color:${C}"><b>Fiche identité</b></span
                ><br />${dateCourte(aujourdhui)}</td
              ></tr
            ></table
          ></div
        ><div style="font-size:5pt;line-height:8px">&nbsp;</div> ${part('ide', 'b', 'Identité', [
          ['Adresse', echappe([e.adr, e.commune].filter(Boolean).join(', '))],
          ['Équipe', effectif(e) ? pluriel(effectif(e), 'professionnel') : ''],
          ['Sites', e.site ? (e.nbs > 1 ? pluriel(e.nbs, 'site') : 'Monosite') : ''],
          ['CPTS du territoire', echappe([e.cpts, e.cptsA].filter(Boolean).join(', '))]
        ])}
        ${part('pro', 't', 'Professionnels', [[null, L.length ? `<table width="100%" cellspacing="0" cellpadding="0" style="width:100%;${FS}color:${C}"><tr>${cl(L.slice(0, m))}${cl(L.slice(m))}</tr></table>` : '']])}
        ${part('coo', 't', 'Équipe et coordination', [
          ['Leader', echappe(n ? n + (e.leader ? ', ' + e.leader.toLowerCase() : '') : '')],
          ['Coordination', echappe(coordinationTexte(e) || '')],
          ['Temps alloué', echappe(e.coTps)],
          ['Coordination de démarrage', echappe(e.dem || '')],
          ['Formation PACTE', echappe(e.pacte || '')]
        ])}
        ${part('pds', 'v', 'Projet de santé', [
          ['Rédaction', echappe(e.ps)],
          ['Révision', echappe(e.rev ? e.rev + (e.revA ? ', ' + e.revA : '') : '')],
          ['Thématiques', echappe((e.pdsT || []).join(', '))]
        ])}
        ${part('cad', 'g', 'Cadre général', [
          ['Signature ACI', dateCourte(e.aci)],
          ['Forme juridique identifiée', echappe(formesTexte(e).join(', '))],
          ['Précisions', echappe(e.fjP || '')],
          ['Règlement intérieur', echappe(reglementTexte(e).filter(Boolean).join(', '))]
        ])}
        ${part('adh', 'j', 'Adhésion à la FEMAS', [
          ['Année', echappe(e.adhesion)],
          ['Type', echappe(e.adhT || '')],
          ['Usage de Plexus', echappe(e.plexus || '')]
        ])}
        ${part(
          'ctc',
          'm',
          'Contacts',
          e.ct.map(c => [
            echappe(nomPersonne(c)),
            [c.fo, c.pr && !sansAccent(c.fo).includes(sansAccent(c.pr)) ? c.pr : '', ...(o.tel ? [c.t, c.m] : [])]
              .filter(Boolean)
              .map(echappe)
              .join(' &nbsp;·&nbsp; ') || '&nbsp;'
          ])
        )}</td
      ></tr
    ></table
  >`;
};
const panneauIdentite = e =>
  `<div class="nv"
    ><div class="op" role="group" aria-label="Contenu de la fiche"
      ><h3 class="st">Afficher</h3>${RUBRIQUES_IDENTITE.map(
        ([k, t]) =>
          `<label
            ><input type="checkbox" id="fi-${k}" data-fik="${k}" ${rubriquesIdentite(e)[k] ? 'checked' : ''} /><svg
              viewBox="-9.5 -8.5 19 17"
              aria-hidden="true"
            >
              <polygon points="9,0 4.5,-7.8 -4.5,-7.8 -9,0 -4.5,7.8 4.5,7.8" />
              <path d="M-3.6.2-1 2.8 3.8-2.6" /></svg
            ><span>${t}</span></label
          >`
      ).join('')}<p class="mute" style="margin-top:12px;font-size:12px">Les lignes non renseignées ne sortent pas</p></div
    >
    <div
      ><div class="ba"
        ><span class="ob" title="${echappe(objetIdentite(e))}"><small>Objet</small>${echappe(objetIdentite(e))}</span
        ><button class="btn" data-go="fobj">Copier l'objet</button><button class="btn go" data-go="fmail">Copier la fiche</button
        ><button class="btn" data-go="impr">Imprimer</button></div
      ><div class="pv" id="pv">${ficheIdentite(e)}</div></div
    ></div
  >`;

// Carte d'identité en cinq blocs, repris du tableau de bord des adhérents (structure seule, aucune valeur)
const TYPES_ADHESION = [
  '',
  'MSP, ACI de plus de 60 000 €',
  'MSP, ACI de moins de 60 000 €',
  'MSP, projet de santé validé, sans ACI',
  'MSP en projet',
  'CPTS',
  'Professionnel de santé isolé',
  'Cotisation de soutien'
];
const THEMES_PROJET_SANTE = [
  'Diabète',
  'Insuffisance cardiaque',
  'Santé des femmes',
  'BPCO',
  'Maintien à domicile de la personne âgée',
  'Parcours petite enfance'
];
const NIVEAUX_PLEXUS = ['', 'Niveau 1', 'Niveau 2', 'Niveau 3'];

// Identité de la personne : saisie dans la carte, sinon reprise des contacts
const nomPersonne = c => [(c.nom || '').toUpperCase(), c.pre].filter(Boolean).join(' ');
const personneParFonction = (e, k, re) => e[k] || (c => (c ? nomPersonne(c) : ''))(e.ct.find(c => re.test(c.fo)));

// Coordination sur une ligne (personne, puis interne ou prestataire) ; règlement intérieur : oui ou non, et date
const FORMES_JURIDIQUES = ['SISA', 'SCM', 'SCI', 'Association', 'Autre'];
const coordinationTexte = e => {
  const n = personneParFonction(e, 'coorN', /^coordination/i),
    t =
      {
        Interne: 'interne',
        Externe: 'prestataire'
      }[e.coType] || '';
  return n ? n + (t ? ', ' + t : '') : t ? t[0].toUpperCase() + t.slice(1) : e.coordo;
};
const reglementTexte = e =>
  e.riO != null
    ? [e.riO, e.riD]
    : /^oui/i.test(e.ri)
      ? ['Oui', e.ri.replace(/^oui,?\s*/i, '')]
      : /aucun|non/i.test(e.ri)
        ? ['Non', '']
        : /sign|oui/i.test(e.ri)
          ? ['Oui', (e.ri.match(/\d{4}/) || [''])[0]]
          : ['', e.ri || ''];
const formesTexte = e => e.fj || (e.forme ? [e.forme] : []);

// Onglet Équipe
const panneauCarteIdentite = (e, f, fs) => {
  const q = (l, v, t) => {
      const i = t ? e.docs.findIndex(x => sansAccent(x.n).includes(t)) : -1;
      return `<dt>${echappe(l)}</dt
        ><dd
          >${v ? echappe(v) : '<span class="vide">À renseigner</span>'}${i < 0 ? '' : ' ' + lienDocument(e.docs[i], i, 'lk', 'Ouvrir')}</dd
        >`;
    },
    c = (t, l, k) =>
      `<section class="bx" style="--c:var(--${k})"
        ><h3 class="st">${t}</h3><dl class="fa">${l.map(z => q(...z)).join('')}</dl></section
      >`,
    au = fs.filter(x => x != f);
  return `<div class="hd"
      ><h3 class="st" style="flex:1;margin:0">Carte d'identité</h3><button class="btn" data-go="ident">Modifier</button></div
    ><div class="eq5">
      ${c(
        'Identité',
        [
          ['FINESS', e.finess],
          ['Adresse', [e.adr, e.commune].filter(Boolean).join(', ')],
          ['Équipe', effectif(e) ? pluriel(effectif(e), 'professionnel') : ''],
          ['Sites', e.site ? (e.nbs > 1 ? pluriel(e.nbs, 'site') : 'Monosite') : ''],
          ['CPTS du territoire', [e.cpts, e.cptsA].filter(Boolean).join(', ')]
        ],
        'e3'
      )}
      <section class="bx" style="--c:var(--e2)"
        ><h3 class="st">Professionnels${effectif(e) ? ', ' + effectif(e) : ''}</h3
        >${e.pro.length ? barresProfessions(e) : '<span class="vide">À renseigner</span>'}</section
      >
      ${c(
        'Équipe et coordination',
        [
          [
            'Leader',
            (n => (n ? n + (e.leader ? ', ' + e.leader.toLowerCase() : '') : ''))(
              personneParFonction(e, 'leadN', /leader|^gérance|porteur/i)
            )
          ],
          ['Coordination', coordinationTexte(e)],
          ['Temps alloué', e.coTps],
          ['Coordination de démarrage', e.dem],
          ['Formation PACTE', e.pacte]
        ],
        'e2'
      )}
      ${c(
        'Adhésion à la FEMAS',
        [
          ['Année', e.adhesion],
          ['Type', e.adhT],
          ['Usage de Plexus', e.plexus]
        ],
        'e1'
      )}
      ${c(
        'Projet de santé',
        [
          ['Rédaction', e.ps, 'projet de sante'],
          ['Révision', e.rev ? e.rev + (e.rev == 'Prévue' && e.revA ? ', ' + e.revA : '') : ''],
          ['Thématiques', (e.pdsT || []).join(', ')]
        ],
        'e4'
      )}
      ${c('Cadre général', [['Signature ACI', dateCourte(e.aci)], ['Forme juridique identifiée', formesTexte(e).join(', ')], ...(e.fjP ? [['Précisions', e.fjP]] : []), ['Règlement intérieur', reglementTexte(e).filter(Boolean).join(', '), 'reglement']], 'e5')}</div
    >
    <div style="margin-top:26px">${PANNEAUX.cont(e)}</div
    ><div class="eqh"
      >${au.length ? `<div><h3 class="st">Autres facilitations</h3>${au.map(x => `<button class="ln a" data-d="${x.id}"><span class="mute">${dateCourte(x.date)}</span><span>${echappe(motifTexte(x, 'Motif à préciser'))}</span><span>${x.statut == 'En cours' ? ETAPES[x.etape] : echappe(x.sol || x.statut)}</span></button>`).join('')}</div>` : ''}<div
        >${PANNEAUX.autres(e)}</div
      ></div
    >`;
};
