// Lancement de l'appli et relecture régulière

addEventListener('beforeunload', ev => {
  if (window.FACNONENREGISTRE()) ev.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && demandesAEnregistrer().length) enregistre();
});
(async () => {
  try {
    const m = localStorage.getItem('fac-ambiance');
    if (m) document.documentElement.dataset.theme = m;
  } catch {}
  majAmbiance();
  const B = [...$$('header button'), $('#q'), $('#anb')];
  B.forEach(b => (b.disabled = !b.closest('.amb')));
  // À l'essai dans la démonstration : bouton maison et étapes en jalons (voir la fin de appli.css)
  document.documentElement.classList.toggle('essai', estDemo());
  $('#strip').hidden = true;
  try {
    const ouvert = Promise.all(['msp.json', 'communes.json'].map(u => fetch(u).then(r => r.json())));
    if (!donnees.demo) {
      await donnees.connexion();
      $('#main').innerHTML = '<p class="attente">Lecture de la liste…</p>';
      const [v, an] = await Promise.all([donnees.verifier(), donnees.annuaire().catch(() => [])]);
      annuaire = an;
      if (v.referents.length) referentsConnus = v.referents;
    }
    [mspRegion, positionsCommunes] = await ouvert;
    if (donnees.demo) {
      ({ E: equipes, F: demandes } = await fetch('demo/demo.json').then(r => r.json()));
      equipes.forEach(e => (e.finess = e.finess.replace(/ /g, '')));
    } else chargeDemandes(await donnees.lireLignes());
    if (!donnees.demo) {
      personnesFormees = {};
      donnees
        .lireFormes()
        .then(o => {
          personnesFormees = o;
          if (ecran == 'indic') reaffiche();
        })
        .catch(() => {});
    }
    B.forEach(b => (b.disabled = false));
    affiche();
    if (!donnees.demo) setInterval(relitListe, window.FACONFIG.rafraichir);
  } catch (e) {
    $('#main').innerHTML = `<div class="attente"
      ><p>${echappe(e.message)}</p><button class="btn" id="re">Réessayer</button></div
    >`;
    $('#re').onclick = () => location.reload();
  }
  let vuB = null;
  const verif = () =>
    fetch('version.json?' + Date.now(), {
      cache: 'no-store'
    })
      .then(r => r.json())
      .then(j => {
        if (j.v && j.v !== document.documentElement.dataset.version && j.v !== vuB && !window.FACNONENREGISTRE() && !saisieEnCours()) {
          try {
            if (sessionStorage.getItem('fac-v') == j.v) return;
            sessionStorage.setItem('fac-v', j.v);
          } catch {}
          location.reload();
        }
      })
      .catch(() => {});
  verif();
  setInterval(verif, 600000);
})();
