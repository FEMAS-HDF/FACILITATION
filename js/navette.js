// Fiche navette : contenu, affichage, textes en préparation

const navetteConseillee = f => {
  if (!f.j.activation) return '';
  const has = m => f.nv.some(x => x.m == m),
    l = f.nv.reduce((a, x) => (x.d > a ? x.d : a), '');
  if (f.j.eval) return f.nv.some(x => x.m == 'Clôture' && x.d >= f.j.eval) ? '' : 'Clôture';
  if (f.statut == 'Clos') return has('Clôture') ? '' : 'Clôture';
  if (!has('Activation')) return 'Activation';
  if (f.etape == 4) return etatBilan(f).k == 'afaire' ? 'Clôture' : '';
  return ['cadrage', 'plan', 'oeuvre'].some(k => f.j[k] && f.j[k] > l) ? 'Étape' : '';
};

// Textes de la navette en préparation : gardés dans f.br (colonne NavetteTextes) jusqu'à l'envoi, un par moment
const gardeTextesNavette = f => {
  const o = navettes[f.id];
  if (o)
    f.br = {
      mots: {
        ...f.br?.mots,
        ...o.mots
      },
      syn: {
        ...f.br?.syn,
        ...o.syn
      }
    };
};

// Textes en préparation de la fiche navette, repris du brouillon enregistré ou créés
function navetteCourante(f) {
  const b = etatBilan(f).k + etatBilan(f).d + f.statut,
    v = navettes[f.id];
  if (v && v.b && v.b != b) {
    const par = {
        ...v.par
      },
      mots = {
        ...v.mots
      };
    delete par['Clôture'];
    const m = v.m == 'Clôture';
    navettes[f.id] = prepareNavette(
      f,
      v.m,
      m
        ? {
            par,
            mots,
            syn: v.syn
          }
        : {
            ...v,
            par,
            mots
          }
    );
  }
  (navettes[f.id] ??= navetteInitiale(f)).b = b;
  return navettes[f.id];
}

// Textes de départ, écrits à partir du dossier
function navetteInitiale(f) {
  return prepareNavette(
    f,
    navetteConseillee(f) || (f.statut == 'Clos' ? 'Clôture' : f.j.primo ? 'Étape' : 'Activation'),
    f.br
      ? {
          mots: {
            ...f.br.mots
          },
          syn: {
            ...f.br.syn
          }
        }
      : {}
  );
}

// Étape portée par la fiche : celle du moment choisi, pour que texte, couleur et bandeau disent la même chose
const etapeNavette = (f, m) => (m == 'Activation' ? 2 : m == 'Clôture' ? 4 : f.etape || 1);
const objetNavette = (e, f) =>
  `Facilitation ${e.nom} : ${
    {
      Activation: "activation de l'accompagnement",
      Étape: nomMoment(f, 'Étape'),
      Clôture: f.j.eval ? 'bilan et clôture' : "bilan de l'accompagnement"
    }[navetteCourante(f).m]
  }`;

