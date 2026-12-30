// Écran Carte

let menuAnneesOuvert = false;

// Remet les filtres de départ : dossiers en cours, toutes les années
function effaceFiltres() {
  filtres = {
    et: 0,
    st: 'En cours',
    q: '',
    y: []
  };
  $('#q').value = '';
  filtresTableau = {};
}

// Bandeau : étapes, statuts, année, recherche
function dessineFiltres() {
  const b = demandesFiltrees();
  afficheEtat();
  $('#pipe').className = 'net' + (filtres.et ? ' f' : '');
  $('#pipe').innerHTML = [1, 2, 3, 4]
    .map(
      n =>
        `<button data-et="${n}" style="${couleurEtape(n)}" aria-pressed="${filtres.et == n}"
          >${hexagone(b.filter(f => f.etape == n && f.statut == 'En cours').length)}${ETAPES[n]}</button
        >`
    )
    .join('');
  $('#ex').innerHTML = ['En cours', 'En attente', 'À préciser', 'Clos', 'Sans suite', '']
    .map(k => [k, b.filter(f => !k || f.statut == k).length])
    .filter(([k]) => !k || filtres.st == k || k == 'En cours' || demandes.some(f => f.statut == k))
    .map(
      ([k, n]) =>
        `<button data-st="${k}" aria-pressed="${filtres.st == k && !filtres.et}">${k || 'Tous'}<i>${n}</i></button>`
    )
    .join('');
  {
    const y = filtres.y;
    filtres.y = [];
    const t = demandesFiltrees(),
      A = +aujourdhui.slice(0, 4),
      L = [...new Set([String(A + 1), String(A), ...demandes.flatMap(f => [...anneesDemande(f)])])].sort().reverse();
    filtres.y = y;
    const foc = document.activeElement?.id,
      Y = y.slice().sort().reverse();
    $('#anb').innerHTML = `<span
        >${Y.length ? (Y.length > 2 ? Y.length + ' années' : Y.join(' et ')) : 'Toutes les années'}</span
      ><svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>`;
    $('#anb').className = Y.length ? 'on' : '';
    $('#anb').setAttribute('aria-expanded', menuAnneesOuvert);
    $('#anp').hidden = !menuAnneesOuvert;
    $('#anp').innerHTML =
      `<label><input type="checkbox" id="an-0" ${Y.length ? '' : 'checked'}><span>Toutes les années</span></label>` +
      L.map(
        a =>
          `<label
            ><input type="checkbox" id="an-${a}" value="${a}" ${y.includes(a) ? 'checked' : ''} /><span>${a}</span
            ><i>${t.filter(f => anneesDemande(f).has(a)).length}</i></label
          >`
      ).join('');
    if (/^an-/.test(foc || '')) $('#' + foc)?.focus();
  }
  $('#raz').classList.toggle(
    'off',
    !(filtres.et || filtres.y.length || filtres.q || filtres.st != 'En cours' || Object.values(filtresTableau).some(Boolean))
  );
  $$('#tabs button').forEach(t => t.setAttribute('aria-pressed', t.dataset.v == ecran));
  $('#strip').hidden = ecran == 'fiche' || ecran == 'indic';
}

/* Carte : focus sur le territoire de l'équipe */

// Longitude et latitude vers un point du dessin
const positionCarte = e => (e.X != null ? [e.X, e.Y] : [(e.lon - 1.36) * 0.64279 * 190, (51.12 - e.lat) * 190]);
const CADRE_REGION = [-8, -8, LARGEUR_CARTE + 16, HAUTEUR_CARTE + 16];
const HEXA_POINT = '-8,0 -4,-6.9 4,-6.9 8,0 4,6.9 -4,6.9';
let cadreActuel = [...CADRE_REGION];
let animationCarte;

