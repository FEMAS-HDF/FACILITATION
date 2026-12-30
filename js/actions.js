// Clics, saisies, clavier et glisser-déposer

document.addEventListener('click', ev => {
  const b = ev.target.closest('button,[data-pin],.mp[data-m],[data-e],path[data-dep]');
  if (!b) return;
  const x = b.dataset;
  if ('x' in x) return fermeFenetre();
  if (x.m && b.closest('.amb')) return changeAmbiance(x.m);
  if (b.id == 'new') return FORMULAIRES.sol();
  if (b.id == 'undo') {
    actionAnnuler?.();
    $('#toast').hidden = true;
    return;
  }
  if (b.id == 'back') return revientEnArriere();
  if (b.id == 'logo') return accueil();
  if (x.v) {
    if (x.v != ecran) retientEcran();
    ecran = x.v;
    return affiche();
  }
  if (b.id == 'anb') {
    menuAnneesOuvert = !menuAnneesOuvert;
    return dessineFiltres();
  }
  if (b.id == 'raz') {
    filtres = {
      et: 0,
      st: 'En cours',
      q: '',
      y: []
    };
    $('#q').value = '';
    filtresTableau = {};
    return affiche();
  }
  if (b.id == 'colb') {
    choixColonnesOuvert = !choixColonnesOuvert;
    return affiche();
  }
  if (x.tc) {
    const c = colonnesTableau.find(c => c[0] == x.tc);
    c[1] = !c[1];
    gardeColonnes();
    return affiche();
  }
  if (x.tm) {
    const [k, d] = x.tm.split(' '),
      i = colonnesTableau.findIndex(c => c[0] == k),
      j = i + +d;
    if (j >= 0 && j < colonnesTableau.length) {
      [colonnesTableau[i], colonnesTableau[j]] = [colonnesTableau[j], colonnesTableau[i]];
      gardeColonnes();
    }
    affiche();
    return $(`[data-tm="${x.tm}"]`)?.focus();
  }
  if (b.id == 'colr') {
    colonnesTableau = colonnesParDefaut();
    gardeColonnes();
    return affiche();
  }
  if (x.tri) {
    triTableau = triTableau[0] == x.tri ? [x.tri, -triTableau[1]] : [x.tri, 1];
    return affiche();
  }
  if (x.et) {
    filtres.et = filtres.et == x.et ? 0 : +x.et;
    if (filtres.et) filtres.st = 'En cours';
    return affiche();
  }
  if ('st' in x) {
    filtres.st = x.st;
    filtres.et = 0;
    return affiche();
  }
  if ('home' in x) return cadreEquipe(null);
  if (x.pin) return cadreEquipe(+x.pin);
  if (x.m != null && !b.closest('.amb')) return cadreMsp(+x.m);
  if ('msp' in x) {
    mspVisibles = !mspVisibles;
    $('#svg').classList.toggle('nomsp', !mspVisibles);
    return b.setAttribute('aria-pressed', mspVisibles);
  }
  if (x.solm) return FORMULAIRES.sol(null, mspRegion[x.solm]);
  if (x.dep) return montreDepartement(x.dep);
  if (x.open) return ouvreDossier(x.open);
  if (x.it) {
    const f = demandes.find(f => f.id == x.it);
    if (fenetre.open) {
      fermeFenetre();
      return ouvreDossier(f.e, f.id);
    }
    return ecran == 'carte' ? cadreEquipe(f.e) : ouvreDossier(f.e, f.id);
  }
  if (x.y) {
    anneeIndicateurs = x.y;
    const p = scrollY;
    affiche();
    return scrollTo(0, p);
  }
  if (x.set) {
    const [t, l] = listesIndicateurs[x.set];
    return montreFenetre(
      `<h2>${echappe(t)}</h2
        ><p class="mute" style="margin-bottom:10px"
          >${pluriel(l.length, 'demande')}, ${pluriel(new Set(l.map(f => f.e)).size, 'équipe')}</p
        >${l.map(f => carteDemande(f)).join('')}`
    );
  }
  if (x.nt) {
    onglet = x.nt;
    const p = scrollY;
    affiche();
    return scrollTo(0, p);
  }
  if (x.d) {
    demandeOuverte = +x.d;
    passageModifie = null;
    onglet = 'suivi';
    return affiche();
  }
  if (x.f) {
    return ouvreDossier(demandes.find(f => f.id == x.f).e, x.f);
  }
  if (x.e) return ouvreDossier(x.e);
  if (x.doc)
    return message(
      donnees.demo ? 'Document fictif de la démonstration' : 'Adresse du document introuvable, passez par « Ouvrir le dossier »'
    );
  const f = demandeCourante();
  if (x.nm) {
    const o = navetteCourante(f);
    navettes[f.id] = prepareNavette(f, x.nm, o);
    const p = scrollY;
    affiche();
    return scrollTo(0, p);
  }
  if (x.go == 'add') return FORMULAIRES.sol(equipeCourante());
  if (x.go == 'activer') return FORMULAIRES.act();
  if (x.go == 'mail' || x.go == 'fmail') {
    const p = $('#pv'),
      c = p.cloneNode(true);
    c.querySelectorAll('.nc,.vd').forEach(q => q.remove());
    for (const m of c.querySelectorAll('[data-fm],[data-sy]'))
      for (const a of [
        'data-fm',
        'data-sy',
        'data-ph',
        'id',
        'contenteditable',
        'role',
        'aria-multiline',
        'aria-label',
        'title',
        'spellcheck'
      ])
        m.removeAttribute(a);
    c.querySelectorAll('.z').forEach(q => {
      const t = document.createElement('span');
      t.textContent = q.dataset.z;
      t.style.cssText = `color:${q.dataset.c};font-size:${Math.round(parseInt(q.style.width) * 0.72)}pt;line-height:1`;
      q.replaceWith(t);
    });
    c.querySelectorAll('*').forEach(q => {
      for (const a of ['data-r', 'data-l', 'data-h', 'class']) q.removeAttribute(a);
    });
    const fi = x.go == 'fmail',
      mt = fi ? '' : navetteCourante(f).mot.trim();
    return copieTexte(
      (mt
        ? `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#15202D"
            >${echappe(mt).replace(/\n/g, '<br>')}<br /><br
          /></div>`
        : '') + c.innerHTML,
      (mt ? mt + '\n\n' : '') + c.innerText,
      fi
        ? 'Fiche identité copiée, à coller dans un mail'
        : "Texte et fiche copiés. Une fois le mail parti, cliquez sur « Noter l'envoi »."
    );
  }
  if (x.go == 'motp') {
    const f = demandeCourante(),
      o = navetteCourante(f);
    delete o.mots?.[o.m];
    o.mot = mailPropose(f, o.m);
    if (f.br?.mots) {
      f.br.mots = {
        ...f.br.mots
      };
      delete f.br.mots[o.m];
    }
    planifieEnregistrement(900);
    return affiche();
  }
  if (x.go == 'envoi') {
    const m = navetteCourante(f).m,
      pz = navetteCourante(f).s.ret
        ? PIECES.filter((q, i) => piecesDemandees(equipeCourante(), f)[i]).map(q =>
            q[0]
              .toLowerCase()
              .replace(/\bars\b/, 'ARS')
              .replace(/\baci\b/, 'ACI')
          )
        : [];
    const E_ = equipeCourante(),
      av = f.br,
      cop = wordNavette(objetNavette(E_, f), navetteCourante(f).mot, $('#pv')),
      nc = cop && nomCopieNavette(aujourdhui, m);
    if (cop) {
      const q = k => Object.fromEntries(Object.entries(navetteCourante(f)[k] || {}).filter(([x]) => x != m));
      f.br = {
        mots: q('mots'),
        syn: q('syn')
      };
    }
    f.nv.push(envoiNavette(aujourdhui, m));
    noteSuivi(
      f,
      'Mail',
      'Fiche navette envoyée : ' +
        (m == 'Clôture' && !f.j.eval ? "proposition d'un échange pour le bilan" : MOMENTS[m].toLowerCase()) +
        (pz.length ? '. Pièces demandées : ' + pz.join(', ') : '')
    );
    delete navettes[f.id];
    const undo_ = () => {
      f.nv.pop();
      f.sv.splice(
        f.sv.findIndex(l => /navette envoyée/.test(l.t) && l.d == aujourdhui),
        1
      );
      f.br = av;
      delete navettes[f.id];
      if (cop && estDemo()) E_.docs = E_.docs.filter(x => x.n != nc);
      affiche();
    };
    if (cop) {
      if (estDemo()) {
        if (!E_.docs.some(x => x.n == nc))
          E_.docs.push({
            n: nc,
            x: 'docx',
            c: 'Navette',
            d: aujourdhui,
            y: anneeCopie(f),
            b: cop
          });
        affiche();
        return message('Envoi noté, copie rangée dans Documents', undo_);
      }
      affiche();
      message('Envoi noté dans la navette et dans le Suivi', undo_);
      rangeDocument(
        E_,
        f,
        new File([cop], nc + '.docx', {
          type: cop.type
        })
      )
        .then(() => message("Copie de la fiche rangée dans le dossier de l'équipe"))
        .catch(x => message('Envoi noté, mais copie non rangée : ' + x.message));
      return;
    }
    affiche();
    return message('Envoi noté dans la navette et dans le Suivi', undo_);
  }
  if (x.ret) {
    const z = f.nv.slice().sort((a, b) => (a.d < b.d ? 1 : -1))[0];
    if (x.ret == 'ok') {
      z.r = {
        d: aujourdhui,
        t: ''
      };
      delete z.raw;
      noteSuivi(f, 'Mail', "Retour de l'équipe sur la navette : conforme");
      affiche();
      return message('Retour noté');
    }
    return ouvreFenetre(
      '',
      `<h2>Correction demandée</h2
        ><div class="fg">${champLong('v-t', "Ce que l'équipe veut corriger ou ajouter", '', 4, 'required')}</div
        >${boutonsFenetre('Noter le retour')}`,
      () => {
        z.r = {
          d: aujourdhui,
          t: valeur('v-t')
        };
        delete z.raw;
        noteSuivi(f, 'Mail', "Retour de l'équipe sur la navette : à corriger");
        f.act.push({
          q: 'FEMAS',
          t: 'Reprendre la navette : ' + valeur('v-t')
        });
        fermeFenetre();
        affiche();
        message('Retour noté, action ajoutée');
      }
    );
  }
  const gard = (fn, foc) => {
    const y = scrollY;
    fn();
    affiche();
    scrollTo(0, y);
    if (foc)
      $(foc)?.focus({
        preventScroll: true
      });
  };
  if (x.jp) return gard(() => (passageModifie = +x.jp), '#e-rec');
  if ('jx' in x) return gard(() => (passageModifie = null));
  if (x.go == 'jword') return telechargeJournal(equipeCourante(), f);
  if ('nv0' in x) {
    scrollTo(0, 0);
    return $('#s-txt').focus({
      preventScroll: true
    });
  }
  if (x.lit) {
    onglet = 'jo';
    passageModifie = null;
    affiche();
    const z = $('#jp' + x.lit);
    z.scrollIntoView({
      block: 'center'
    });
    return z.focus({
      preventScroll: true
    });
  }
  if (x.jdel) {
    const c = f.sv.splice(+x.jdel, 1)[0];
    gard(() => (passageModifie = null));
    copieJournalDemo(f);
    return message('Passage supprimé', () => {
      f.sv.splice(+x.jdel, 0, c);
      copieJournalDemo(f);
      affiche();
    });
  }
  if (x.ct) return FORMULAIRES.ctc(+x.ct);
  if (x.delct) {
    const e = equipeCourante(),
      c = e.ct.splice(+x.delct, 1)[0];
    fermeFenetre();
    affiche();
    return message('Contact retiré', () => {
      e.ct.splice(+x.delct, 0, c);
      affiche();
    });
  }
  if (x.act) {
    const a = f.act.splice(+x.act, 1)[0];
    noteSuivi(f, 'Note', 'Fait : ' + a.t);
    affiche();
    return message('Action faite, ajoutée au Suivi');
  }
  if (x.dos) return creeDossierEquipe(equipeCourante(), x.dos);
  if (x.go == 'impr') return window.print();
  if (x.go == 'fobj') return copieTexte('', objetIdentite(equipeCourante()), 'Objet copié');
  if (x.go == 'cobj') return copieTexte('', objetNavette(equipeCourante(), f), 'Objet copié');
  if (FORMULAIRES[x.go]) return FORMULAIRES[x.go]();
  if (x.suite) return FORMULAIRES.suite(x.suite);
  if (x.fait) {
    const e = f.ech[x.fait];
    e.ok = 1;
    noteSuivi(f, e.k || 'Note', e.o);
    if (RECONNAIT_BILAN.test(e.o) && !f.j.eval) f.j.eval = e.d <= aujourdhui ? e.d : aujourdhui;
    affiche();
    message('Échéance faite, ajoutée au Suivi');
  }
  if (x.j) return FORMULAIRES.jalon(x.j);
});
document.addEventListener('mousemove', ev => {
  const t = $('#tip');
  if (!t) return;
  const p = ev.target.closest?.('.mp[data-m]');
  t.hidden = !p;
  if (p) {
    const m = mspRegion[p.dataset.m],
      r = $('.map .M').getBoundingClientRect();
    t.textContent = m.n + ', ' + m.c;
    t.style.left = ev.clientX - r.left + 'px';
    t.style.top = ev.clientY - r.top + 'px';
  }
});
document.addEventListener('dblclick', ev => {
  const b = ev.target.closest('#mR [data-it],[data-pin]');
  if (b) ouvreDossier(b.dataset.pin || demandes.find(f => f.id == b.dataset.it).e, b.dataset.it);
});
document.addEventListener('keydown', ev => {
  if (ev.key == 'Escape' && !fenetre.open && carteCadree()) return revientEnArriere();
  if ((ev.key == 'Enter' || ev.key == ' ') && ev.target.matches('.pin,tr[data-e]')) {
    ev.preventDefault();
    ev.target.matches('.pin') ? cadreEquipe(+ev.target.dataset.pin) : ouvreDossier(ev.target.dataset.e, ev.target.dataset.f);
  }
});

