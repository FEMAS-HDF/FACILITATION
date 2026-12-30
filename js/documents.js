// Documents SharePoint : lecture des dossiers, tri, dépôt

// Un document réel est un vrai lien (nouvel onglet, clic droit, clavier) ; sans adresse, un bouton qui prévient
const lienDocument = (k, i, c, t) =>
  k.url
    ? `<a class="${c}" href="${echappe(k.url)}" target="_blank" rel="noopener" title="Ouvrir dans SharePoint">${t}</a>`
    : `<button class="${c}" data-doc="${i}">${t}</button>`;

// Documents : une copie (même nom, même format, même taille) n'est montrée qu'une fois ; Word et PDF du même nom sur une seule ligne ; un groupe par sous-dossier, le travail interne replié
const sansCopies = l => {
  const o = [];
  for (const x of l.slice().sort((a, b) => /copie/i.test(a.p || '') - /copie/i.test(b.p || '')))
    if (!x.z || !o.some(q => q.n == x.n && q.x == x.x && q.z == x.z)) o.push(x);
  return o;
};
const GROUPES_REPLIES = /entretien|travail|brouillon|copie|commission|interne/i;

// Documents groupés par genre
const listeDocuments = (l, e) => {
  const u = sansCopies(l),
    G = {};
  for (const x of u) (G[(x.p || '').split('/')[0]] ??= []).push(x);
  const ks = Object.keys(G).sort(
      (a, b) => (a != '') - (b != '') || GROUPES_REPLIES.test(a) - GROUPES_REPLIES.test(b) || a.localeCompare(b, 'fr')
    ),
    nb = l.length - u.length,
    lig = L => {
      const v = new Set();
      return L.map(x => {
        if (v.has(x)) return '';
        const m = L.filter(q => q.n == x.n && q.p?.replace(/\/?pdf$/i, '') == x.p?.replace(/\/?pdf$/i, '')),
          [a, ...r] = m.sort((p, q) => (p.x == 'pdf') - (q.x == 'pdf'));
        m.forEach(q => v.add(q));
        return `<div class="dp"
          >${lignesDocuments([a], e)}${r.map(q => lienDocument(q, e.docs.indexOf(q), 'btn', q.x.toUpperCase())).join('')}</div
        >`;
      }).join('');
    };
  return (
    ks
      .map(k =>
        k
          ? `<details class="dg" ${GROUPES_REPLIES.test(k) ? '' : 'open'}
              ><summary>${echappe(k)}<small>${pluriel(new Set(G[k].map(x => x.n)).size, 'document')}</small></summary
              >${lig(
                G[k].sort((a, b) =>
                  a.n.localeCompare(b.n, 'fr', {
                    numeric: true
                  })
                )
              )}</details
            >`
          : lig(G[k])
      )
      .join('') +
    (nb
      ? `<p class="mute" style="font-size:12px;margin:6px 0 0"
          >${pluriel(nb, 'copie identique masquée', 'copies identiques masquées')}, toujours dans le dossier</p
        >`
      : '')
  );
};
const lignesDocuments = (l, e) =>
  l
    .map(x =>
      lienDocument(
        x,
        e.docs.indexOf(x),
        'ln d',
        `<span class="ext">${echappe(x.x)}</span
          ><span><b>${echappe(x.n)}</b>${x.s ? ` <span class="mute">dans ${echappe(x.s)}</span>` : ''}</span
          ><span class="mute">${echappe(x.c)}</span><span class="mute">${dateCourte(x.d)}</span>`
      )
    )
    .join('');

// Copie Word d'une fiche navette : objet, texte du mail, puis chaque rubrique telle qu'affichée
const anneeCopie = f => String(f.dossier || f.date || '').slice(0, 4);
const copieEnvoyee = (e, x) => e.docs.findIndex(q => sansAccent(q.n) == sansAccent(nomCopieNavette(x.d, x.m)));
const nomCopieNavette = (d, m) => `Fiche navette ${d.replace(/-/g, ' ')} ${m}`;

// Dossiers SharePoint : FACILITATION / année / équipe
const genreDocument = n => {
  const t = sansAccent(n);
  return /fiche navette/.test(t)
    ? 'Navette'
    : /entretien|audit|interne|commission|\bjournal\b/.test(t)
      ? 'Interne'
      : /statuts|reglement|projet de sante|\bri\b/.test(t)
        ? 'Équipe'
        : /cadrage/.test(t)
          ? 'Cadrage'
          : /livrable|plan d.?action/.test(t)
            ? 'Livrable'
            : /compte rendu|\bcr\b/.test(t)
              ? 'Compte rendu'
              : 'Document';
};
const reafficheDocuments = e => {
  if (ecran == 'fiche' && equipeOuverte == e.id && (onglet == 'docs' || onglet == 'equ' || onglet == 'nav') && !saisieEnCours())
    reaffiche();
};