// Dessine la carte et ses deux colonnes
function ecranCarte() {
  const l = demandesAffichees(),
    ids = [...new Set(l.map(f => f.e))];
  return `<div class="map"
    ><div class="L" id="mL"></div
    ><div class="M"
      ><svg class="r" id="svg" role="group" aria-label="Carte des équipes">
        ${DEPARTEMENTS.map(x => `<path class="dp" data-dep="${x[0]}" d="${x[4]}" />`).join('')}${ARRONDISSEMENTS.map((x, i) => `<path class="ar" id="ar${i}" d="${x[2]}" />`).join('')}
        <g id="dls">${DEPARTEMENTS.map(x => `<path class="dl" d="${x[4]}" />`).join('')}</g>
        <g id="lbs" aria-hidden="true"></g>
        <g id="dn">${DEPARTEMENTS.map(x => `<text class="dn" x="${x[2]}" y="${x[3]}">${x[1]}</text>`).join('')}</g>
        <g id="ms">
          ${mspRegion.map((m, i) => `<g class="mp ${filtres.q && !mspCorrespond(m) ? 'off' : ''}" data-m="${i}" data-x="${m.x}" data-y="${m.y}"><path d="M2.6 0 1.3-2.25-1.3-2.25-2.6 0-1.3 2.25 1.3 2.25Z" transform="translate(${m.dx * 6.6} ${m.dy * 6.6})" /></g>`).join('')}
        </g>
        ${ids
          .map(i => {
            const e = equipes.find(x => x.id == i);
            if (!e.lon) return '';
            const fs = l.filter(f => f.e == i),
              f = fs.find(f => f.statut == 'En cours') || fs[0],
              [x, y] = positionCarte(e);
            return `<g
              class="pin ${estActivee(f) && f.statut == 'En cours' ? '' : 'cr'}"
              tabindex="0"
              role="button"
              aria-label="${echappe(e.nom)}"
              data-pin="${i}"
              data-x="${x}"
              data-y="${y}"
              style="${couleurDemande(f)}"
              ><polygon class="z" points="13,0 6.5,-11.3 -6.5,-11.3 -13,0 -6.5,11.3 6.5,11.3" /><polygon
                class="o"
                points="${HEXA_POINT}" /><circle class="h" r="2"
            /></g>`;
          })
          .join('')}</svg
      ><div class="leg"
        ><span
          ><svg viewBox="-9 -8 18 16" class="pin">
            <polygon class="o" points="${HEXA_POINT}" />
            <circle class="h" r="2" /></svg
          >En cours</span
        ><span
          ><svg viewBox="-9 -8 18 16" class="pin cr"><polygon class="o" points="${HEXA_POINT}" /></svg>Sollicitation</span
        ><button data-msp aria-pressed="${mspVisibles}"
          ><svg viewBox="-4 -4 8 8" class="mp" style="width:9px">
            <path d="M2.6 0 1.3-2.25-1.3-2.25-2.6 0-1.3 2.25 1.3 2.25Z" /></svg
          >MSP</button
        ></div
      ><div id="tip" hidden></div></div
    ><div class="R" id="mR"
      >${l.map(f => carteDemande(f)).join('') || '<p class="mute" style="padding:18px">Aucune demande avec ces filtres.</p>'}</div
    ></div
  >`;
}

// Applique un cadrage et garde les hexagones à taille constante
function cadreCarte(v, bouge) {
  cadreActuel = v;
  const S = $('#svg');
  if (!S) return;
  S.setAttribute('viewBox', v.join(' '));
  const r = S.getBoundingClientRect(),
    k = Math.max(v[2] / (r.width || 1), v[3] / (r.height || 1));
  $$('.pin', S).forEach(p => p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y}) scale(${k * 1.35})`));
  $$('.mp', S).forEach(p => p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y}) scale(${k * 1.2})`));
  $$('.dn', S).forEach(t => (t.style.fontSize = 11 * k + 'px'));
  if (bouge) $('#lbs').innerHTML = '';
  else placeNoms(S, v, r, k);
}

// Noms des équipes rangés sur les bords de la carte, reliés à leur point par un trait
// Noms sur les bords : depuis le point, une oblique à 45°, puis une horizontale jusqu'au nom. Chaque hauteur est choisie pour éviter croisements, autres points et noms de départements
const largeurTexte = (() => {
  const x = document.createElement('canvas').getContext('2d');
  return t => {
    x.font = "10.5px 'Source Sans 3',system-ui,sans-serif";
    return x.measureText(t).width;
  };
})();