// Carte : ce qui est survolé (ou atteint au clavier) dans les listes s'allume sur la carte
const eclaireCarte = b => {
  $$('#svg .lum').forEach(q => q.classList.remove('lum'));
  if (!b) return;
  const x = b.dataset,
    e = x.it || x.f ? demandes.find(f => f.id == (x.it || x.f))?.e : x.open || x.pin;
  if (x.dep) {
    const i = DEPARTEMENTS.findIndex(z => z[0] == x.dep);
    $(`#svg .dp[data-dep="${x.dep}"]`)?.classList.add('lum');
    $$('#dls .dl')[i]?.classList.add('lum');
  } else if (x.m != null) {
    const q = $(`#svg .mp[data-m="${x.m}"]`);
    if (q) {
      q.classList.add('lum');
      q.parentNode.append(q);
    }
  } else if (e) $(`#svg .pin[data-pin="${e}"]`)?.classList.add('lum');
};
for (const t of ['mouseover', 'focusin'])
  document.addEventListener(t, ev => {
    if (ecran == 'carte' && ev.target.closest) eclaireCarte(ev.target.closest('#mL button,#mR .it'));
  });

// La colonne Journal accepte 63 999 caractères par demande : au-delà, rien n'est ajouté et le texte reste dans la zone de saisie
const journalPlein = (f, r, sauf) =>
  f.sv.reduce(
    (n, l, i) => n + (i === sauf ? 0 : (l.r || '').length + (l.t || '').length + 160),
    (f.perdus || []).join('').length
  ) +
    r.length >
  60000;