// Contenu de chaque rubrique de la fiche navette
function blocsNavette(e, f) {
  const o = navetteCourante(f),
    C = '#15202D',
    CC = ['', '#A86F1A', '#2C7A74', '#2468A2', '#3B4868'],
    BG = ['', '#FAF5EC', '#EEF5F4', '#EEF4F9', '#F0F2F6'],
    BD = ['', '#D9C096', '#A3C7C3', '#A4C1DA', '#B3BCCD'],
    k0 = etapeNavette(f, o.m),
    A = CC[k0],
    FS = 'font-size:9.5pt;line-height:1.35;',
    W = (k, x) => (o.s[k] ? x : []),
    fin = o.m == 'Clôture',
    z = (ch, w, c, t = '', cl = '') =>
      `<span class="z" data-z="${ch}" data-c="${c}" style="--c:${c};width:${w}px">${hexagone(t, cl)}</span>`,
    card = (k, x) =>
      `<div class="bl" style="--c:${CC[k]};margin:0 0 9px"
        ><table
          width="100%"
          cellspacing="0"
          cellpadding="0"
          style="width:100%;border-collapse:separate;border:1px solid ${BD[k]};border-radius:5px;background-color:#FFFFFF;background-image:radial-gradient(75% 120px at 0 0,${CC[k]}38 0%,${CC[k]}12 48%,${CC[k]}00 82%);${FS}color:${C}"
          >${x}</table
        ></div
      >`,
    part = (t, a, k = k0) => {
      a = a.filter(x => x[1]);
      return a.length
        ? card(
            k,
            `<tr><td colspan="2" style="padding:5px 12px 4px">${z('⬢', 16, CC[k], '', 'full')} &nbsp;<b data-h style="font-size:10.5pt">${t}</b></td></tr>` +
              a
                .map(([x, y, v]) => {
                  const l = `border-top:1px solid #DFE5EC;`;
                  return x == null
                    ? `<tr><td colspan="2" data-r style="${l}padding:6px 12px">${y}</td></tr>`
                    : `<tr${v ? ' class="' + v + '"' : ''}><td width="146" data-r valign="top" style="${l}padding:3.5px 12px"><b>${x}</b></td><td data-r valign="top" style="${l}padding:3.5px 12px">${y}</td></tr>`;
                })
                .join('')
          )
        : '';
    },
    puce = (L, v) =>
      L.map(
        x =>
          `<span style="display:inline-block;margin:0 12px 0 0;white-space:nowrap"
            >${x == v ? z('⬢', 15, A, 'ok', 'full') : z('⬡', 11, '#5D6977')}&nbsp;
            ${x == v ? `<b data-h>${echappe(x)}</b>` : echappe(x)}</span
          >`
      ).join(' '),
    dl = a => a.map(([d, t]) => `<b>${dateCourte(d)}</b> &nbsp; ${t}`).join('<br>'),
    AC = "<i>À compléter avec l'équipe</i>";
  const env0 = o.m == 'Étape' ? f.nv.reduce((a, x) => (x.d < aujourdhui && x.d > a ? x.d : a), '') : '',
    JF = JALONS.filter(j => !['demande', 'regulation'].includes(j[0]) && f.j[j[0]]),
    TE = {
      Rencontre: ['rencontre'],
      Visio: ['visio'],
      Entretien: ["temps d'entretiens individuels", "temps d'entretiens individuels"],
      Atelier: ['atelier']
    },
    depuis = d => JF.some(j => f.j[j[0]] > d) || f.sv.some(l => TE[l.k] && l.d > d),
    prev = env0 && depuis(env0) ? env0 : '',
    tps = Object.keys(TE)
      .map(k => [k, f.sv.filter(l => l.k == k && l.d > prev).length])
      .filter(x => x[1])
      .map(([k, n]) => pluriel(n, ...TE[k]))
      .join(', '),
    deb = f.j.activation || f.date,
    finD = f.j.cloture || aujourdhui,
    mois = deb ? Math.round(joursEntre(deb, finD) / 30.4) : 0,
    rp = x => (x.trim() ? x.trim().split('\n').map(echappe).join('<br>') : ''),
    syT = o.syn?.[o.m] ?? (fin && f.statut != 'Clos' ? '' : f.point) ?? '',
    syn = (t, h) => {
      const x = part(
        t,
        W('syn', [
          [
            null,
            `<div
              data-sy="1"
              contenteditable="plaintext-only"
              role="textbox"
              aria-multiline="true"
              aria-label="${t}"
              data-ph="${echappe(h)}"
              spellcheck="true"
              >${echappe(syT).replace(/\n/g, '<br>')}</div
            >`
          ]
        ])
      );
      return syT ? x : x.replace('class="bl"', 'class="bl vd"');
    },
    done_ = f.sv
      .filter(l => !['Note', 'Travail interne', 'Commission'].includes(l.k) && !/navette/i.test(l.t) && l.d > prev)
      .slice()
      .reverse(),
    up = f.ech.filter(x => !x.ok).sort((a, b) => (a.d < b.d ? -1 : 1)),
    dd = e.docs.filter(x => ['Cadrage', 'Livrable'].includes(x.c) && x.d >= f.date).sort((a, b) => (a.d < b.d ? -1 : 1)),
    q = k =>
      f.act
        .filter(x => x.q == k)
        .map(x => echappe(x.t))
        .join('<br>');
  const est = (c, x) => x.test(sansAccent(c.fo)),
    PO = /porteu|leader|geran/,
    CO = /coordin/,
    EX = /ars|cpam|territoire|delegue|partenaire/,
    qui = x =>
      e.ct.filter(c =>
        x == PO
          ? est(c, PO)
          : x == CO
            ? est(c, CO) && !est(c, PO)
            : x == EX
              ? est(c, EX)
              : !est(c, PO) && !est(c, CO) && !est(c, EX)
      ),
    pers = (c, x) =>
      `<b>${echappe([c.pre, c.nom].filter(Boolean).join(' '))}</b
        >${c.pr && !/coordinat/i.test(c.pr) ? ', ' + echappe(c.pr.toLowerCase()) : ''}${x == EX && c.fo ? ', ' + echappe(c.fo) : ''}${
          o.s.coo
            ? [c.t, c.m]
                .filter(Boolean)
                .map(v => ' &nbsp; ' + echappe(v))
                .join('')
            : ''
        }`,
    gens = (txt, x) => [txt ? echappe(txt) : '', ...qui(x).map(c => pers(c, x))].filter(Boolean).join('<br>'),
    pros = () => {
      const L = e.pro.slice().sort((a, b) => b[1] - a[1]),
        m = Math.ceil(L.length / 2),
        col = l =>
          `<td width="50%" valign="top" style="padding:0"
            >${l.map(p => `${p[1] ? `<b>${p[1]}</b> &nbsp;` : ''}${echappe(p[0])}`).join('<br>')}</td
          >`;
      return L.length
        ? `<table width="100%" cellspacing="0" cellpadding="0" style="width:100%;${FS}color:${C}"
            ><tr>${col(L.slice(0, m))}${col(L.slice(m))}</tr></table
          >`
        : AC;
    },
    fv = litDemandeFormulee(f),
    edit = CHAMPS_DEMANDE.map(([t, h], i) => [
      t,
      `<div
          data-fm="${i}"
          contenteditable="plaintext-only"
          role="textbox"
          aria-multiline="true"
          aria-label="${t}"
          data-ph="${echappe(h)}"
          spellcheck="true"
          >${echappe(fv[i]).replace(/\n/g, '<br>')}</div
        >${!i && !f.form && f.demande ? '<p class="nc">Première rédaction à partir de la demande interne : relisez et complétez avant l\'envoi.</p>' : ''}`,
      'fm' + (fv[i] ? '' : ' vd')
    ]),
    avis =
      window.FACDATA && !FACDATA.demo && !FACDATA.CHAMPS.includes('DemandeFormulee')
        ? [
            [
              null,
              '<p class="nc np" style="margin:0">Votre saisie part dans le mail, mais l\'appli ne la conserve pas encore.</p>',
              'vd'
            ]
          ]
        : [],
    bande = () => {
      const pr = up[0],
        clos = fin && f.statut == 'Clos',
        l = [
          f.point && !o.s.syn && (k0 == f.etape || clos) ? echappe(f.point) : '',
          fin && f.sol ? 'Issue : ' + echappe(f.sol) : '',
          pr && !fin ? `Prochain rendez-vous le ${dateCourte(pr.d)}` : ''
        ]
          .filter(Boolean)
          .join(' &nbsp;·&nbsp; '),
        sg = ETAPES.slice(1)
          .map((t, i) => {
            const n = i + 1,
              dn = n < k0 || clos,
              on = n == k0 && !clos;
            return `<td
              data-r
              width="25%"
              align="center"
              style="padding:3px 4px;border-radius:4px;font-size:9.5pt;line-height:1.35;border:1px solid ${on ? CC[n] : dn ? BD[n] : '#D3DAE3'};background-color:${on ? CC[n] : dn ? BG[n] : '#FFFFFF'};color:${on ? '#FFFFFF' : dn ? C : '#5D6977'}"
              >${on ? `<b>${n}. ${t}</b>` : dn ? `<span style="color:${CC[n]}"><b>✓</b></span> ${t}` : `${n}. ${t}`}</td
            >`;
          })
          .join('');
      return `<div class="bl" style="--c:${A};margin:0 0 9px"
        ><table
          width="100%"
          cellspacing="0"
          cellpadding="0"
          style="width:100%;border-collapse:separate;border:1px solid ${BD[k0]};border-radius:5px;background-color:#FFFFFF;${FS}color:${C}"
          ><tr
            ><td style="padding:5px 12px 0"
              ><b data-h style="font-size:10.5pt">Où en est l'accompagnement :</b>
              ${clos ? 'terminé' : `étape ${k0} sur 4, <b style="color:${A}">${ETAPES[k0].toLowerCase()}</b>`}${l ? ' &nbsp;·&nbsp; ' + l : ''}</td
            ></tr
          ><tr
            ><td style="padding:2px 8px 4px"
              ><table
                class="et"
                width="100%"
                cellspacing="4"
                cellpadding="0"
                style="width:100%;table-layout:fixed;border-collapse:separate"
                ><tr>${sg}</tr></table
              ></td
            ></tr
          ></table
        ></div
      >`;
    },
    liste = () => {
      const L = PIECES.filter((x, i) => piecesDemandees(e, f)[i]).map(x => `${z('⬡', 12, CC[1])} &nbsp;${x[0]}`),
        m = Math.ceil(L.length / 2),
        col = l => `<td width="50%" valign="top" style="padding:0">${l.join('<br>')}</td>`;
      return L.length
        ? `<table width="100%" cellspacing="0" cellpadding="0" style="width:100%;${FS}color:${C}"
            ><tr>${col(L.slice(0, m))}${col(L.slice(m))}</tr></table
          >`
        : '';
    };
  return {
    pt: o.s.pt ? bande() : '',
    dem: part(
      'La demande formulée',
      W('dem', [
        ...edit,
        ...avis,
        ['Phase de vie', f.phase ? puce([f.phase], f.phase) : ''],
        ['Accompagnement', f.type ? puce([f.type], f.type) : '']
      ])
    ),
    id: part(
      "L'équipe",
      W('id', [
        [
          'Effectif',
          effectif(e)
            ? `<b>${pluriel(effectif(e), 'professionnel')}</b
                >${e.site ? ', ' + echappe(sitesTexte(e).toLowerCase()) : ''}`
            : AC
        ],
        ['Professions', pros()],
        [
          'Structure',
          [e.forme, e.aci ? 'ACI signé le ' + dateCourte(e.aci) : '', e.exist == 'En projet' ? 'équipe en projet' : '']
            .filter(Boolean)
            .map(echappe)
            .join(', ')
        ],
        ['Projet de santé', echappe(e.ps)],
        ['Lieu', echappe([e.adr, e.commune].filter(Boolean).join(' '))]
      ])
    ),
    act: part(
      'Les acteurs identifiés',
      W('act', [
        ['Porteur, leader', gens(e.leader, PO) || AC],
        ['Coordination', gens([e.coordo, e.coType ? e.coType.toLowerCase() : '', e.coTps].filter(Boolean).join(', '), CO) || AC],
        ['Autres contacts', gens('', null)],
        ['Partenaires', gens('', EX)]
      ])
    ),
    rap: part(
      'La demande',
      W('rap', [
        [null, rp((f.form && fv[0]) || f.demande || '')],
        ['Attentes', rp(fv[2] || '')]
      ])
    ),
    fait: part(
      fin ? 'Le chemin parcouru' : prev ? "Ce qui a été fait depuis l'envoi du " + dateCourte(prev) : 'Ce qui a été fait',
      W('fait', [
        [
          'Période',
          fin && deb ? `du ${dateCourte(deb)} au ${dateCourte(finD)}${mois ? ', ' + pluriel(mois, 'mois', 'mois') : ''}` : ''
        ],
        ['Étapes franchies', dl(JF.filter(j => f.j[j[0]] > prev).map(j => [f.j[j[0]], echappe(j[1])]))],
        ['Temps partagés', tps]
      ])
    ),
    bil: (b =>
      b.k == 'fait'
        ? ''
        : part(
            "Bilan de l'accompagnement",
            W('bil', [
              [
                null,
                (b.k == 'prevu' && b.d >= aujourdhui
                  ? "Un échange est prévu avec l'équipe"
                  : "Un échange est proposé à l'équipe") +
                  " pour faire le point sur ce que l'accompagnement a apporté. Toutes les personnes qui y ont participé sont les bienvenues."
              ],
              [
                'Rendez-vous',
                b.k == 'prevu' && b.d >= aujourdhui
                  ? `<b>${dateCourte(b.d)}</b>${b.x.k && b.x.k != 'Note' ? ', ' + echappe(b.x.k.toLowerCase()) : ''}`
                  : "<b>À fixer avec l'équipe</b>, sur place ou en visio. Deux ou trois dates possibles sont à indiquer en retour."
              ],
              [
                'Sujets abordés',
                "ce qui a changé dans le fonctionnement de l'équipe<br>ce qui a été utile<br>ce qui a manqué ou aurait pu être mieux<br>ce qui reste à faire vivre, et comment"
              ]
            ])
          ))(etatBilan(f)),
    syn: fin
      ? syn(
          'Conclusions du bilan' + (f.j.eval ? ' du ' + dateCourte(f.j.eval) : ''),
          'ce qui a changé, ce qui a été utile, ce qui a manqué, ce qui reste à faire vivre'
        )
      : syn('Points retenus à ce stade', "les points d'accord, les points à travailler, ce qui a été décidé"),
    suite:
      o.m == 'Activation'
        ? part(
            'Déroulement prévu',
            W('suite', [
              [
                'Premier rendez-vous',
                up[0]
                  ? `<b>${dateCourte(up[0].d)}</b> &nbsp;
                      ${echappe(up[0].o)}${up[0].k ? ', ' + echappe(up[0].k.toLowerCase()) : ''}`
                  : "<i>À fixer avec l'équipe</i>"
              ],
              [
                'Et après',
                "Un cadrage pour préciser le besoin avec l'équipe, puis un plan d'action dont la mise en œuvre est suivie par la FEMAS."
              ],
              ['Côté équipe', q('Équipe')],
              ['Côté FEMAS', q('FEMAS')]
            ])
          )
        : part(
            'Qui fait quoi pour la suite',
            W('suite', [
              ['Côté équipe', q('Équipe')],
              ['Côté FEMAS', q('FEMAS')],
              ['Rendez-vous', dl(up.map(x => [x.d, echappe(x.o) + (x.k ? ', ' + echappe(x.k.toLowerCase()) : '')]))]
            ])
          ),
    apr: part(
      'Et maintenant',
      W('apr', [
        ["Porté par l'équipe", q('Équipe')],
        [
          'Suite prévue',
          up[0]
            ? `<b>${dateCourte(up[0].d)}</b> &nbsp; ${echappe(up[0].o)}`
            : 'La FEMAS reprendra contact à distance pour savoir ce qui a tenu et ce qui a évolué.'
        ],
        ['Un nouveau besoin', "Un appel ou un mail à la FEMAS suffit : une nouvelle demande sera ouverte pour l'équipe."]
      ])
    ),
    eng: part(
      'Engagements de la FEMAS',
      W('eng', [
        [
          null,
          `La FEMAS accompagne l'équipe tout au long de la démarche. Elle ne vient ni juger ni décider à sa place : elle prend le temps d'écouter chaque personne avec la même attention et veille à ce que chaque voix compte dans les échanges. Ce qui est confié en entretien individuel reste confidentiel. La démarche avance au rythme de l'équipe, en tenant compte des journées de soins. À chaque étape, l'équipe sait où en est l'accompagnement et ce qui vient ensuite.`
        ]
      ])
    ),
    ech: part(
      'Suivi',
      W('ech', [
        [
          null,
          dl(
            f.sv
              .filter(l => l.d && !['Note', 'Travail interne', 'Commission'].includes(l.k) && !/navette/i.test(l.t))
              .slice()
              .reverse()
              .map(l => [l.d, echappe(l.t || l.k)])
          )
        ]
      ])
    ),
    doc: part('Documents remis', W('doc', [[null, dl(dd.map(x => [x.d, echappe(x.n)]))]])),
    ret:
      o.m == 'Clôture'
        ? ''
        : o.m == 'Étape'
          ? part(
              'À confirmer ou à compléter',
              W('ret', [
                ['Pièces et informations', liste()],
                ['Corrections', '<br><br><br>']
              ]),
              1
            )
          : part(
              'Compléments et pièces à transmettre',
              W('ret', [
                ['Pièces et informations', liste()],
                ['Compléments', '<br><br>']
              ]),
              1
            ),
    ref: part(String(f.ref || '').includes(',') ? 'Référents FEMAS' : 'Référent FEMAS', W('ref', [[null, contactsReferents(f)]]))
  };
}

