// Lecture et enregistrement dans la liste SharePoint

/* ---------- données réelles : lecture, enregistrement, dossiers ---------- */
let positionsCommunes = {};
let lignesServeur = new Map();
let dernieresVersions = new Map();
let enregistrementEnCours = false;
let minuterieEnregistrement = null;
let messageErreur = '';
let heureEnregistrement = '';
const cleTexte = t =>
  sansAccent(t)
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// Position : la MSP du fichier FINESS, sinon le centre de la commune
function placeEquipe(e) {
  const m = e.finess && mspRegion.find(x => x.f == String(e.finess).replace(/\s/g, '')),
    c = positionsCommunes[e.dep + ' ' + cleTexte(e.commune)];
  if (m) {
    e.X = m.x + (m.dx || 0) * 6.6;
    e.Y = m.y + (m.dy || 0) * 6.6;
    e.lon = 1;
  } else if (c) {
    [e.X, e.Y] = c;
    e.lon = 1;
  } else if (!donnees.demo) {
    e.lon = 0;
    delete e.X;
  }
}

// « Enregistré à… », « Non enregistré », dans l'en-tête
function afficheEtat() {
  const n = $('#snap');
  n.className = messageErreur ? 'al' : '';
  n.textContent = donnees.demo
    ? "Démonstration, données fictives, rien n'est enregistré"
    : messageErreur
      ? messageErreur
      : enregistrementEnCours
        ? 'Enregistrement…'
        : heureEnregistrement
          ? 'À jour à ' + heureEnregistrement
          : '';
}
const noteHeure = () =>
  (heureEnregistrement = new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  }));
const ligneSharePoint = f => donnees.versLigne(equipeDe(f), f, THEMATIQUES);

// Champs modifiés depuis la dernière lecture : seuls ceux-ci sont écrits
const changementsDe = f => {
  const v = dernieresVersions.get(f.id);
  if (!v) return null;
  const n = ligneSharePoint(f),
    k = donnees.CHAMPS.filter(c => n[c] !== v[c]);
  return k.length
    ? {
        n,
        k
      }
    : null;
};
const demandesAEnregistrer = () => demandes.filter(f => !dernieresVersions.has(f.id) || changementsDe(f));

// Un texte commencé dans le journal compte aussi : la page ne se recharge pas toute seule dessus
window.FACNONENREGISTRE = () =>
  !donnees.demo &&
  (enregistrementEnCours ||
    demandesAEnregistrer().length > 0 ||
    Object.values(brouillonsJournal).some(x => x['s-rec'] || x['s-txt']));

// En cours de saisie : on ne redessine pas l'écran (un champ vide du Suivi ou des actions ne compte pas)
const champVide = () =>
  ['s-txt', 'k-t'].includes(document.activeElement?.id) && !$('#s-txt')?.value && !$('#k-t')?.value && !$('#s-rec')?.value;

// Vrai si une saisie est ouverte : la liste n'est alors pas relue
const saisieEnCours = () =>
  fenetre.open ||
  !!$('#fe') ||
  !!$('#s-rec')?.value ||
  (!champVide() && document.activeElement?.closest?.('#main input,#main textarea,#main select,[contenteditable]'));
const reaffiche = () => {
  const p = scrollY,
    i = champVide() ? document.activeElement.id : '';
  affiche();
  scrollTo(0, p);
  if (i) $('#' + i)?.focus();
};

// Enregistre après un court délai, pour grouper les modifications
function planifieEnregistrement(t = 60) {
  if (donnees.demo || !dernieresVersions) return;
  clearTimeout(minuterieEnregistrement);
  minuterieEnregistrement = setTimeout(enregistre, t);
}