document.addEventListener('submit', ev => {
  const f = demandeCourante();
  if (/^f[se]$/.test(ev.target.id)) {
    const z = $(ev.target.id == 'fs' ? '#s-rec' : '#e-rec');
    if (z.value.trim().length > MAX_RECIT) {
      ev.preventDefault();
      z.focus();
      return message(`Texte trop long : ${MAX_RECIT} caractères au plus. Raccourcir, ou ranger le texte dans un document`);
    }
  }
  if (
    /^f[se]$/.test(ev.target.id) &&
    journalPlein(f, valeur(ev.target.id == 'fs' ? 's-rec' : 'e-rec'), ev.target.id == 'fe' ? passageModifie : -1)
  ) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    return message("Journal plein pour cette demande : déposer ce document dans le dossier et n'écrire ici que l'essentiel");
  }
  if (ev.target.id == 'fs') {
    ev.preventDefault();
    const k = $('[name=s-ty]:checked').value,
      t = valeur('s-txt'),
      dt = valeur('s-date'),
      H = +valeur('s-h') || 0;
    if (dt > aujourdhui) {
      f.ech.push({
        d: dt,
        o: t,
        k
      });
      message('Échéance ajoutée');
    } else {
      noteSuivi(f, k, t, H, dt);
      Object.assign(
        f.sv.find(l => l.d == dt && l.k == k && l.t == t && !l.a),
        {
          r: valeur('s-rec'),
          p: valeur('s-pr'),
          a: auteurCourant()
        }
      );
      copieJournalDemo(f);
      message('Passage ajouté, suivi à jour');
    }
    delete brouillonsJournal[f.id];
    const p = scrollY;
    affiche();
    scrollTo(0, p);
    $('#s-txt').focus();
  }
  if (ev.target.id == 'fe') {
    ev.preventDefault();
    const p = f.sv[passageModifie],
      q = {
        d: valeur('e-date'),
        k: $('[name=e-ty]:checked').value,
        t: valeur('e-txt'),
        h: +valeur('e-h') || 0,
        p: valeur('e-pr'),
        r: valeur('e-rec'),
        a: p.a || auteurCourant()
      };
    if (p.a) ((q.ma = auteurCourant()), (q.md = aujourdhui));
    f.sv[passageModifie] = q;
    f.sv.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
    passageModifie = null;
    const y = scrollY;
    affiche();
    scrollTo(0, y);
    copieJournalDemo(f);
    message('Passage modifié');
  }
  if (ev.target.id == 'fa') {
    ev.preventDefault();
    f.act.push({
      q: valeur('k-q'),
      t: valeur('k-t')
    });
    const p = scrollY;
    affiche();
    scrollTo(0, p);
    $('#k-t').focus();
  }
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (/^[se]-rec$/.test(t.id)) {
    const z = $('#' + t.id[0] + '-nb');
    if (z) {
      z.textContent = compteurRecit(t.value);
      const o = t.value.trim().length > MAX_RECIT;
      z.classList.toggle('tr', o);
      $('#' + t.id[0] + '-tl').hidden = !o;
    }
  }
  if (fenetre.contains(t) && t.id) {
    brouillonFenetre[t.type == 'radio' ? t.name : t.id] = t.type == 'checkbox' ? t.checked : t.value;
    if (t.id == 'n-eq') signaleEquipeConnue();
  }
  if (t.name == 'e-ty') $('#e-lab').textContent = t.value;
  if (['s-txt', 's-rec', 's-pr'].includes(t.id)) (brouillonsJournal[demandeCourante().id] ??= {})[t.id] = t.value;
  if (t.name == 's-ty') {
    typeSaisi = t.value;
    $('#s-lab').textContent = typeSaisi;
    if (!$('#s-rec')) $('#s-txt').placeholder = INVITES_SAISIE[typeSaisi];
    $('#s-txt').focus();
  }
  if (t.id == 's-date') {
    $('#s-go').textContent = t.value > aujourdhui ? 'Planifier' : 'Ajouter';
    if ($('#s-rec')) {
      $('#s-plus').hidden = $('#s-pr').hidden = t.value > aujourdhui;
    }
  }
  if (t.dataset.up) return void deposeFichiers(equipeCourante(), t.dataset.up, [...t.files]);
  if (t.dataset.rat && t.value) return void rattacheDossier(equipeCourante(), t.dataset.rat, t.value);
  if (t.id == 'q') {
    filtres.q = t.value;
    affiche();
  }
  if (t.id == 'f-note') {
    demandeCourante().note = t.value;
    planifieEnregistrement(900);
  }
  if (t.dataset.sy) {
    const o = navetteCourante(demandeCourante()),
      v = t.innerText.trim();
    (o.syn ??= {})[o.m] = v;
    gardeTextesNavette(demandeCourante());
    planifieEnregistrement(900);
    t.closest('.bl').classList.toggle('vd', !v);
    if (!v) t.textContent = '';
  }
  if (t.dataset.fm) {
    const f = demandeCourante(),
      q = $$('#pv [data-fm]').map(x => x.innerText.trim().replace(/\n+/g, '\n'));
    f.form = ecritDemandeFormulee(q);
    t.closest('tr').classList.toggle('vd', !t.innerText.trim());
    if (!t.innerText.trim()) t.textContent = '';
    $('#pv .nc:not(.np)')?.remove();
    planifieEnregistrement(900);
  }
  if (t.dataset.fik) {
    const e = equipeCourante();
    rubriquesIdentite(e)[t.dataset.fik] = t.checked;
    $('#pv').innerHTML = ficheIdentite(e);
  }
  if (t.dataset.pc) {
    piecesDemandees(equipeCourante(), demandeCourante())[t.dataset.pc] = t.checked;
    $('#pv').innerHTML = ficheNavette(equipeCourante(), demandeCourante());
  }
  if (t.id == 'nv-mot' || t.dataset.sec) {
    const o = navetteCourante(demandeCourante());
    if (t.dataset.sec) {
      o.s[t.dataset.sec] = t.checked;
      $('#pv').innerHTML = ficheNavette(equipeCourante(), demandeCourante());
      $('.pcs').hidden = !o.s.ret || o.m == 'Clôture';
      for (const l of $$('.op>label')) {
        const k = $('input', l).dataset.sec,
          sp = $('span', l);
        $('small', sp)?.remove();
        if (o.s[k] && k != 'coo' && !blocsNavette(equipeCourante(), demandeCourante())[k])
          sp.insertAdjacentHTML('beforeend', ' <small>vide</small>');
      }
    } else {
      o.mot = t.value;
      (o.mots ??= {})[o.m] = o.mot;
      gardeTextesNavette(demandeCourante());
      planifieEnregistrement(900);
      const z = $('[data-go=motp]');
      if (z) z.hidden = o.mot == mailPropose(demandeCourante(), o.m);
    }
  }
});
document.addEventListener('change', ev => {
  const c = ev.target;
  if (c.closest?.('#anp')) {
    filtres.y = c.id == 'an-0' ? [] : c.checked ? [...filtres.y, c.value] : filtres.y.filter(a => a != c.value);
    return affiche();
  }
});