// Lit les dossiers SharePoint de l'équipe
async function chargeDocuments(e, force) {
  if (donnees.demo || (e.docT == 'lu' && !force) || e.docT == 'cours') return;
  e.docT = 'cours';
  e.docErr = '';
  try {
    const dos = {},
      docs = [],
      vus = new Set();
    for (const y of [...new Set(demandes.filter(f => f.e == e.id).map(anneeDossier))].filter(Boolean)) {
      const D_ = await donnees.annee(y),
        dit = demandes
          .find(f => f.e == e.id && f.dossier.startsWith(y + '/'))
          ?.dossier.split('/')
          .pop(),
        c = cleTexte(e.commune),
        n = cleTexte(e.nom),
        k =
          D_.find(x => dit && cleTexte(x.name) == cleTexte(dit)) ||
          (!dit && D_.find(x => cleTexte(x.name) == n || (c && cleTexte(x.name) == c)));
      dos[y] = k
        ? {
            nom: k.name,
            id: k.id,
            url: /^https:/.test(k.webUrl) ? k.webUrl : ''
          }
        : {
            choix: D_.map(x => x.name)
          };
      if (k && !vus.has(k.id)) {
        vus.add(k.id);
        for (const x of await donnees.fichiers(k.id)) {
          const m = x.nom.match(/^(.*?)(?:\.(\w+))?$/);
          docs.push({
            n: m[1],
            x: (m[2] || '').toLowerCase(),
            c: genreDocument(x.sous + ' ' + m[1]),
            d: x.d,
            y,
            url: x.url,
            s: x.sous,
            p: x.chemin,
            z: x.taille
          });
        }
      }
    }
    const v = equipes.find(x => x.id == e.id) || e;
    for (const o of new Set([e, v])) {
      o.dos = dos;
      o.docs = docs;
      o.docT = 'lu';
    }
  } catch (x) {
    e.docT = '';
    e.dos ??= {};
    e.docErr = 'Dossiers illisibles : ' + x.message;
    e.docT = 'lu';
  }
  reafficheDocuments(e);
}

// Texte long du journal : déposé en Word dans le dossier de l'équipe, rend le nom donné par SharePoint
async function rangeDocument(e, f, x) {
  if (!e.dos || e.docT != 'lu') await chargeDocuments(e, 1);
  const k = e.dos?.[anneeDossier(f)];
  if (!k?.id) throw new Error("le dossier de l'équipe est à créer ou à rattacher dans l'onglet Documents");
  const n = await donnees.deposer(k.id, x);
  e.docT = '';
  await chargeDocuments(e, 1);
  return n.replace(/\.docx$/i, '');
}
const lieDossier = (e, y, n) => demandes.filter(f => f.e == e.id && anneeDossier(f) == y).forEach(f => (f.dossier = y + '/' + n));

// Rattache un dossier existant à l'équipe
function rattacheDossier(e, y, n) {
  document.activeElement?.blur();
  lieDossier(e, y, n);
  e.docT = '';
  e.dos = undefined;
  affiche();
  message('Dossier rattaché');
}

// Crée le dossier de l'année sur SharePoint
async function creeDossierEquipe(e, y) {
  if (donnees.demo) {
    e.dos[y] = {
      nom: e.nom
    };
    affiche();
    return message('Dossier fictif créé');
  }
  try {
    const n = await donnees.creerDossier(y, e.nom);
    lieDossier(e, y, n);
    e.docT = '';
    e.dos = undefined;
    affiche();
    message('Dossier créé dans FACILITATION / ' + y);
  } catch (x) {
    message('Dossier non créé : ' + x.message);
  }
}

// Dépose des fichiers dans le dossier
async function deposeFichiers(e, y, l) {
  document.activeElement?.blur();
  if (donnees.demo) return message("Démonstration : aucun fichier n'est envoyé");
  message(pluriel(l.length, 'fichier') + ' en cours de dépôt');
  let n = 0;
  try {
    for (const x of l) {
      await donnees.deposer(e.dos[y].id, x);
      n++;
    }
    message(pluriel(n, 'fichier déposé', 'fichiers déposés'));
  } catch (x) {
    message((n ? pluriel(n, 'fichier déposé', 'fichiers déposés') + ', puis erreur : ' : '') + x.message);
  }
  e.docT = '';
  await chargeDocuments(e, 1);
}