// Relit la ligne, fusionne, écrit ; en cas de panne, nouvel essai 30 secondes plus tard
async function enregistre() {
  if (enregistrementEnCours || donnees.demo) return;
  const L = demandesAEnregistrer();
  if (!L.length) {
    if (messageErreur) {
      messageErreur = '';
      afficheEtat();
    }
    return;
  }
  enregistrementEnCours = true;
  messageErreur = '';
  afficheEtat();
  let revoir = false;
  try {
    for (const f of L) {
      if (!dernieresVersions.has(f.id)) {
        // Nouvelle ligne : le numéro d'équipe est vérifié sur la liste, au cas où une autre personne vient d'en créer une
        const e = equipeDe(f);
        if (!demandes.some(x => x.e == f.e && dernieresVersions.has(x.id))) {
          const tous = await donnees.lireLignes(),
            pris = tous.filter(l => +l.r.NumEquipe == e.id && sansAccent(l.r.Title) != sansAccent(e.nom));
          if (pris.length) {
            const n = Math.max(...tous.map(l => +l.r.NumEquipe || 0), ...equipes.map(x => x.id)) + 1,
              a = e.id;
            demandes.forEach(x => {
              if (x.e == a) x.e = n;
            });
            if (equipeOuverte == a) equipeOuverte = n;
            if (equipeCadree == a) equipeCadree = n;
            historique.forEach(h => {
              if (h.cur == a) h.cur = n;
            });
            e.id = n;
            revoir = true;
          }
        }
        const env = ligneSharePoint(f),
          l = await donnees.creer(env),
          old = f.id;
        f.id = l.id;
        if (demandeOuverte == old) demandeOuverte = l.id;
        historique.forEach(h => {
          if (h.dem == old) h.dem = l.id;
        });
        if (navettes[old]) {
          navettes[l.id] = navettes[old];
          delete navettes[old];
        }
        if (brouillonsJournal[old]) {
          brouillonsJournal[l.id] = brouillonsJournal[old];
          delete brouillonsJournal[old];
        }
        lignesServeur.set(l.id, l.r);
        dernieresVersions.set(l.id, env);
        revoir = true;
      } else {
        const c = changementsDe(f);
        if (!c) continue;
        const b = lignesServeur.get(f.id),
          moi = {
            ...b
          };
        c.k.forEach(k => (moi[k] = c.n[k]));
        const z = await donnees.modifier(f.id, b, moi);
        lignesServeur.set(f.id, z.l.r);
        if (c.k.includes('Journal') || c.k.includes('Suivi')) rangeCopieJournal(f);
        // Ce qui a été saisi pendant l'enregistrement est gardé et partira au tour suivant
        const apres = ligneSharePoint(f),
          fin = {
            ...z.l.r
          };
        donnees.CHAMPS.forEach(k => {
          if (apres[k] !== c.n[k]) fin[k] = apres[k];
        });
        if (donnees.CHAMPS.some(k => fin[k] !== apres[k])) {
          remplaceDemande(f, fin);
          revoir = true;
        }
        const v = ligneSharePoint(f);
        donnees.CHAMPS.forEach(k => {
          if (apres[k] !== c.n[k]) v[k] = c.n[k];
        });
        dernieresVersions.set(f.id, v);
        if (z.conflits.length)
          message(
            `${equipeDe(f).nom} : modifié entre-temps${z.par ? ' par ' + z.par : ''} (${z.conflits.join(', ')}). La valeur déjà enregistrée est gardée.`
          );
      }
    }
    equipes.forEach(releveEcarts);
    noteHeure();
    enregistrementEnCours = false;
    afficheEtat();
    if (demandesAEnregistrer().length) planifieEnregistrement(0);
  } catch (e) {
    enregistrementEnCours = false;
    messageErreur = 'Non enregistré : ' + e.message;
    afficheEtat();
    message(messageErreur + ' Nouvel essai dans 30 secondes.');
    planifieEnregistrement(30000);
  }
  if (revoir && !saisieEnCours()) reaffiche();
}

