// Affichage de l'écran en cours, retour, messages, copie, ambiance claire ou sombre

let historique = [];

// Mémorise l'écran quitté, pour le bouton Retour
const retientEcran = () => {
  historique.push({
    V: ecran,
    cur: equipeOuverte,
    dem: demandeOuverte,
    nt: onglet,
    foc: equipeCadree,
    p: scrollY
  });
  if (historique.length > 40) historique.shift();
};
const revientEnArriere = () => {
  if (carteCadree()) return mspChoisie != null && departementOuvert ? montreDepartement(departementOuvert) : cadreEquipe(null);
  const z = historique.pop();
  if (!z) {
    ecran = 'carte';
    equipeCadree = null;
    return affiche();
  }
  ({ V: ecran, cur: equipeOuverte, dem: demandeOuverte, nt: onglet, foc: equipeCadree } = z);
  affiche();
  scrollTo(0, z.p);
};

// Dessine l'écran en cours
function affiche() {
  dessineFiltres();
  $('#main').innerHTML =
    ecran == 'carte'
      ? ecranCarte()
      : ecran == 'tableau'
        ? ecranTableau()
        : ecran == 'kanban'
          ? ecranKanban()
          : ecran == 'indic'
            ? ecranIndicateurs()
            : ecranDossier();
  planifieEnregistrement();
  if (ecran == 'carte') {
    cadreCarte(CADRE_REGION);
    cadreEquipe(demandesAffichees().some(f => f.e == equipeCadree) ? equipeCadree : null, 1);
  }
  majBoutonRetour();
}

// Ouvre une équipe, sur une demande et un onglet
function ouvreDossier(e, f, t) {
  retientEcran();
  passageModifie = null;
  ecran = 'fiche';
  equipeOuverte = +e;
  demandeOuverte = f ? +f : null;
  onglet = t || 'suivi';
  affiche();
  scrollTo(0, 0);
}
let minuterieMessage;

// Message en bas de l'écran, avec « Annuler » si une action est donnée
function message(t, u) {
  actionAnnuler = u || null;
  $('#toast').innerHTML = echappe(t) + (u ? '<button id="undo">Annuler</button>' : '');
  $('#toast').hidden = false;
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => ($('#toast').hidden = true), 5000);
}
const fenetre = $('#dlg');
const fermeFenetre = () => {
  fenetre.close();
  brouillonFenetre = {};
};
const champ = (id, l, x = '', v = '') =>
  `<label>${l}<input id="${id}" maxlength="255" value="${echappe(brouillonFenetre[id] ?? v)}" ${x} /></label>`;
const champListe = (id, l, a, v) =>
  `<label
    >${l}<select id="${id}"
      >${a.map(o => `<option ${o == (brouillonFenetre[id] ?? v) ? 'selected' : ''}>${echappe(o)}</option>`).join('')}</select
    ></label
  >`;
const champLong = (id, l, v = '', r = 2, x = '') =>
  `<label class="wide"
    >${l}<textarea id="${id}" rows="${r}" ${x}>${echappe(brouillonFenetre[id] ?? v)}</textarea>
  </label>`;
const valeur = i => ($('#' + i) || $(`[name="${i}"]:checked`))?.value.trim() ?? '';
const champChoix = (id, l, a, v) =>
  `<fieldset class="wide rad"
    ><legend>${l}</legend
    ><div class="ch"
      >${a
        .map((o, i) => {
          const [k, t] = Array.isArray(o) ? o : [o, o];
          return `<label
            ><input
              type="radio"
              name="${id}"
              id="${id}-${i}"
              value="${echappe(k)}"
              ${String(brouillonFenetre[id] ?? v ?? '') === String(k) ? 'checked' : ''}
            />${echappe(t)}</label
          >`;
        })
        .join('')}</div
    ></fieldset
  >`;
const boutonsFenetre = t =>
  `<div class="row" style="margin-top:18px"
    ><button class="btn go">${t}</button><button type="button" class="btn" data-x>Annuler</button></div
  >`;

// Fenêtre de saisie : titre, contenu, action à l'enregistrement
function ouvreFenetre(k, html, fn) {
  fenetre.innerHTML = `<form>${html}</form>`;
  $('form', fenetre).onsubmit = ev => {
    ev.preventDefault();
    fn();
  };
  fenetre.className = k == 'sol' ? 'wide' : '';
  if (!fenetre.open) fenetre.showModal();
}

// Ajoute une ligne au suivi
const noteSuivi = (f, k, t, H, dt = aujourdhui) => {
  f.sv.unshift(ligneSuivi(dt, k, t, H));
  f.sv.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
};
const nouveauCode = () => {
  const m = aujourdhui.slice(0, 7).replace('-', ' ');
  return m + ' · ' + String(demandes.filter(f => f.code.startsWith(m)).length + 1).padStart(2, '0');
};
function montreFenetre(html) {
  fenetre.className = 'wide';
  fenetre.innerHTML = html + '<div class="row" style="margin-top:14px"><button class="btn" data-x>Fermer</button></div>';
  if (!fenetre.open) fenetre.showModal();
}

// Copie avec mise en forme, ou montre le texte si le navigateur refuse
async function copieTexte(html, txt, ok) {
  try {
    html
      ? await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], {
              type: 'text/html'
            }),
            'text/plain': new Blob([txt], {
              type: 'text/plain'
            })
          })
        ])
      : await navigator.clipboard.writeText(txt);
    message(ok);
  } catch {
    try {
      await navigator.clipboard.writeText(txt);
      message('Copié sans la mise en forme');
    } catch {
      message("Copie refusée par le navigateur : sélectionnez l'aperçu à la main");
    }
  }
}
function changeAmbiance(m) {
  document.documentElement.dataset.theme = m;
  try {
    localStorage.setItem('fac-ambiance', m);
  } catch {}
  majAmbiance();
}
const estSombre = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t == 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const majAmbiance = () => $$('.amb button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.m == 'dark') == estSombre()));
