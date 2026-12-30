// Écrans Tableau et Kanban

// Tableau : colonnes au choix, dans l'ordre voulu (réglage gardé sur ce poste), tri par en-tête, filtres sous les en-têtes
let filtresTableau = {};
let choixColonnesOuvert = false;
let triTableau = ['', 1];
const VIDE = '<span class="mute" title="À renseigner">–</span>';
const COLONNES = {
  mc: ['Mot clé', f => motCle(f), f => (motCle(f) ? `<span class="mc">${echappe(motCle(f))}</span>` : VIDE), 1],
  af: [
    'À faire',
    f => -aFaire(f).length,
    f => {
      const l = aFaire(f),
        n = 2;
      return `<span class="tf" title="${echappe(l.map(a => [a.q, a.t].filter(Boolean).join(' : ')).join('\n'))}"
        >${l
          .slice(0, n)
          .map(
            (a, i) =>
              `<span class="${a.r ? 'al' : ''}"
                >${a.q ? `<i>${echappe(a.q)}</i>` : ''}<span>${echappe(a.t)}</span>${i && l.length > n ? `<em>+${l.length - n}</em>` : ''}</span
              >`
          )
          .join('')}</span
      >`;
    }
  ],
  ec: [
    'Prochain rendez-vous',
    f => prochaineEcheance(f)?.d || '9',
    f => {
      const n = prochaineEcheance(f);
      return n
        ? `<span class="${n.d < aujourdhui ? 'al' : ''}">${dateCourte(n.d)}</span><br /><span
              class="mute ell"
              title="${echappe(n.o)}"
              >${echappe(n.o)}</span
            >`
        : '';
    }
  ],
  de: [
    'Dernier échange',
    f => f.sv[0]?.d || '',
    f => {
      const z = f.sv[0];
      return z ? `${dateCourte(z.d)}<br /><span class="mute ell" title="${echappe(z.t)}">${echappe(z.t)}</span>` : '';
    }
  ],
  re: ['Référent', f => (f.ref && !/^(—|-)/.test(f.ref) ? f.ref : ''), f => echappe(COLONNES.re[1](f)) || VIDE, 1],
  st: ['Statut', f => f.statut, f => echappe(f.statut), 1],
  ar: [
    'Validation ARS',
    f => (f.accord ? 'Datée' : 'À dater'),
    f => (f.accord ? dateCourte(f.accord) : '<span class="al">À dater</span>'),
    1
  ],
  da: ['Reçue le', f => f.date || '', f => dateCourte(f.date) || VIDE],
  dm: ['Demande', f => f.demande, f => `<span class="q2">${echappe(f.demande)}</span>`],
  ty: ["Type d'accompagnement", f => f.type || '', f => echappe(f.type) || VIDE, 1],
  ph: ['Phase de vie', f => f.phase || '', f => echappe(f.phase) || VIDE, 1],
  dp: ['Département', f => DEPARTEMENTS.find(x => x[0] == equipeDe(f).dep)?.[1] || '', f => echappe(COLONNES.dp[1](f)), 1],
  ef: ['Effectif', f => effectif(equipeDe(f)) || 0, f => effectif(equipeDe(f)) || VIDE],
  fi: ['FINESS', f => equipeDe(f).finess || '', f => echappe(equipeDe(f).finess) || VIDE]
};
const colonnesParDefaut = () => Object.keys(COLONNES).map(k => [k, ['mc', 'af', 'ec', 'de', 're'].includes(k)]);
let colonnesTableau = colonnesParDefaut();
try {
  const l = JSON.parse(localStorage.getItem('fac-colonnes') || '[]').filter(c => COLONNES[c[0]]);
  if (l.length) colonnesTableau = [...l, ...colonnesTableau.filter(c => !l.some(x => x[0] == c[0])).map(c => [c[0], false])];
} catch {}
const gardeColonnes = () => {
  try {
    localStorage.setItem('fac-colonnes', JSON.stringify(colonnesTableau));
  } catch {}
};
const valeursColonne = (k, f) => {
  const v = COLONNES[k][1](f) || '—';
  return k == 're'
    ? String(v)
        .split(',')
        .map(x => x.trim())
    : [v];
};