// Place les noms d'équipes sans qu'ils se chevauchent
function placeNoms(S, v, r, k) {
  const W = r.width * k,
    H = r.height * k,
    x0 = v[0] + v[2] / 2 - W / 2,
    y0 = v[1] + v[3] / 2 - H / 2,
    pt = r.width < 520,
    m = 10,
    P = $$('.pin', S)
      .filter(p => !pt || p.classList.contains('on'))
      .map(p => ({
        p,
        x: (+p.dataset.x - x0) / k,
        y: (+p.dataset.y - y0) / k,
        n: equipes.find(e => e.id == p.dataset.pin).commune
      }))
      .filter(o => o.x > 0 && o.x < r.width && o.y > 0 && o.y < r.height)
      .sort((a, b) => a.y - b.y),
    DN = $$('.dn', S).map(t => ({
      x: (+t.getAttribute('x') - x0) / k,
      y: (+t.getAttribute('y') - y0) / k - 3,
      w: largeurTexte(t.textContent) / 2 + 6
    })),
    cote = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    crois = (a, b, c, d) => cote(a, b, c) * cote(a, b, d) < 0 && cote(c, d, a) * cote(c, d, b) < 0,
    dist = (q, a, b) => {
      const u = b[0] - a[0],
        w = b[1] - a[1],
        L = u * u + w * w,
        z = L ? Math.max(0, Math.min(1, ((q.x - a[0]) * u + (q.y - a[1]) * w) / L)) : 0;
      return Math.hypot(q.x - a[0] - z * u, q.y - a[1] - z * w);
    },
    trait = (o, t) => {
      const b = Math.min(Math.abs(t - o.y), Math.max(0, Math.abs(o.a - o.x) - 10));
      return [
        [o.x, o.y],
        [o.x + o.d * b, t],
        [o.a, t]
      ];
    };
  for (const o of P) {
    o.d = o.x > r.width / 2 ? 1 : -1;
    o.X = o.d > 0 ? r.width - m : m;
    o.a = o.X - o.d * (largeurTexte(o.n) + 6);
  }
  // coût d'une hauteur : l'oblique doit se voir (26 px au moins) sans partir trop loin
  const cout = (o, t) => {
    const T = trait(o, t),
      e = Math.abs(t - o.y);
    let n = e < 26 ? (26 - e) * 0.6 : (e - 26) * 0.06;
    for (const q of P) {
      if (q == o) continue;
      for (const a of [0, 1]) {
        const z = dist(q, T[a], T[a + 1]);
        if (z < 13) n += 14 - z;
      }
      if (!q.T) continue;
      if (q.d == o.d && Math.abs(q.t - t) < 16) n += 200;
      for (const a of [0, 1]) {
        if (dist(o, q.T[a], q.T[a + 1]) < 13) n += 6;
        for (const b of [0, 1]) if (crois(T[a], T[a + 1], q.T[b], q.T[b + 1])) n += 30;
      }
    }
    for (const q of DN)
      if (
        Math.abs(q.y - t) < 9 &&
        Math.max(Math.min(T[1][0], T[2][0]), q.x - q.w) < Math.min(Math.max(T[1][0], T[2][0]), q.x + q.w)
      )
        n += 9;
    return n;
  };
  for (let tour = 0; tour < 5; tour++) {
    let ok = 0;
    for (const o of P) {
      let b = null,
        z = 1 / 0;
      for (let t = 18; t < r.height - 46; t += 4) {
        if (Math.abs(t - o.y) > 170) continue;
        const n = cout(o, t);
        if (n < z - 1e-6) {
          z = n;
          b = t;
        }
      }
      if (b != null && b !== o.t) {
        o.t = b;
        ok = 1;
      }
      o.t ??= o.y;
      o.T = trait(o, o.t);
    }
    if (!ok) break;
  }
  $('#lbs').innerHTML =
    `<g transform="translate(${x0} ${y0}) scale(${k})">` +
    P.map(o => {
      const [A, B, C] = o.T,
        u = Math.hypot(B[0] - A[0], B[1] - A[1]) > 1 ? B : C,
        L = Math.hypot(u[0] - A[0], u[1] - A[1]) || 1,
        e = Math.min(L, 11),
        q = z => z.map(i => i.toFixed(1)).join(' ');
      return `<g class="lb" data-l="${o.p.dataset.pin}" style="${o.p.getAttribute('style')}"
        ><path d="M${q([A[0] + ((u[0] - A[0]) / L) * e, A[1] + ((u[1] - A[1]) / L) * e])}L${q(B)}L${q(C)}" /><text
          x="${o.X}"
          y="${o.t + 3.4}"
          text-anchor="${o.d > 0 ? 'end' : 'start'}"
          style="font-size:10.5px;stroke-width:2.5px"
          >${echappe(o.n)}</text
        ></g
      >`;
    }).join('') +
    '</g>';
}

