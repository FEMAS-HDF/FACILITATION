// Journal : saisie, affichage, limite de 1 500 caractères, copie Word

const INVITES_SAISIE = {
  Appel: 'Avec qui, à quel sujet',
  Mail: 'Objet du mail',
  Rencontre: 'Objet, nombre de présents',
  Visio: 'Objet, nombre de présents',
  Entretien: 'Fonction de la personne reçue',
  Atelier: 'Thème, nombre de présents',
  Commission: 'Ce qui a été examiné',
  'Travail interne': 'Ce qui a été préparé',
  Note: 'Fait à retenir'
};
const DUREES = [
  ['', 'Durée'],
  ['0.25', '15 min'],
  ['0.5', '30 min'],
  ['1', '1 h'],
  ['1.5', '1 h 30'],
  ['2', '2 h'],
  ['3', '3 h'],
  ['4', '4 h'],
  ['7', '1 jour']
];
let typeSaisi = 'Appel';

// Prénom de la personne connectée
const auteurCourant = () => {
  const m = window.FACDATA?.moi || {};
  return estDemo()
    ? 'Référent A'
    : [m.givenName, (m.surname || '').toUpperCase()].filter(Boolean).join(' ') || m.displayName || '';
};
const signature = p => (p.a ? `Écrit par ${p.a}${p.ma ? `, modifié par ${p.ma} le ${dateCourte(p.md)}` : ''}` : '');
const choixType = (n, v) =>
  `<div class="ty" role="radiogroup" aria-label="Type d'échange"
    >${TYPES_ECHANGE.map((k, i) => `<label title="${k}"><input type="radio" name="${n}-ty" id="${n}-ty${i}" value="${k}" aria-label="${k}" ${k == v ? 'checked' : ''} />${icone(k)}</label>`).join('')}<output
      id="${n}-lab"
      >${v}</output
    ></div
  >`;
const choixDuree = (id, v) =>
  `<select id="${id}" aria-label="Durée"
    >${DUREES.map(([k, t]) => `<option value="${k}" ${+k == (v || 0) ? 'selected' : ''}>${t}</option>`).join('')}${v && !DUREES.some(([k]) => +k == v) ? `<option value="${v}" selected>${dureeTexte(v)}</option>` : ''}</select
  >`;

// JE : passage en cours de correction ; JD : texte commencé, gardé si l'on change d'onglet
let passageModifie = null;
let brouillonsJournal = {};
const ANCIENS_ONGLETS = {
  note: 'suivi',
  jo: 'jo',
  ident: 'equ',
  cont: 'equ',
  autres: 'equ',
  facs: 'equ'
};
const ONGLETS = [
  ['suivi', 'Suivi'],
  ['jo', 'Journal'],
  ['equ', 'Équipe'],
  ['docs', 'Documents'],
  ['nav', 'Fiche navette'],
  ['fid', 'Fiche identité']
];

// On écrit sur la feuille elle-même : même mise en page pour un nouveau passage (s) et pour une correction (e)
const MAX_RECIT = 1500;

// Nombre de caractères restants sous la zone de texte
const compteurRecit = t => {
  const n = t.trim().length;
  return n > MAX_RECIT ? `${n} caractères, ${n - MAX_RECIT} de trop` : `${n} / ${MAX_RECIT}`;
};

// Texte rangé dans un document : la dernière ligne du récit garde son nom, « Document : … », et devient un lien
const recitAffiche = t => {
  const m = /(?:^|\n)Document : ([^\n]+)$/.exec(t.trim());
  if (!m) return paragraphes(t);
  const e = equipeCourante(),
    i = e.docs.findIndex(x => sansAccent(x.n) == sansAccent(m[1])),
    a = t.trim().slice(0, m.index).trim();
  return (
    (a ? paragraphes(a) : '') +
    `<p>Texte complet : ${i < 0 ? echappe(m[1]) : lienDocument(e.docs[i], i, 'lk', echappe(m[1]))}</p>`
  );
};