// Le menu des années se ferme d'un clic ailleurs ou avec Échap
document.addEventListener('pointerdown', ev => {
  if (menuAnneesOuvert && !ev.target.closest('#fy')) {
    menuAnneesOuvert = false;
    dessineFiltres();
  }
});
document.addEventListener(
  'keydown',
  ev => {
    if (ev.key == 'Escape' && menuAnneesOuvert) {
      menuAnneesOuvert = false;
      dessineFiltres();
      $('#anb').focus();
      ev.stopImmediatePropagation();
    }
  },
  true
);
document.addEventListener('change', ev => {
  const k = ev.target.dataset?.fc;
  if (k) {
    filtresTableau[k] = ev.target.value;
    affiche();
  }
});
fenetre.addEventListener('cancel', () => (brouillonFenetre = {}));
document.fonts?.ready.then(() => ecran == 'carte' && $('#svg') && cadreCarte(cadreActuel));
addEventListener('resize', () => ecran == 'carte' && cadreCarte(cadreActuel));
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', majAmbiance);
const observateurBouton = new MutationObserver(majAmbiance);
observateurBouton.observe(document.documentElement, {
  attributeFilter: ['data-theme']
});
let carteDeplacee;
document.addEventListener('dragstart', ev => (carteDeplacee = ev.target.dataset?.it));
document.addEventListener('dragover', ev => {
  const c = ev.target.closest?.('.col');
  $$('.col.ov').forEach(x => x != c && x.classList.remove('ov'));
  if (c && +c.dataset.col) {
    ev.preventDefault();
    c.classList.add('ov');
  }
});
document.addEventListener('drop', ev => {
  const c = ev.target.closest?.('.col'),
    f = demandes.find(x => x.id == carteDeplacee);
  if (!c || !f) return;
  ev.preventDefault();
  const n = +c.dataset.col,
    o = f.etape;
  if (!n || n == o) return affiche();
  if (!estActivee(f)) {
    affiche();
    return message("Activez d'abord la facilitation depuis la fiche");
  }
  f.etape = n;
  noteSuivi(f, 'Note', `Étape ${ETAPES[o]} → ${ETAPES[n]}`);
  const l = f.sv[0];
  affiche();
  message(`${equipeDe(f).nom} : ${ETAPES[o]} → ${ETAPES[n]}`, () => {
    f.etape = o;
    f.sv = f.sv.filter(z => z != l);
    affiche();
  });
});