// Déplacement animé vers un cadrage
function deplaceCarte(to) {
  cancelAnimationFrame(animationCarte);
  const a = [...cadreActuel],
    t0 = performance.now();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return cadreCarte(to);
  const step = t => {
    const p = Math.min(1, (t - t0) / 480),
      q = 1 - (1 - p) ** 3;
    cadreCarte(p < 1 ? a.map((x, i) => x + (to[i] - x) * q) : to, p < 1);
    if (p < 1) animationCarte = requestAnimationFrame(step);
  };
  animationCarte = requestAnimationFrame(step);
}
function cadreTerritoire(x, y, st, go) {
  const S = $('#svg'),
    p = S.createSVGPoint();
  p.x = x;
  p.y = y;
  const i = ARRONDISSEMENTS.findIndex((_, i) => $('#ar' + i).isPointInFill(p));
  $$('.ar.on').forEach(a => a.classList.remove('on'));
  if (i < 0) {
    go([x - 105, y - 105, 210, 210]);
    return '';
  }
  const a = $('#ar' + i);
  a.classList.add('on');
  a.setAttribute('style', st);
  const b = a.getBBox(),
    w = Math.max(b.width, b.height, 95) * 2;
  go([b.x + b.width / 2 - w / 2, b.y + b.height / 2 - w / 2, w, w]);
  return ARRONDISSEMENTS[i][1];
}
let departementOuvert = null;
const boutonRegion = () =>
  `<button class="bk" data-home
    ><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>Toute la région</button
  >`;
const carteCadree = () => ecran == 'carte' && !!$('#svg')?.classList.contains('zoom');
const majBoutonRetour = () => {
  $('#back').hidden = !(historique.length || ecran != 'carte' || carteCadree());
};

// Zoom sur un département
function montreDepartement(k) {
  cadreEquipe(null);
  departementOuvert = k;
  const p = $(`.dp[data-dep="${k}"]`).getBBox(),
    m = 10;
  cancelAnimationFrame(animationCarte);
  deplaceCarte([p.x - m, p.y - m, p.width + 2 * m, p.height + 2 * m]);
  $('#svg').classList.add('zoom');
  majBoutonRetour();
  panneauDepartement(k);
}
function accueil() {
  filtres.q = $('#q').value = '';
  equipeCadree = null;
  historique = [];
  if (ecran == 'carte' && $('#svg') && !fenetre.open) {
    affiche();
  } else {
    ecran = 'carte';
    affiche();
  }
  scrollTo(0, 0);
}

// Zoom sur une MSP de l'annuaire
function cadreMsp(i) {
  mspChoisie = i;
  equipeCadree = null;
  const m = mspRegion[i],
    S = $('#svg');
  $$('.pin.on,.mp.on').forEach(p => p.classList.remove('on'));
  $$('#mR .it').forEach(x => x.classList.remove('on'));
  $(`.mp[data-m="${i}"]`)?.classList.add('on');
  S.classList.add('zoom');
  majBoutonRetour();
  const sec = cadreTerritoire(m.x, m.y, '--c:var(--ac)', deplaceCarte),
    t = equipes.find(e => e.finess.replace(/ /g, '') == m.f);
  $('#mL').innerHTML =
    boutonRegion() +
    `<h2>${echappe(m.n)}</h2
      ><p class="mute" style="margin:3px 0 12px">${echappe(m.c)} (${m.d})${sec ? ', secteur ' + echappe(sec) : ''}</p
      ><div class="row"
        >${t ? `<button class="btn ok" data-open="${t.id}">Ouvrir la fiche</button>` : `<button class="btn go" data-solm="${i}">Tracer une sollicitation</button>`}</div
      ><dl class="fa" style="margin-top:14px"
        >${ligneInfo('FINESS', m.f)}${ligneInfo('Adresse', m.a)}${ligneInfo('Commune', m.z + ' ' + m.c)}${ligneInfo('Ouverture FINESS', dateCourte(m.o))}</dl
      ><p class="mute" style="margin-top:12px"
        >${t ? '' : 'Aucune demande tracée pour cette équipe. '}Position à la commune, source FINESS.</p
      >`;
}
const boutonMsp = m =>
  `<button class="dr" data-m="${mspRegion.indexOf(m)}"><span>${echappe(m.n)}</span><em>${echappe(m.c)}</em></button>`;
function panneauDepartement(k) {
  const l = mspRegion.filter(m => m.d == k).sort((a, b) => a.c.localeCompare(b.c)),
    f = demandesAffichees().filter(f => equipeDe(f).dep == k);
  $('#mL').innerHTML =
    boutonRegion() +
    `<h2>${DEPARTEMENTS.find(x => x[0] == k)[1]}</h2
      ><p class="mute" style="margin:4px 0 14px">${pluriel(l.length, 'MSP', 'MSP')}, ${pluriel(f.length, 'demande')}</p
      >${l.map(boutonMsp).join('')}`;
}