// Range le texte trop long, puis laisse la place à un résumé. En cas d'échec, le texte reste dans la zone de saisie
async function rangeTexteLong(b) {
  const n = b.dataset.rg,
    e = equipeCourante(),
    f = demandeCourante(),
    z = $(`#${n}-rec`),
    t = valeur(n + '-txt');
  if (!t) {
    message("Écrire d'abord le libellé : il donne son nom au document");
    return $(`#${n}-txt`).focus();
  }
  const d = valeur(n + '-date'),
    y = String(f.date || d).slice(0, 4);
  let nom = `Journal ${d.replace(/-/g, ' ')} ${t}`
    .replace(/[^\p{L}\d ,]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110);
  b.disabled = true;
  try {
    const doc_ = wordPassage(e, {
      t,
      d,
      k: $(`[name=${n}-ty]:checked`).value,
      p: valeur(n + '-pr'),
      r: z.value
    });
    if (estDemo()) {
      while (e.docs.some(x => x.n == nom)) nom += ' suite';
      e.docs.push({
        n: nom,
        x: 'docx',
        c: 'Interne',
        d,
        y
      });
    } else
      nom = await rangeDocument(
        e,
        f,
        new File([doc_], nom + '.docx', {
          type: doc_.type
        })
      );
    z.value = '\n\nDocument : ' + nom;
    z.dispatchEvent(
      new Event('input', {
        bubbles: true
      })
    );
    z.placeholder = 'Petit résumé';
    z.focus();
    z.setSelectionRange(0, 0);
    message(
      estDemo()
        ? 'Document fictif rangé. Écrire maintenant le petit résumé'
        : 'Document rangé dans le dossier. Écrire maintenant le petit résumé'
    );
  } catch (x) {
    message('Document non rangé : ' + x.message);
  }
  b.disabled = false;
}
document.addEventListener('click', ev => {
  const b = ev.target.closest?.('[data-rg]');
  if (b) rangeTexteLong(b);
});

// Formulaire d'un passage, neuf ou modifié
const formulairePassage = (n, p, i) =>
  `<form class="pf" id="${n == 's' ? 'fs' : 'fe'}"
    ><div class="l1"
      ><input
        type="date"
        id="${n}-date"
        value="${p.d || aujourdhui}"
        ${n == 'e' ? `max="${aujourdhui}"` : ''}
        aria-label="Date"
        required
      />${choixType(n, p.k || typeSaisi)}</div
    ><input
      type="text"
      class="rs"
      id="${n}-txt"
      value="${echappe(p.t || '')}"
      placeholder="Libellé court, repris dans le suivi"
      aria-label="Libellé court, repris dans le suivi"
      maxlength="120"
      autocomplete="off"
      required
    /><div id="${n}-plus">
      <textarea
        id="${n}-rec"
        rows="3"
        spellcheck="true"
        aria-label="Récit"
        placeholder="Écrire ou coller ici le texte complet, il reste dans le journal"
      >
${echappe(p.r || '')}</textarea
      ><small class="nbj${(p.r || '').trim().length > MAX_RECIT ? ' tr' : ''}" id="${n}-nb" aria-live="polite"
        >${compteurRecit(p.r || '')}</small
      ><div class="tl" id="${n}-tl" ${(p.r || '').trim().length > MAX_RECIT ? '' : 'hidden'}
        ><p
          ><b>Texte trop long pour le journal.</b> Le texte complet peut être rangé dans un document Word du dossier de l'équipe.
          Il reste alors à écrire ici un petit résumé.</p
        ><button type="button" class="btn go" data-rg="${n}">Ranger dans un document</button></div
      ></div
    ><div class="l2"
      ><input
        type="text"
        id="${n}-pr"
        value="${echappe(p.p || '')}"
        placeholder="Présents"
        aria-label="Présents"
        autocomplete="off"
      />${choixDuree(n + '-h', p.h)}${n == 's' ? '<button class="btn go" id="s-go">Ajouter</button>' : `<button class="btn go">Enregistrer</button><button type="button" class="btn" data-jx>Annuler</button><button type="button" class="btn" data-jdel="${i}">Supprimer</button>`}</div
    ></form
  >`;

