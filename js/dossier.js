// Écran d'un dossier : en-tête, étapes, onglets, suivi

/* Fiche */

// Demande et équipe affichées
const demandeCourante = () => demandes.find(x => x.id == demandeOuverte);
const equipeCourante = () => equipes.find(x => x.id == equipeOuverte);

// Équipe suivie plusieurs fois : l'en-tête dit quelle facilitation est ouverte et propose les autres. Une seule demande : rien ne s'affiche
const anneeFacilitation = f => (f.date || f.sv.reduce((m, l) => (l.d && (!m || l.d < m) ? l.d : m), '')).slice(0, 4);
const nomFacilitation = (f, fs) => {
  const a = anneeFacilitation(f),
    t = (estActivee(f) ? 'facilitation' : 'demande') + (a ? ' de ' + a : ' non datée');
  return fs.some(x => x != f && anneeFacilitation(x) == a) ? t + ', ' + motifTexte(f, 'motif à préciser').toLowerCase() : t;
};

// Mention « facilitation de AAAA, voir aussi… »
const autresFacilitations = (f, fs) =>
  fs.length < 2
    ? ''
    : `<span class="qf"
        ><b>${echappe(nomFacilitation(f, fs))}</b> voir aussi
        ${fs
          .filter(x => x != f)
          .map(x => `<button class="lk" data-d="${x.id}">${echappe(nomFacilitation(x, fs))}</button>`)
          .join(', ')}</span
      >`;

