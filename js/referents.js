// Référents FEMAS : choix et affichage

const monPrenom = () => {
  const n = cleTexte((donnees.moi.givenName || '') + ' ' + (donnees.moi.displayName || '')).split(' ');
  return donnees.demo
    ? referentsConnus[0]
    : referentsConnus.find(x => {
        const p = cleTexte(x).split(' ')[0];
        return p.length > 2 && n.some(w => w.startsWith(p));
      }) || '';
};

// Référents : un ou plusieurs prénoms, séparés par une virgule. Liste : choix de la colonne SharePoint, plus tout prénom déjà saisi
const AUTRE_PRENOM = 'Autre prénom…';
const listePrenoms = v =>
  String(v || '')
    .split(',')
    .map(x => x.trim())
    .filter(Boolean);
const tousLesReferents = () => [...new Set([...referentsConnus, ...demandes.flatMap(f => listePrenoms(f.ref))])];
const contenuReferents = (id, l, libre) =>
  `<input
      type="hidden"
      id="${id}"
      value="${echappe(l.join(', '))}"
    />${l.map(n => `<button type="button" class="rfn" data-rx="${echappe(n)}" title="Retirer ${echappe(n)}" aria-label="Retirer ${echappe(n)}">${echappe(n)}<i aria-hidden="true">×</i></button>`).join('')}${
      libre
        ? `<input id="${id}-l" autocomplete="off" placeholder="Nouveau prénom" aria-label="Nouveau prénom" />`
        : `<select id="${id}-s" aria-label="Ajouter un référent"
            ><option value="">${l.length ? 'Ajouter…' : 'Choisir…'}</option
            >${[...tousLesReferents().filter(n => !l.includes(n)), AUTRE_PRENOM].map(n => `<option>${echappe(n)}</option>`).join('')}</select
          >`
    }`;
const champReferents = (id, v) =>
  `<div class="wide rfw" data-rf="${id}"
    ><span>Référent FEMAS, un ou plusieurs</span><div>${contenuReferents(id, listePrenoms(brouillonFenetre[id] ?? v))}</div></div
  >`;
const majReferents = (w, l, libre) => {
  const id = w.dataset.rf;
  w.lastElementChild.innerHTML = contenuReferents(id, l, libre);
  brouillonFenetre[id] = l.join(', ');
  $('#' + id + (libre ? '-l' : '-s')).focus();
};
document.addEventListener('change', ev => {
  const t = ev.target,
    w = t.closest?.('.rfw');
  if (!w || t.tagName != 'SELECT' || !t.value) return;
  const l = listePrenoms($('#' + w.dataset.rf).value);
  t.value == AUTRE_PRENOM ? majReferents(w, l, 1) : majReferents(w, [...l, t.value]);
});
document.addEventListener('input', ev => {
  const t = ev.target,
    w = t.closest?.('.rfw');
  if (!w || !t.id.endsWith('-l')) return;
  const id = w.dataset.rf,
    l = [...w.querySelectorAll('[data-rx]')].map(b => b.dataset.rx);
  $('#' + id).value = brouillonFenetre[id] = [...new Set([...l, ...listePrenoms(t.value)])].join(', ');
});
document.addEventListener('click', ev => {
  const b = ev.target.closest?.('[data-rx]');
  if (!b) return;
  const w = b.closest('.rfw');
  majReferents(
    w,
    listePrenoms($('#' + w.dataset.rf).value).filter(n => n != b.dataset.rx)
  );
});

// Référents dans la fiche : NOM Prénom et adresse mail, par ordre alphabétique, sans distinction entre eux
let annuaire = [];
const fichePersonne = n => {
  const c = cleTexte(n),
    p = annuaire.filter(x => cleTexte(x.pre) == c),
    q = p.length ? p : annuaire.filter(x => cleTexte(x.pre).startsWith(c)),
    x = q.length == 1 && q[0];
  if (!x)
    return {
      n,
      m: donnees.demo ? 'adresse mail professionnelle' : ''
    };
  const pre = cleTexte(x.pre) == c ? n : x.pre;
  return {
    n: x.nom.toUpperCase() + ' ' + pre,
    m: x.mail
  };
};
const contactsReferents = f =>
  listePrenoms(f.ref)
    .map(fichePersonne)
    .sort((a, b) => a.n.localeCompare(b.n, 'fr'))
    .map(x => `<b>${echappe(x.n)}</b>${x.m ? ', ' + echappe(x.m) : ''}`)
    .join('<br>') || 'À préciser';