// Un passage écrit du journal
const passageJournal = (p, i) =>
  i === passageModifie
    ? `<section>${formulairePassage('e', p, i)}</section>`
    : `<section id="jp${i}" tabindex="-1" class="${p.r ? '' : 'co'}"
        ><header
          >${icone(p.k, p.k)}<h4>${p.d ? dateLongue(p.d) : 'Sans date'}</h4><span>${echappe(p.t || p.k)}</span
          ><button
            class="lk"
            data-jp="${i}"
            aria-label="${p.r || false ? 'Modifier' : 'Compléter'} le passage du ${dateCourte(p.d)}"
            >${p.r || false ? 'Modifier' : 'Compléter'}</button
          ></header
        >${(z => (z ? `<p class="jq">${echappe(z)}</p>` : ''))([p.p && 'Présents : ' + p.p, p.h && p.r && dureeTexte(p.h)].filter(Boolean).join(' · '))}${p.r ? recitAffiche(p.r) : ''}${p.a ? `<p class="ja">${echappe(signature(p))}</p>` : ''}</section
      >`;

// Onglet Journal : sommaire à gauche, page à droite
const panneauJournal = (e, f) => {
  const z = brouillonsJournal[f.id] || {};
  return `<div class="jg"
    ><nav class="sd" aria-label="Sommaire du journal"
      ><h3 class="st">Sommaire</h3
      ><div class="fil"
        >${passageModifie == null ? '<button class="av" data-nv0>' + icone('Note') + '<span>Nouveau passage</span></button>' : ''}${f.sv
          .map(
            (l, i) =>
              `<button
                class="av ${['Travail interne', 'Note'].includes(l.k) ? 'int' : ''}"
                data-lit="${i}"
                title="${echappe(l.t || l.k)}"
                >${icone(l.k, l.k)}<span class="ti"
                  >${echappe(l.t || l.k)}<small>${l.d ? dateCourte(l.d) : 'Sans date'}</small></span
                ></button
              >`
          )
          .join('')}</div
      ></nav
    >
    <div
      ><div class="jh"
        ><span class="mute"
          >Page réservée à la FEMAS, seul le libellé peut être repris dans la fiche navette<small id="wj"
            >${echappe(etatCopie(f))}</small
          ></span
        ><button class="btn" data-cl="eq" title="Ouvre Claude dans le projet FACILITATION">Demander à Claude</button
        >${f.sv.length ? '<button class="btn" data-go="jword">Sortir en Word</button>' : ''}</div
      >
      <article class="jp" aria-label="Journal de l'accompagnement"
        >${estDemo() || FACDATA.CHAMPS.includes('Journal') ? '' : '<p class="al">Récits non conservés : colonne absente de la liste.</p>'}${
          passageModifie == null
            ? `<section class="nw"
                >${formulairePassage('s', {
                  t: z['s-txt'],
                  r: z['s-rec'],
                  p: z['s-pr']
                })}</section
              >`
            : ''
        }${f.sv.map(passageJournal).join('')}${(f.perdus || [])
          .map(
            b =>
              `<section
                ><header><h4>Récit sans ligne de suivi</h4></header
                >${paragraphes(b.slice(4))}</section
              >`
          )
          .join('')}</article
      ></div
    ></div
  >`;
};