// Remplace le contenu d'une demande (et de son équipe) par ce qui est enregistré
function remplaceDemande(f, r) {
  const e = equipeDe(f),
    n = donnees.versDemande(
      f.id,
      {
        ...r,
        NumEquipe: f.e
      },
      THEMATIQUES
    ),
    q = donnees.versEquipe({
      ...r,
      NumEquipe: f.e
    });
  Object.assign(f, n);
  const { docs, ...x } = q;
  Object.assign(e, x);
  placeEquipe(e);
}

// Lignes SharePoint vers équipes et demandes
function chargeDemandes(L) {
  lignesServeur = new Map();
  dernieresVersions = new Map();
  const an = new Map(equipes.map(e => [e.id, e]));
  equipes = [];
  demandes = [];
  L.sort((a, b) => (a.modif < b.modif ? 1 : -1));
  const num = l => Math.round(+l.r.NumEquipe || 0);
  let mx = Math.max(0, ...L.map(num));
  for (const l of L.filter(num).concat(L.filter(l => !num(l)))) {
    if (!l.r.Title) l.r.Title = 'Équipe à préciser';
    let e = num(l)
      ? equipes.find(x => x.id == num(l))
      : equipes.find(x => (l.r.FINESS && x.finess == l.r.FINESS) || sansAccent(x.nom) == sansAccent(l.r.Title));
    if (!e) {
      e = donnees.versEquipe({
        ...l.r,
        NumEquipe: num(l) || ++mx
      });
      const o = an.get(e.id);
      if (o && o.nom == e.nom) {
        e.docs = o.docs;
        e.dos = o.dos;
        e.docT = o.docT;
      }
      placeEquipe(e);
      equipes.push(e);
    }
    const f = donnees.versDemande(
      l.id,
      {
        ...l.r,
        NumEquipe: e.id
      },
      THEMATIQUES
    );
    demandes.push(f);
    lignesServeur.set(l.id, l.r);
  }
  demandes.forEach(f => dernieresVersions.set(f.id, ligneSharePoint(f)));
  equipes.forEach(releveEcarts);
  noteHeure();
}

// Renseignements d'équipe recopiés sur chaque demande : relève ceux qui diffèrent d'une ligne à l'autre
function releveEcarts(e) {
  const R = demandes.filter(f => f.e == e.id && lignesServeur.has(f.id)),
    val = (f, k) => String(lignesServeur.get(f.id)[k] ?? '').trim();
  e.ecarts =
    R.length < 2
      ? []
      : donnees.EQUIPE.filter(k => k != 'NumEquipe' && donnees.CHAMPS.includes(k) && new Set(R.map(f => val(f, k))).size > 1).map(
          k => ({
            k,
            v: R.map(f => ({
              id: f.id,
              a: anneeDossier(f),
              t: val(f, k)
            }))
          })
        );
}

// Version choisie : reprise dans l'équipe, puis écrite sur toutes ses lignes
function gardeVersion(e, k, t) {
  const R = demandes.filter(f => f.e == e.id);
  remplaceDemande(R[0], {
    ...ligneSharePoint(R[0]),
    [k]: t
  });
  R.forEach(f => {
    const v = dernieresVersions.get(f.id);
    if (v)
      dernieresVersions.set(f.id, {
        ...v,
        [k]: lignesServeur.get(f.id)[k]
      });
  });
  planifieEnregistrement();
}

// Relecture régulière de la liste, jamais pendant une saisie
async function relitListe() {
  if (donnees.demo || enregistrementEnCours || saisieEnCours() || document.hidden || demandesAEnregistrer().length) return;
  try {
    const L = await donnees.lireLignes();
    if (enregistrementEnCours || saisieEnCours() || demandesAEnregistrer().length) return;
    aujourdhui = donnees.auj();
    chargeDemandes(L);
    messageErreur = '';
    if (ecran == 'fiche' && !demandes.some(f => f.e == equipeOuverte)) {
      ecran = 'carte';
      equipeCadree = null;
    }
    if (carteCadree()) dessineFiltres();
    else reaffiche();
  } catch (e) {
    messageErreur = 'Relecture impossible : ' + e.message;
    afficheEtat();
  }
}