// Zoom sur une équipe suivie
function cadreEquipe(id, jump) {
  equipeCadree = id;
  departementOuvert = null;
  if (mspChoisie != null) {
    $$('.mp.on').forEach(p => p.classList.remove('on'));
    mspChoisie = null;
  }
  const S = $('#svg');
  if (!S) return;
  const e = equipes.find(x => x.id == id),
    go = jump ? cadreCarte : deplaceCarte;
  $$('.ar.on').forEach(x => x.classList.remove('on'));
  $$('.pin').forEach(p => p.classList.toggle('on', p.dataset.pin == id));
  $$('#mR .it').forEach(x => x.classList.toggle('on', !!e && demandes.find(f => f.id == x.dataset.it).e == id));
  S.classList.toggle('zoom', !!e);
  majBoutonRetour();
  let sec = '';
  if (e && e.lon) {
    const [x, y] = positionCarte(e);
    sec = cadreTerritoire(x, y, $(`.pin[data-pin="${id}"]`)?.getAttribute('style') || '', go);
  } else go([...CADRE_REGION]);
  $('#mL').innerHTML = e ? boutonRegion() + panneauEquipe(e, sec) : panneauRegion();
}

// Colonne de droite : la région
function panneauRegion() {
  const l = demandesAffichees(),
    a = l.filter(f => alertes(f).length);
  return `<h2>Hauts-de-France</h2
    ><p class="mute" style="margin:4px 0 14px"
      >${pluriel(l.length, 'demande')},
      ${pluriel(new Set(l.map(f => f.e)).size, 'équipe')}${mspRegion.length ? ', ' + mspRegion.length + ' MSP' : ''}${a.length ? `, <span class="al">${a.length} en alerte</span>` : ''}</p
    ><div class="dr mute" style="font-size:12px"
      ><span>Département</span><span style="display:flex;gap:10px"><em>MSP</em><em>Demandes</em></span></div
    >${DEPARTEMENTS.map(x => [x, mspRegion.filter(m => m.d == x[0]).length, l.filter(f => equipeDe(f).dep == x[0]).length])
      .sort((a, b) => b[1] - a[1])
      .map(
        ([x, p, n]) =>
          `<button class="dr" data-dep="${x[0]}"
            ><span>${x[1]}</span
            ><span style="display:flex;gap:10px"><em>${p || ''}</em><em style="color:var(--ink)">${n || ''}</em></span></button
          >`
      )
      .join(
        ''
      )}${filtres.q ? (q => `<h3 style="margin:16px 0 4px">Dans FINESS, ${pluriel(q.length, 'MSP trouvée', 'MSP trouvées')}</h3>${q.slice(0, 15).map(boutonMsp).join('')}`)(mspRegion.filter(mspCorrespond)) : ''}<p
      class="mute"
      style="margin-top:14px"
      >Cliquez sur un département, une équipe ou une MSP pour cadrer son territoire.</p
    >`;
}
const ligneInfo = (l, v) => `<dt>${l}</dt><dd>${v ? echappe(v) : '<span class="vide">À renseigner</span>'}</dd>`;

// Colonne de droite : l'équipe choisie
function panneauEquipe(e, sec) {
  const fs = demandes.filter(f => f.e == e.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  return `<h2>${echappe(e.nom)}</h2
    ><p class="mute" style="margin:3px 0 12px">${echappe(e.commune)} (${e.dep})${sec ? ', secteur ' + echappe(sec) : ''}</p
    ><div class="row"><button class="btn ok" data-open="${e.id}">Ouvrir la fiche</button></div>
    <dl class="fa" style="margin-top:14px"
      >${ligneInfo('Effectif', effectif(e) ? pluriel(effectif(e), 'professionnel') : '')}${ligneInfo('Sites', sitesTexte(e))}${ligneInfo('Signature ACI', dateCourte(e.aci))}${ligneInfo('Forme juridique', formesTexte(e).join(', '))}${ligneInfo('Règlement intérieur', reglementTexte(e).filter(Boolean).join(', '))}${ligneInfo('Leader', personneParFonction(e, 'leadN', /leader|^gérance|porteur/i) || e.leader)}${ligneInfo('Coordination', coordinationTexte(e))}</dl
    >
    ${e.pro.length ? `<h3 class="st" style="margin-top:18px">Professions</h3>${barresProfessions(e)}` : ''}<h3
      class="st"
      style="margin-top:18px"
      >Demandes</h3
    >${fs.map(f => `<button class="dr" data-f="${f.id}"><span>${echappe(motifTexte(f, 'Motif à préciser'))}</span><span class="mute">${dateCourte(f.date)}</span></button>`).join('')}`;
}
const barresProfessions = e => {
  const m = Math.max(...e.pro.map(p => p[1]));
  return e.pro
    .map(
      p =>
        `<div class="pr"
          ><span>${echappe(p[0])}</span><s style="width:${(p[1] / m) * 100}%"></s><span>${p[1]}</span></div
        >`
    )
    .join('');
};