// Copie Word du journal entier : remplacée dans le dossier de l'équipe à chaque passage, SharePoint garde les versions précédentes
const nomCopieJournal = f => {
  const a = anneeCopie(f),
    m = demandes.filter(x => x.e == f.e && anneeCopie(x) == a).sort((p, q) => p.id - q.id);
  return `Journal facilitation ${a}${m.length > 1 ? ' demande ' + (m.indexOf(f) + 1) : ''}`.trim();
};
let etatsCopie = {};
const etatCopie = f => etatsCopie[f.id] || '';
const majEtatCopie = (f, t) => {
  etatsCopie[f.id] = t;
  const z = $('#wj');
  if (z && demandeCourante()?.id == f.id) z.textContent = t;
};
const copieJournalDemo = f => {
  if (!estDemo()) return;
  const e = equipeDe(f),
    n = nomCopieJournal(f),
    x = e.docs.find(q => q.n == n);
  if (x) x.d = aujourdhui;
  else
    e.docs.push({
      n,
      x: 'docx',
      c: 'Interne',
      d: aujourdhui,
      y: anneeCopie(f)
    });
  majEtatCopie(f, 'Copie Word à jour dans le dossier');
};

// Télécharge le journal en Word
const telechargeJournal = (e, f) => {
  {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(wordJournal(e, f));
    a.download = nomCopieJournal(f) + ' ' + e.nom.replace(/[^\p{L}\d ]/gu, ' ') + '.docx';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    return;
  }
  const b = `<html
      ><head
        ><meta charset="utf-8" /><style>
          @page {
            size: 21cm 29.7cm;
            margin: 2.2cm;
          }
          body {
            font:
              11pt Calibri,
              sans-serif;
            color: #15202d;
          }
          h1 {
            font-size: 18pt;
            font-weight: normal;
            margin: 0;
          }
          h2 {
            font-size: 13pt;
            color: #262048;
            margin: 20pt 0 2pt;
          }
          p {
            margin: 0 0 8pt;
            line-height: 1.35;
          }
          .g {
            color: #555;
          }
        </style></head
      ><body
        ><h1>Journal de l'accompagnement</h1><p class="g">${echappe(e.nom)}, ${echappe(e.commune)}</p>${f.sv
          .slice()
          .reverse()
          .map(
            p =>
              `<h2>${p.d ? dateLongue(p.d) : 'Sans date'}</h2
                ><p class="g">${echappe([p.k, p.t].filter(Boolean).join(' : '))}${p.p ? '<br>Présents : ' + echappe(p.p) : ''}</p
                >${p.r ? paragraphes(p.r) : ''}${p.a ? `<p class="g" style="text-align:right;font-style:italic">${echappe(signature(p))}</p>` : ''}`
          )
          .join('')}</body
      ></html
    >`,
    a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(['\ufeff' + b], {
      type: 'application/msword'
    })
  );
  a.download = 'Journal ' + e.nom.replace(/[^\p{L}\d ]/gu, ' ') + '.doc';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 9000);
};

// Copie Word du journal, rangée peu après l'enregistrement. Un échec ne bloque rien : le journal est déjà dans la liste
const minuteriesCopie = {};

// Copie Word du journal dans le dossier de l'équipe, quelques instants après la dernière modification
function rangeCopieJournal(f) {
  if (donnees.demo || !f.sv.length) return;
  clearTimeout(minuteriesCopie[f.id]);
  minuteriesCopie[f.id] = setTimeout(async () => {
    const g = demandes.find(x => x.id == f.id);
    if (!g) return;
    const e = equipeDe(g);
    majEtatCopie(g, 'Copie Word en cours…');
    try {
      if (!e.dos || e.docT != 'lu') await chargeDocuments(e, 1);
      const k = e.dos?.[anneeDossier(g)];
      if (!k?.id) return majEtatCopie(g, 'Copie Word non rangée : dossier à créer dans Documents');
      await donnees.deposer(k.id, new File([wordJournal(e, g)], nomCopieJournal(g) + '.docx'), 1);
      e.docT = '';
      majEtatCopie(
        g,
        'Copie Word rangée à ' +
          new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
          })
      );
    } catch (x) {
      majEtatCopie(
        g,
        /423|409/.test(x.message)
          ? 'Copie Word non rangée : document ouvert ailleurs, nouvel essai au prochain passage'
          : 'Copie Word non rangée : ' + x.message
      );
    }
  }, 4000);
}