// Écran Tableau
function ecranTableau() {
  const ks = colonnesTableau.filter(c => c[1]).map(c => c[0]),
    t0 = demandesAffichees(),
    l = t0.filter(f => ks.every(k => !filtresTableau[k] || valeursColonne(k, f).includes(filtresTableau[k]))),
    [k, d] = triTableau,
    v = k == 'eq' ? f => equipeDe(f).nom : COLONNES[k]?.[1];
  if (v)
    l.sort((a, b) => {
      const x = v(a),
        y = v(b);
      return (typeof x == 'number' ? x - y : String(x).localeCompare(String(y), 'fr')) * d;
    });
  const th = (k, t) =>
    `<th aria-sort="${triTableau[0] == k ? (triTableau[1] > 0 ? 'ascending' : 'descending') : 'none'}"
      ><button data-tri="${k}"
        >${t}<span aria-hidden="true">${triTableau[0] == k ? (triTableau[1] > 0 ? '↑' : '↓') : '↕'}</span></button
      >${
        COLONNES[k]?.[3]
          ? `<select data-fc="${k}" aria-label="Filtrer : ${t}" class="${filtresTableau[k] ? 'on' : ''}"
              ><option value="">Tous</option
              >${[...new Set([...t0.flatMap(f => valeursColonne(k, f)), ...(filtresTableau[k] ? [filtresTableau[k]] : [])])]
                .sort((a, b) => a.localeCompare(b, 'fr'))
                .map(
                  o =>
                    `<option ${o == filtresTableau[k] ? 'selected' : ''} value="${echappe(o)}"
                      >${o == '—' ? 'À renseigner' : echappe(o)}</option
                    >`
                )
                .join('')}</select
            >`
          : ''
      }</th
    >`;
  return `<div class="tbh"
      ><span class="mute">${pluriel(l.length, 'dossier')}</span
      ><button class="btn" id="colb" aria-expanded="${choixColonnesOuvert}">Choisir les colonnes</button></div
    >${
      choixColonnesOuvert
        ? `<section class="cols" aria-label="Colonnes du tableau"
            >${colonnesTableau
              .map(
                ([k, on], i) =>
                  `<div
                    ><button data-tc="${k}" role="checkbox" aria-checked="${on}"
                      ><i aria-hidden="true">${on ? '✓' : ''}</i>${COLONNES[k][0]}</button
                    ><button data-tm="${k} -1" aria-label="Avancer ${COLONNES[k][0]}" ${i ? '' : 'disabled'}>←</button
                    ><button
                      data-tm="${k} 1"
                      aria-label="Reculer ${COLONNES[k][0]}"
                      ${i < colonnesTableau.length - 1 ? '' : 'disabled'}
                      >→</button
                    ></div
                  >`
              )
              .join('')}<button class="raz" id="colr">Revenir aux colonnes de départ</button></section
          >`
        : ''
    }
    <div class="tb2"
      ><table
        ><thead><tr>${th('eq', 'Équipe')}${ks.map(k => th(k, COLONNES[k][0])).join('')}</tr></thead
        ><tbody
          >${l
            .map(f => {
              const e = equipeDe(f);
              return `<tr data-e="${e.id}" data-f="${f.id}" tabindex="0" style="${couleurDemande(f)}"
                ><td
                  ><span class="eq"
                    >${hexagone(f.statut == 'En cours' ? f.etape : '')}<span title="${echappe(e.nom)}"
                      ><b>${echappe(e.nom)}</b
                      ><span class="mute">${f.statut == 'En cours' ? ETAPES[f.etape] : echappe(f.statut)}</span></span
                    ></span
                  ></td
                >${ks.map(k => `<td class="c-${k}"><div class="ct">${COLONNES[k][2](f)}</div></td>`).join('')}</tr
              >`;
            })
            .join('')}</tbody
        ></table
      >${l.length ? '' : '<p class="mute" style="padding:16px">Aucun dossier avec ces filtres.</p>'}</div
    >`;
}

// Écran Kanban
function ecranKanban() {
  const l = demandesFiltrees(),
    c =
      filtres.st && filtres.st != 'En cours'
        ? [[filtres.st, l.filter(f => f.statut == filtres.st), '--c:var(--out)', 0]]
        : [1, 2, 3, 4]
            .filter(n => !filtres.et || filtres.et == n)
            .map(n => [ETAPES[n], l.filter(f => f.etape == n && f.statut == 'En cours'), couleurEtape(n), n]);
  return `<div class="kan" style="--k:${c.length}"
    >${c.map(([t, a, k, n]) => `<div class="col" data-col="${n}" style="${k}"><h3>${hexagone(a.length)}${t}</h3>${a.map(f => carteDemande(f, 'draggable="true"')).join('')}</div>`).join('')}</div
  >`;
}