// Fiche navette complète, telle qu'elle est copiée dans le mail
function ficheNavette(e, f) {
  const o = navetteCourante(f),
    C = '#15202D',
    CC = ['', '#A86F1A', '#2C7A74', '#2468A2', '#3B4868'],
    BG = ['', '#FAF5EC', '#EEF5F4', '#EEF4F9', '#F0F2F6'],
    BD = ['', '#D9C096', '#A3C7C3', '#A4C1DA', '#B3BCCD'],
    k0 = etapeNavette(f, o.m),
    A = CC[k0],
    FS = 'font-size:9.5pt;line-height:1.35;';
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
            style="width:100%;border-collapse:separate;border-radius:5px;border:1px solid ${A};background-color:${BG[k0]};background-image:radial-gradient(65% 210% at 0 40%,${A}70 0%,${A}2B 48%,${A}00 85%),radial-gradient(45% 200% at 100% 50%,#8FA6BD59 0%,#8FA6BD00 80%);color:${C};${FS}"
            ><tr
              ><td valign="middle" style="padding:8px 13px;color:${C}"
                ><span style="font-size:14pt;line-height:1.25">${echappe(e.nom)}</span><br />${echappe(e.commune)}
                (${e.dep})${e.finess ? ', FINESS ' + echappe(e.finess) : ''}</td
              ><td align="right" valign="middle" style="padding:8px 13px;color:${C}"
                ><span style="font-size:10.5pt;color:${C}"
                  ><b
                    >Facilitation,
                    ${o.m == 'Clôture' ? (f.j.eval ? 'bilan et clôture' : "bilan de l'accompagnement") : nomMoment(f, o.m)}</b
                  ></span
                ><br />${dateCourte(aujourdhui)}${f.code ? ', début ' + echappe(f.code) : ''}</td
              ></tr
            ></table
          ></div
        ><div style="font-size:5pt;line-height:8px">&nbsp;</div> ${(b => {
          const l = rubriquesCochees(f, o.m),
            n = rubriquesDeFin(l);
          return [...l.slice(0, -n), ...ordreRubriques(f, o.m).slice(l.length), ...l.slice(-n)].map(k => b[k] || '').join('\n');
        })(blocsNavette(e, f))}</td
      ></tr
    ></table
  >`;
}