// Écran complet d'un dossier
function ecranDossier() {
  const e = equipeCourante(),
    fs = demandes.filter(f => f.e == equipeOuverte).sort((a, b) => (a.date < b.date ? 1 : -1)),
    f = fs.find(x => x.id == demandeOuverte) || fs.find(x => x.statut == 'En cours') || fs[0];
  demandeOuverte = f.id;
  const J_ = true;
  onglet = ANCIENS_ONGLETS[onglet] || onglet;
  const a = alertes(f).filter(x => x != 'Échéance dépassée'),
    court = f.parcours != 'Complet',
    js = JALONS.filter(j => !court || ['demande', 'regulation', 'cloture'].includes(j[0])),
    n = prochaineEcheance(f),
    wait = !estActivee(f) && f.statut == 'En cours',
    nx = js.find(j => !f.j[j[0]]),
    cnt = {
      cont: e.ct.length,
      docs: e.docs.length,
      autres: e.aut.length,
      facs: fs.length
    },
    sg = navetteConseillee(f);
  // Frise et point de situation : en tête de la fiche dans la vraie appli, dans l'onglet Suivi seulement dans la nouvelle organisation
  const BD = `<div class="tl cp"
      ><div class="g" style="--n:${js.length}"
        >${court ? '' : [1, 2, 3, 4].map(k => `<div class="ph p${k} ${f.etape >= k || (f.statut != 'En cours' && js.some(j => j[3] == k && f.j[j[0]])) ? '' : 'no'}" style="${couleurEtape(k)};grid-column:span ${js.filter(j => j[3] == k).length}">${ETAPES[k]}</div>`).join('')}</div
      ><div class="g" style="--n:${js.length}"
        >${js.map(([k, t, , g]) => `<div class="nd ${f.j[k] ? 'ok' : nx && nx[0] == k && f.statut == 'En cours' ? 'nx' : ''}" style="${couleurEtape(g)}">${hexagone(f.j[k] ? 'ok' : '', f.j[k] ? 'full' : nx && nx[0] == k && f.statut == 'En cours' ? '' : 'todo')}${t}<br />${f.j[k] ? `<span class="mute">${dateCourte(f.j[k])}</span>` : f.statut == 'En cours' && k != 'cloture' && (estActivee(f) || k == 'regulation') ? `<button data-j="${k}">Dater</button>` : ''}</div>`).join('')}</div
      ></div
    >
    <div class="now" style="${couleurDemande(f)}"
      ><p class="s">${echappe(f.point) || (wait ? 'Sollicitation tracée, suite à donner' : 'Point de situation à écrire')}</p>${
        wait
          ? `<div class="row"
              ><button class="btn go" data-go="activer">Activer</button
              ><button class="btn" data-suite="Conseil donné">Conseil donné</button
              ><button class="btn" data-suite="Orientée">Orienter</button
              ><button class="btn" data-suite="Sans suite">Sans suite</button></div
            >`
          : `<div class="q"
                >${icone('main')}<span
                  ><small>${f.statut == 'En cours' ? 'La main' : 'Issue'}</small
                  >${echappe(f.statut == 'En cours' ? f.main : f.sol || f.statut)}</span
                ></div
              >${
                n
                  ? `<div class="q ${n.d < aujourdhui ? 'al' : ''}"
                      >${icone('cal')}<span
                        ><small>${n.d < aujourdhui ? 'Dépassée' : 'Prochaine échéance'}</small>${dateCourte(n.d)}</span
                      ></div
                    >`
                  : ''
              }${a.length ? `<div class="q al">${icone('al')}<span>${echappe(a[0])}</span></div>` : ''}<button
                class="ib"
                data-go="point"
                aria-label="Mettre à jour"
                title="Mettre à jour"
                >${icone('Note')}</button
              >`
      }</div
    >`;
  return `<div class="fh"
      ><h2>${echappe(e.nom)}</h2>${autresFacilitations(f, fs)}<span class="mute"
        >${echappe(e.commune)} (${e.dep})${effectif(e) ? ', ' + pluriel(effectif(e), 'professionnel') : ''}</span
      ><span class="etq" style="${couleurDemande(f)}"
        >${hexagone(f.statut == 'En cours' ? f.etape : '')}${f.statut == 'En cours' ? ETAPES[f.etape] : echappe(f.statut)}</span
      ><div class="row"
        ><button class="btn" data-go="demande">Modifier la demande</button
        ><button class="btn" data-go="add">Nouvelle facilitation</button
        >${estActivee(f) && f.statut == 'En cours' ? '<button class="btn" data-go="clore">Clôturer</button>' : ''}</div
      ></div
    >
    ${fs.length > 1 && false ? `<div class="dm">${fs.map(x => `<button data-d="${x.id}" aria-pressed="${x == f}" style="${couleurDemande(x)}">${hexagone('', 'full')}${echappe(motifTexte(x, 'Demande'))}, ${dateCourte(x.date)}</button>`).join('')}</div>` : ''}

    <div class="ong cl et" style="${couleurDemande(f)}" role="tablist" aria-label="Dossier"
      >${ONGLETS.map(([k, t]) => `<span class="${onglet == k ? 'on' : ''} ${k == 'nav' ? 'oga' : k == 'fid' ? 'ogb' : ''}"><button role="tab" data-nt="${k}" aria-selected="${onglet == k}">${hexagone('', 'full')}${t}${k == 'docs' && e.docs.length ? (n => `<i class="nb" title="${pluriel(n, 'document')}">${n}</i>`)(new Set(sansCopies(e.docs).map(x => x.n + '|' + (x.p || '').replace(/\/?pdf$/i, ''))).size) : k == 'nav' && sg ? '<em>à envoyer</em>' : k == 'equ' && true && e.ecarts?.length ? '<em class="ecm">à vérifier</em>' : ''}</button></span>`).join('')}</div
    ><div class="fi fo"
      ><div class="vc" role="tabpanel"
        >${onglet == 'suivi' ? `<div class="tete">${BD}</div>` : ''}${PANNEAUX[onglet](e, f, fs)}</div
      ></div
    >`;
}
const PANNEAUX = {
  // Notes internes (notI) : lues et modifiées ici seulement. Ne jamais les reprendre dans navB, navH, la copie du mail, l'impression, le Suivi ou les indicateurs.
  suivi: (e, f) => {
    const up = f.ech.filter(x => !x.ok).sort((a, b) => (a.d < b.d ? -1 : 1));
    return ` <div class="sv2"
      ><div
        >${up.length ? `<h3 class="st">À venir</h3>${up.map(x => `<div class="jl ${x.d < aujourdhui ? 'late' : ''}">${icone(x.k, x.k)}<span>${dateCourte(x.d)}</span><span>${echappe(x.o)}</span><button class="btn" data-fait="${f.ech.indexOf(x)}">Fait</button></div>`).join('')}<div style="height:18px"></div>` : ''}<h3
          class="st"
          >Réalisé, ${dureeTexte(heuresTotales(f))}</h3
        >${f.sv.map((l, i) => `<button class="jl jb ${['Travail interne', 'Note'].includes(l.k) ? 'int' : ''}" data-lit="${i}" title="Lire dans le journal">${icone(l.k, l.k)}<span class="mute">${dateCourte(l.d)}</span><span>${echappe(l.t || l.k)}</span><span class="mute">${l.h ? dureeTexte(l.h) : ''}</span></button>`).join('') || '<p class="mute">Se remplit avec le journal</p>'}</div
      >
      <div
        ><h3 class="st">À faire</h3>${
          bilanPropose(f)
            ? `<div class="bp ${bilanPropose(f) < aujourdhui ? 'late' : ''}"
                ><span
                  >Bilan avec l'équipe${etatBilan(f).k == 'propose' ? ', proposé le ' + dateCourte(etatBilan(f).d) : ''}<small
                    >À prévoir vers le ${dateCourte(bilanPropose(f))}, trois mois après le plan d'action</small
                  ></span
                ><button class="btn" data-go="bilan">Fixer la date</button></div
              >`
            : ''
        }${
          f.act
            .map(
              (x, i) =>
                `<button class="td" data-act="${i}" title="Marquer comme fait"
                  ><i></i><span>${echappe(x.t)}<small>${echappe(x.q)}</small></span></button
                >`
            )
            .join('') || (bilanPropose(f) ? '' : '<p class="mute">Rien en attente</p>')
        }<form class="li" id="fa" style="margin-top:10px"
          ><select id="k-q" aria-label="Qui"
            ><option>FEMAS</option
            ><option>Équipe</option></select
          ><input
            class="w"
            id="k-t"
            placeholder="Nouvelle action"
            aria-label="Nouvelle action"
            autocomplete="off"
            required
            style="flex-basis:110px" /></form
        ><div class="ni" style="margin-top:24px"
          ><h3 class="st">À garder en tête</h3
          ><textarea
            id="f-note"
            class="nin"
            rows="4"
            spellcheck="true"
            aria-label="À garder en tête"
            placeholder="Points de vigilance"
          >
${echappe(f.note || '')}</textarea
          ><p style="margin:5px 0 0">Réservé à la FEMAS, absent de la fiche navette</p></div
        ></div
      ></div
    >`;
  },
  jo: (e, f) => panneauJournal(e, f),
  equ: (e, f, fs) => panneauEcarts(e) + panneauCarteIdentite(e, f, fs),
  fid: e => panneauIdentite(e),
  nav: (e, f) => {
    if (!estActivee(f))
      return `<h3 class="st">Fiche navette</h3><p>La navette commence à l'activation de la facilitation.</p>`;
    const o = navetteCourante(f),
      sg = navetteConseillee(f),
      l = f.nv.slice().sort((a, b) => (a.d < b.d ? -1 : 1)),
      z = l[l.length - 1],
      att = z && !z.r;
    return `<div class="mo" role="group" aria-label="Moment de la navette" style="--c:var(--e1)"
        >${['Activation', 'Étape', 'Clôture']
          .map(m => {
            const a = l.filter(x => x.m == m),
              u = a[a.length - 1];
            return `<button data-nm="${m}" style="${couleurEtape(etapeNavette(f, m))}" aria-pressed="${o.m == m}"
              >${hexagone(u?.r ? 'ok' : '', u ? 'full' : sg == m ? '' : 'todo')}<span
                ><b>${MOMENTS[m]}</b
                >${sg == m ? '<em>à envoyer</em>' : u ? (u.r ? `<small>envoyée ${dateCourte(u.d)}<br />retour ${dateCourte(u.r.d)}</small>` : `<small>envoyée ${dateCourte(u.d)}<br />retour attendu</small>`) : '<small>pas encore envoyée</small>'}</span
              ></button
            >`;
          })
          .join('')}</div
      >
      ${
        o.m == 'Clôture'
          ? (b =>
              `<div class="nt2"
                ><p>Bilan avec l'équipe : <b>${bilanTexte(f)}</b></p
                >${b.k == 'fait' ? '' : `<button class="btn" data-go="bilan">${b.k == 'prevu' ? 'Changer la date' : 'Fixer la date'}</button><button class="btn" data-j="eval">Bilan fait</button>`}</div
              >`)(etatBilan(f))
          : ''
      }
      ${att ? `<div class="nt2"><p>L'équipe a-t-elle répondu à la navette du ${dateCourte(z.d)} ?</p><button class="btn" data-ret="ok">C'est conforme</button><button class="btn" data-ret="non">Elle demande une correction</button></div>` : z && z.r.t ? `<div class="nt2"><p>Dernier retour de l'équipe : ${echappe(z.r.t)}</p></div>` : ''}
      ${
        l.some(x => copieEnvoyee(e, x) >= 0)
          ? `<p class="cop"
              >Copies des fiches envoyées :
              ${l
                .filter(x => copieEnvoyee(e, x) >= 0)
                .map(x =>
                  lienDocument(
                    e.docs[copieEnvoyee(e, x)],
                    copieEnvoyee(e, x),
                    'lk',
                    echappe(MOMENTS[x.m] + ' du ' + dateCourte(x.d))
                  )
                )
                .join(', ')}</p
            >`
          : ''
      }<div class="nv"
        ><div class="op" role="group" aria-label="Contenu de la fiche"
          ><h3 class="st">Afficher</h3>${ordreRubriques(f, o.m)
            .map(
              (k, i) =>
                (i == rubriquesCochees(f, o.m).length ? '<h3 class="st" style="margin-top:14px">Ajouter au besoin</h3>' : '') +
                `<label
                  ><input type="checkbox" id="nv-${k}" data-sec="${k}" ${o.s[k] ? 'checked' : ''} /><svg
                    viewBox="-9.5 -8.5 19 17"
                    aria-hidden="true"
                  >
                    <polygon points="9,0 4.5,-7.8 -4.5,-7.8 -9,0 -4.5,7.8 4.5,7.8" />
                    <path d="M-3.6.2-1 2.8 3.8-2.6" /></svg
                  ><span
                    >${nomRubrique(o.m, k)}${o.s[k] && k != 'coo' && !blocsNavette(e, f)[k] ? ' <small>vide</small>' : ''}</span
                  ></label
                >`
            )
            .join('')}<div class="pcs" ${o.s.ret && o.m != 'Clôture' ? '' : 'hidden'}
            ><h3 class="st">Pièces à demander</h3>${PIECES.map(
              ([t], i) =>
                `<label
                  ><input type="checkbox" id="nv-p${i}" data-pc="${i}" ${piecesDemandees(e, f)[i] ? 'checked' : ''} /><svg
                    viewBox="-9.5 -8.5 19 17"
                    aria-hidden="true"
                  >
                    <polygon points="9,0 4.5,-7.8 -4.5,-7.8 -9,0 -4.5,7.8 4.5,7.8" />
                    <path d="M-3.6.2-1 2.8 3.8-2.6" /></svg
                  ><span>${t}</span></label
                >`
            ).join('')}</div
          ></div
        >
        <div
          ><div class="ba"
            ><span class="ob" title="${echappe(objetNavette(e, f))}"><small>Objet</small>${echappe(objetNavette(e, f))}</span
            ><button class="btn" data-go="cobj">Copier l'objet</button
            ><button class="btn go" data-go="mail">Copier la fiche</button><button class="btn" data-go="impr">Imprimer</button
            ><button class="btn" data-go="envoi">Noter l'envoi</button></div
          >
          <label class="mt"
            ><span>Texte du mail</span
            ><small
              >Copié au-dessus de la fiche, il n'y figure pas, gardé jusqu'à l'envoi
              <button type="button" class="lk" data-go="motp" ${o.mot == mailPropose(f, o.m) ? 'hidden' : ''}
                >Reprendre le texte proposé</button
              ></small
            ><textarea id="nv-mot" rows="4" spellcheck="true">${echappe(o.mot)}</textarea>
          </label>
          <div class="pv" id="pv">${ficheNavette(e, f)}</div></div
        ></div
      >`;
  },
  cont: e =>
    `<div class="hd"
        ><h3 class="st" style="flex:1;margin:0">Contacts</h3><button class="btn" data-go="ctc">Ajouter un contact</button></div
      ><div class="cts"
        >${e.ct.map((c, i) => `<button class="cc" data-ct="${i}" title="Modifier"><b>${echappe(c.pre)} ${echappe(c.nom)}</b><span class="fo">${echappe(c.fo)}</span><span class="mute">${echappe(c.pr) || '&nbsp;'}</span>${c.t ? `<p>${icone('Appel')}${echappe(c.t)}</p>` : ''}${c.m ? `<p>${icone('Mail')}${echappe(c.m)}</p>` : ''}</button>`).join('')}</div
      >${e.ct.length ? '' : '<p class="vide">Aucun contact</p>'}`,
  docs: (e, f, fs) => {
    if (!donnees.demo) chargeDocuments(e);
    const eqd = e.docs.filter(x => x.c == 'Équipe'),
      o = e.docs.filter(x => x.c != 'Équipe'),
      an = x => x.y || x.d.slice(0, 4),
      ys = [...new Set([...fs.map(anneeDossier), ...o.map(an)])].filter(Boolean).sort().reverse();
    if (donnees.demo)
      e.dos ??= Object.fromEntries(
        ys
          .filter(y => o.some(x => an(x) == y))
          .map(y => [
            y,
            {
              nom: e.nom
            }
          ])
      );
    return `${e.docErr ? `<p class="al" style="margin-bottom:10px">${echappe(e.docErr)}</p>` : ''}<h3
        class="st"
        >Dossiers par année</h3
      >${ys
        .map(y => {
          const l = o.filter(x => an(x) == y).sort((a, b) => (a.d < b.d ? 1 : -1)),
            k = e.dos?.[y];
          return `<div class="yr"
              >${icone('dos')}${y}<small>FACILITATION / ${y} / ${echappe(k?.nom || e.nom)}</small>${
                !e.dos
                  ? ''
                  : k?.nom
                    ? `${k.url ? `<a class="btn" style="margin-left:auto;display:grid;place-items:center" href="${echappe(k.url)}" target="_blank" rel="noopener">Ouvrir le dossier</a>` : ''}<label
                          class="btn"
                          style="cursor:pointer;${k.url ? 'margin-left:0;' : ''}display:grid;place-items:center"
                          >Déposer<input
                            type="file"
                            multiple
                            data-up="${y}"
                            id="up${y}"
                            style="position:absolute;opacity:0;width:1px;height:1px"
                        /></label>`
                    : `${
                          k?.choix?.length
                            ? `<select
                                data-rat="${y}"
                                aria-label="Rattacher un dossier de ${y}"
                                style="margin-left:auto;font:300 13px 'Source Sans 3',sans-serif"
                                ><option value="">Rattacher un dossier existant</option
                                >${k.choix.map(c => `<option>${echappe(c)}</option>`).join('')}</select
                              >`
                            : ''
                        }<button class="btn go" data-dos="${y}" ${k?.choix?.length ? 'style="margin-left:0"' : ''}
                          >Créer le dossier</button
                        >`
              }</div
            >${listeDocuments(l, e) || `<p class="mute" style="padding:4px 0 8px">${!e.dos ? 'Lecture du dossier…' : k?.nom ? 'Dossier vide' : 'Aucun dossier rattaché'}</p>`}`;
        })
        .join(
          ''
        )}${eqd.length ? `<h3 class="st" style="margin-top:22px">Pièces de l'équipe</h3>${listeDocuments(eqd, e)}` : ''}`;
  },
  autres: e =>
    `<div class="hd"
        ><h3 class="st" style="flex:1;margin:0">Autres demandes à la FEMAS</h3
        ><button class="btn" data-go="aut">Ajouter</button></div
      >${e.aut.map(x => `<div class="ln a"><span class="mute">${dateCourte(x.d)}</span><span>${echappe(x.t)}</span><span class="mute">${echappe(x.s)}</span></div>`).join('') || '<p class="vide">Aucune autre demande notée</p>'}`
};
