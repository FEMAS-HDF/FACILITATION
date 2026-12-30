// Fenêtres de saisie

const nomMsp = m => `${m.n} (${m.c}${mspRegion.filter(x => x.n == m.n && x.c == m.c).length > 1 ? ', ' + m.a : ''})`;
const trouveMsp = v => mspRegion.find(m => sansAccent(nomMsp(m)) == sansAccent(v));
const trouveEquipe = v => {
  const m = trouveMsp(v);
  return equipes.find(x => sansAccent(x.nom) == sansAccent(v) || (m && x.finess.replace(/ /g, '') == m.f));
};
const FORMULAIRES = {
  sol(e, m) {
    if (m) brouillonFenetre['n-eq'] = nomMsp(m);
    ouvreFenetre(
      'sol',
      `<h2>${e ? 'Nouvelle facilitation' : 'Nouvelle sollicitation'}</h2
        ><p class="mute"
          >Une équipe, une date et la demande
          suffisent.${!e ? ' <button type="button" class="lk" data-cl="new">Demander à Claude de la préparer</button>' : ''}</p
        ><div class="fg"
          ><label class="wide"
            >Équipe (obligatoire)<input
              id="n-eq"
              list="eqs"
              autocomplete="off"
              required
              value="${echappe(brouillonFenetre['n-eq'] ?? e?.nom ?? '')}" /><datalist id="eqs"
              >${equipes.map(x => `<option value="${echappe(x.nom)}">${echappe(x.commune)}, déjà suivie</option>`).join('')}${mspRegion.map(m => `<option value="${echappe(nomMsp(m))}">FINESS ${m.f}</option>`).join('')}</datalist
            ><span id="known"></span></label
          ><div class="wide fg" id="hors" style="margin:0" hidden
            >${champ('n-com', 'Commune', '', e?.commune)}${champListe('n-dep', 'Département', DEPARTEMENTS.map(x => x[0]).sort(), e?.dep)}</div
          >${champChoix('n-ori', 'Qui nous contacte ?', ORIGINES)}${champChoix('n-can', 'Comment ?', CANAUX)}${champ('n-date', 'Date (obligatoire)', 'type="date" required', aujourdhui)}${champ('n-par', 'Interlocuteur, fonction')}${champLong('n-dem', "La demande, dans les mots de l'équipe (obligatoire)", '', 3, 'required')}</div
        >
        <h3 class="st" style="margin-top:20px">Premier regard</h3
        ><p class="mute" style="font-size:12.5px;margin:0">Facultatif, à compléter quand vous le saurez.</p
        ><div class="fg" style="margin-top:4px"
          >${champChoix(
            'n-mc',
            'Sujet principal',
            MOTS_CLES.map((t, i) => [i, t])
          )}${champChoix('n-por', 'Qui porte la demande ?', [
            ['Individuelle', 'Une personne'],
            ['Collective', "L'équipe ensemble"],
            ['Institutionnelle', 'Une institution'],
            ['Relayée', 'Relayée par un tiers']
          ])}${champListe('n-urg', 'Urgence perçue', ['', 'Faible', 'Modérée', 'Élevée'])}${champReferents('n-ref', monPrenom())}</div
        >${boutonsFenetre('Enregistrer')}`,
      () => {
        let t = trouveEquipe(valeur('n-eq'));
        if (!t) {
          const m = trouveMsp(valeur('n-eq'));
          t = nouvelleEquipe(
            Math.max(0, ...equipes.map(x => x.id)) + 1,
            m ? m.n : valeur('n-eq'),
            valeur('n-com'),
            valeur('n-dep'),
            0,
            0,
            {
              site: '',
              exist: m ? 'Existante' : '',
              ...(m
                ? {
                    finess: m.f,
                    adr: m.a + ', ' + m.z,
                    ouv: m.o,
                    X: m.x,
                    Y: m.y,
                    lon: 1
                  }
                : {}),
              ct: []
            }
          );
          placeEquipe(t);
          equipes.push(t);
        }
        const mc = valeur('n-mc'),
          th = mc === '' ? [] : [+mc],
          o = valeur('n-ori'),
          dt = valeur('n-date'),
          k = valeur('n-can'),
          f = nouvelleDemande(-(Date.now() % 1e9), t.id, dt, {
            canal: k,
            origine: o,
            par: valeur('n-par'),
            portee: valeur('n-por'),
            urg: valeur('n-urg'),
            ref: valeur('n-ref'),
            demande: valeur('n-dem'),
            themes: th,
            motif: th.find(i => i != THEME_PROJET_SANTE) ?? '',
            accord: o == 'ARS' ? dt : '',
            sv: [ligneSuivi(dt, k == 'Mail' || k == 'Rencontre' ? k : 'Appel', 'Demande reçue')]
          });
        demandes.push(f);
        fermeFenetre();
        ouvreDossier(t.id, f.id);
        message('Sollicitation tracée');
      }
    );
    signaleEquipeConnue();
  },
  act() {
    const f = demandeCourante();
    ouvreFenetre(
      'act',
      `<h2>Activer la facilitation</h2
        ><p class="mute"
          >Code ${nouveauCode()}. Le dossier passe en étape
          Diagnostiquer.${f.origine == 'ARS' ? " La demande vient de l'ARS, elle vaut accord." : ''}</p
        ><div class="fg"
          >${champListe('a-typ', "Type d'accompagnement", TYPES_ACCOMPAGNEMENT.slice(1), f.type)}${champListe('a-pha', 'Phase de vie', PHASES_DE_VIE, f.phase)}${champReferents('a-ref', f.ref || monPrenom())}${champ('a-acc', 'Accord ARS', 'type="date"', f.accord)}${champ('a-ech', 'Premier point', 'type="date" required')}${champListe('a-mod', 'Modalité', ['Rencontre', 'Visio', 'Appel'])}</div
        >${boutonsFenetre('Activer')}`,
      () => {
        f.code = nouveauCode();
        f.type = valeur('a-typ');
        f.phase = valeur('a-pha');
        f.ref = valeur('a-ref');
        f.accord = valeur('a-acc');
        f.suite = 'Activée';
        f.etape = 2;
        f.point = 'Facilitation activée, premier point à venir.';
        f.j.regulation ??= aujourdhui;
        f.j.activation = aujourdhui;
        f.ech = f.ech.filter(x => !/activation/i.test(x.o));
        f.ech.push({
          d: valeur('a-ech'),
          o: 'Premier point',
          k: valeur('a-mod')
        });
        noteSuivi(f, 'Note', 'Facilitation activée');
        delete navettes[f.id];
        onglet = 'nav';
        fermeFenetre();
        affiche();
        message('Facilitation activée, la fiche navette est prête');
      }
    );
  },
  ident() {
    const e = equipeCourante();
    return FORMULAIRES.ident5(e);
  },
  ident5(e) {
    const g = (t, x) =>
      `<h3 class="st" style="margin-top:18px">${t}</h3><div class="fg" style="margin-top:0">${x}</div>`;
    ouvreFenetre(
      'sol',
      `<h2>Carte d'identité</h2><p class="mute">${echappe(e.nom)}</p>
        ${g('Identité', champ('i-finess', 'FINESS', '', e.finess) + champ('i-adr', 'Adresse', '', e.adr) + champ('i-commune', 'Commune', '', e.commune) + champListe('i-exist', 'Équipe', ['', 'En projet', 'Existante'], e.exist) + champListe('i-site', 'Sites', ['', 'Mono site', 'Multisite'], e.site) + champ('i-nbs', 'Nombre de sites', 'type="number" min="1"', e.nbs) + champ('i-cpts', 'CPTS du territoire, nom', '', e.cpts) + champListe('i-cptsA', 'Adhésion à la CPTS', ['', 'adhérente', 'non adhérente'], e.cptsA || '') + champLong('p-pro', 'Professionnels, une profession par ligne, nombre devant (4 Infirmier)', e.pro.map(p => p[1] + ' ' + p[0]).join('\n'), 5))}
        ${g('Adhésion à la FEMAS', champ('i-adhesion', 'Année', 'inputmode="numeric"', e.adhesion) + champListe('i-adhT', 'Type', TYPES_ADHESION, e.adhT || '') + champListe('i-plexus', 'Usage de Plexus', NIVEAUX_PLEXUS, e.plexus || ''))}
        <datalist id="i_ct"
          >${e.ct.map(c => `<option value="${echappe(nomPersonne(c))}">${echappe(c.fo)}</option>`).join('')}</datalist
        >${g(
          'Équipe et coordination',
          champ(
            'i-leadN',
            'Leader, NOM Prénom',
            'list="i_ct" autocomplete="off"',
            personneParFonction(e, 'leadN', /leader|^gérance|porteur/i)
          ) +
            champ('i-leader', 'Fonction du leader', '', e.leader) +
            champ(
              'i-coorN',
              'Coordination, NOM Prénom',
              'list="i_ct" autocomplete="off"',
              personneParFonction(e, 'coorN', /^coordination/i)
            ) +
            champChoix(
              'x-co',
              'La coordination est',
              [
                ['Interne', 'Interne'],
                ['Externe', 'Prestataire']
              ],
              e.coType
            ) +
            champ('i-coTps', 'Temps alloué', '', e.coTps) +
            champ('i-dem', 'Coordination de démarrage, personne mobilisée', '', e.dem || '') +
            champ('i-pacte', 'Formation PACTE, personne et année', '', e.pacte || '')
        )}
        ${g('Projet de santé', champ('i-ps', 'Date de rédaction', '', e.ps) + champListe('i-rev', 'Révision', ['', 'Prévue', 'Non prévue'], e.rev || '') + champ('i-revA', 'Année de révision, si prévue', 'inputmode="numeric" maxlength="4"', e.revA || '') + `<fieldset class="wide rad"><legend>Thématiques principales</legend><div class="ch">${THEMES_PROJET_SANTE.map((t, i) => `<label><input type="checkbox" class="pth" id="p-t${i}" value="${echappe(t)}" ${(e.pdsT || []).includes(t) ? 'checked' : ''} />${echappe(t)}</label>`).join('')}</div></fieldset>`)}
        ${g(
          'Cadre général',
          champ('i-aci', 'Signature ACI', 'type="date"', e.aci) +
            `<fieldset class="wide rad"
              ><legend>Forme juridique identifiée</legend
              ><div class="ch"
                >${FORMES_JURIDIQUES.map((t, i) => `<label><input type="checkbox" class="pfj" id="p-f${i}" value="${t}" ${formesTexte(e).includes(t) ? 'checked' : ''} />${t}</label>`).join('')}</div
              ></fieldset
            >` +
            champ('i-fjP', 'Précisions sur la forme juridique', '', e.fjP || '').replace('<label>', '<label class="wide">') +
            champChoix(
              'x-ri',
              'Règlement intérieur',
              [
                ['Oui', 'Oui'],
                ['Non', 'Non']
              ],
              reglementTexte(e)[0]
            ) +
            champ('i-riD', 'Date du règlement intérieur', '', reglementTexte(e)[1])
        )}${boutonsFenetre('Enregistrer')}`,
      () => {
        $$('[id^=i-]', fenetre).forEach(i => (e[i.id.slice(2)] = i.value.trim()));
        e.nbs = e.site == 'Mono site' ? 1 : Math.max(1, Math.round(+e.nbs) || 1);
        e.pdsT = $$('.pth:checked', fenetre).map(i => i.value);
        e.fj = $$('.pfj:checked', fenetre).map(i => i.value);
        e.forme = e.fj.includes('SISA') ? 'SISA' : e.fj.includes('Association') ? 'Association' : e.fj.length ? 'Autre' : '';
        e.finess = e.finess.replace(/\s/g, '');
        typeof placeEquipe == 'function' && placeEquipe(e);
        e.coType = valeur('x-co');
        e.riO = valeur('x-ri');
        if (e.riO == 'Non') e.riD = '';
        if (e.rev != 'Prévue') e.revA = '';
        e.ri = e.riO == 'Non' ? 'Aucun' : [e.riO, e.riD].filter(Boolean).join(', ');
        e.pro = valeur('p-pro')
          .split('\n')
          .map(l => l.trim().match(/^(\d+)\s+(.+)/))
          .filter(Boolean)
          .map(m => [m[2], +m[1]]);
        const y = scrollY;
        fermeFenetre();
        affiche();
        scrollTo(0, y);
        message("Carte d'identité à jour");
      }
    );
  },
  ctc(i) {
    const e = equipeCourante(),
      c = e.ct[i] || {},
      w = (id, l, x, v) => champ(id, l, x, v).replace('<label>', '<label class="wide">'),
      sw = (id, l, a, v) => champListe(id, l, v && !a.includes(v) ? [...a, v] : a, v).replace('<label>', '<label class="wide">');
    ouvreFenetre(
      '',
      `<h2>${c.nom ? 'Modifier le contact' : 'Nouveau contact'}</h2
        ><div class="fg"
          >${w('t-nom', 'Nom', 'required autocomplete="off"', c.nom)}${w('t-pre', 'Prénom', 'required autocomplete="off"', c.pre)}${sw('t-fo', 'Fonction', ['Porteur de projet', 'Leader', 'Gérance', 'Cogérance', 'Coordination', "Membre de l'équipe", 'Chargé de territoire ARS', 'Délégué CPAM', 'Autre'], c.fo || "Membre de l'équipe")}${sw('t-pr', 'Profession', ['', 'Médecin généraliste', 'Infirmier', 'Infirmier en pratique avancée', 'Kinésithérapeute', 'Pharmacien', 'Sage femme', 'Psychologue', 'Orthophoniste', 'Podologue', 'Diététicien', 'Dentiste', 'Coordinateur', 'Secrétaire', 'Autre'], c.pr)}${w('t-t', 'Téléphone professionnel', 'type="tel" inputmode="tel" placeholder="03 00 00 00 00" pattern="(\\+33 ?[1-9]|0[1-9])([ .]?[0-9]{2}){4}" title="Dix chiffres, par exemple 03 00 00 00 00"', c.t)}${w('t-m', 'Mail professionnel', 'type="email" placeholder="nom@structure.fr"', c.m)}</div
        ><div class="row" style="margin-top:18px"
          ><button class="btn go">Enregistrer</button
          ><button type="button" class="btn" data-x>Annuler</button
          >${c.nom ? `<button type="button" class="btn al" data-delct="${i}" style="margin-left:auto">Retirer</button>` : ''}</div
        >`,
      () => {
        const t = valeur('t-t').replace(/\D/g, ''),
          k = {
            nom: valeur('t-nom'),
            pre: valeur('t-pre'),
            fo: valeur('t-fo'),
            pr: valeur('t-pr'),
            t: t.length == 10 ? t.replace(/(..)(?=.)/g, '$1 ') : valeur('t-t'),
            m: valeur('t-m').toLowerCase()
          };
        c.nom ? (e.ct[i] = k) : e.ct.push(k);
        fermeFenetre();
        affiche();
        message('Contact enregistré');
      }
    );
  },
  aut() {
    const e = equipeCourante();
    ouvreFenetre(
      'aut',
      `<h2>Autre demande à la FEMAS</h2
        ><div class="fg"
          >${champ('o-d', 'Date', 'type="date" required', aujourdhui)}${champ('o-t', 'Objet', 'required')}${champListe('o-s', 'État', ['Demandé', 'En cours', 'Terminé'])}</div
        >${boutonsFenetre('Ajouter')}`,
      () => {
        e.aut.unshift(autreDemande(valeur('o-d'), valeur('o-t'), valeur('o-s')));
        fermeFenetre();
        affiche();
      }
    );
  },
  jalon(k) {
    const f = demandeCourante(),
      j = JALONS.find(z => z[0] == k);
    ouvreFenetre(
      '',
      `<h2>${j[1]}</h2
        ><div class="fg">${champ('z-d', 'Date réelle du jalon', `type="date" required max="${aujourdhui}"`, aujourdhui)}</div
        >${boutonsFenetre('Dater')}`,
      () => {
        const dt = valeur('z-d'),
          old = f.etape;
        f.j[k] = dt;
        if (k == 'eval')
          f.ech.forEach(x => {
            if (RECONNAIT_BILAN.test(x.o)) x.ok = 1;
          });
        noteSuivi(f, 'Note', 'Jalon : ' + j[1], 0, dt);
        fermeFenetre();
        if (j[2] > old && estActivee(f)) {
          f.etape = j[2];
          affiche();
          message(`Étape ${ETAPES[old]} → ${ETAPES[j[2]]}`, () => {
            f.etape = old;
            affiche();
          });
        } else {
          affiche();
          message(j[1] + ' daté du ' + dateCourte(dt));
        }
      }
    );
  },
  demande() {
    const f = demandeCourante(),
      v = ['', '…'],
      S_ = (id, l, a, x) => champListe(id, l, [...new Set(['', ...a, x])], x);
    ouvreFenetre(
      '',
      `<h2>Modifier la demande</h2><p class="mute">${echappe(equipeCourante().nom)}</p
        ><div class="fg"
          >${champ('m-date', 'Date de la demande', 'type="date"', f.date)}${champListe('m-st', 'Statut', [...(f.statut == 'À préciser' ? ['À préciser'] : []), 'En cours', 'En attente', 'Clos', 'Sans suite'], f.statut)}${champListe('m-et', 'Étape', ETAPES.slice(1), ETAPES[f.etape])}${champReferents('m-ref', f.ref)}${champLong('m-dem', "Demande, dans les mots de l'équipe", f.demande, 4, 'required')}${S_('m-can', 'Canal', CANAUX, f.canal)}${S_('m-ori', 'Origine', ORIGINES, f.origine)}${champ('m-par', 'Interlocuteur, fonction', '', f.par)}${S_('m-por', 'Nature de la demande', ['Individuelle', 'Collective', 'Institutionnelle', 'Relayée'], f.portee)}${S_('m-urg', 'Urgence perçue', ['Faible', 'Modérée', 'Élevée'], f.urg)}${S_('m-typ', "Type d'accompagnement", TYPES_ACCOMPAGNEMENT, f.type)}${S_('m-pha', 'Phase de vie', PHASES_DE_VIE, f.phase)}${S_(
            'm-mot',
            'Motif principal (mot clé de la carte)',
            THEMATIQUES.filter((t, i) => i != THEME_PROJET_SANTE),
            f.motif === '' ? '' : THEMATIQUES[f.motif]
          )}${champ('m-acc', 'Accord ARS', 'type="date"', f.accord)}<div class="wide"
            ><span class="mute" style="font-size:12px">Thématiques</span
            ><div class="ch" style="margin-top:5px"
              >${THEMATIQUES.map((t, i) => `<label><input type="checkbox" class="mth" id="m-t${i}" value="${i}" ${f.themes.includes(i) ? 'checked' : ''} />${echappe(t)}</label>`).join('')}</div
            ></div
          ></div
        ><h3 class="st" style="margin-top:18px">Dates des jalons</h3
        ><div class="fg" style="margin-top:0"
          >${JALONS.slice(1)
            .map(j => champ('m-j-' + j[0], j[1], `type="date" max="${aujourdhui}"`, f.j[j[0]] || ''))
            .join(
              ''
            )}${donnees.CHAMPS.includes('JalonProjet') ? champ('m-pds', 'Projet de santé actualisé le', `type="date" max="${aujourdhui}"`, f.j.projet || '') : ''}</div
        >${boutonsFenetre('Enregistrer')}`,
      () => {
        f.date = valeur('m-date');
        if (f.date) f.j.demande = f.date;
        else delete f.j.demande;
        f.statut = valeur('m-st');
        f.etape = Math.max(1, ETAPES.indexOf(valeur('m-et')));
        f.ref = valeur('m-ref');
        f.demande = valeur('m-dem');
        f.canal = valeur('m-can');
        f.origine = valeur('m-ori');
        f.par = valeur('m-par');
        f.portee = valeur('m-por');
        f.urg = valeur('m-urg');
        f.type = valeur('m-typ');
        f.phase = valeur('m-pha');
        f.accord = valeur('m-acc');
        f.themes = $$('.mth:checked', fenetre).map(x => +x.value);
        const mo = THEMATIQUES.indexOf(valeur('m-mot'));
        f.motif = mo < 0 ? (f.themes.find(i => i != THEME_PROJET_SANTE) ?? '') : mo;
        if ($('#m-pds')) {
          const z = valeur('m-pds');
          if (z) f.j.projet = z;
          else delete f.j.projet;
        }
        for (const j of JALONS.slice(1)) {
          const z = valeur('m-j-' + j[0]);
          if (z) f.j[j[0]] = z;
          else delete f.j[j[0]];
        }
        if (f.j.activation && !f.suite) f.suite = 'Activée';
        fermeFenetre();
        affiche();
        message('Demande à jour');
      }
    );
  },
  point() {
    const f = demandeCourante();
    ouvreFenetre(
      'point',
      `<h2>Où en est-on</h2
        ><div class="fg"
          >${champLong('q-p', 'Point de situation, en une phrase', f.point, 2, 'required maxlength="110"')}${champListe('q-m', 'Qui a la main', ['FEMAS', 'Équipe', 'ARS', 'Expert'], f.main)}${champ('q-a', 'Accord ARS', 'type="date"', f.accord)}</div
        >${boutonsFenetre('Enregistrer')}`,
      () => {
        f.point = valeur('q-p');
        f.main = valeur('q-m');
        f.accord = valeur('q-a');
        fermeFenetre();
        affiche();
        message('Point de situation à jour');
      }
    );
  },
  suite(k) {
    const f = demandeCourante();
    ouvreFenetre(
      'suite',
      `<h2>${echappe(k)}</h2><p class="mute">La sollicitation est close et reste comptée dans l'activité.</p
        ><div class="fg"
          >${k == 'Sans suite' ? '' : champListe('u-sol', 'Solution', SOLUTIONS, k == 'Orientée' ? SOLUTIONS[5] : SOLUTIONS[1])}${champLong('u-txt', 'Ce qui a été répondu', '', 2, 'required')}</div
        >${boutonsFenetre('Enregistrer')}`,
      () => {
        f.suite = k;
        f.j.regulation ??= aujourdhui;
        f.point = valeur('u-txt');
        if (k == 'Sans suite') f.statut = 'Sans suite';
        else {
          f.statut = 'Clos';
          f.sol = valeur('u-sol');
          f.j.cloture = aujourdhui;
          if (k == 'Conseil donné') {
            f.parcours = 'Conseil ponctuel';
            f.type = TYPES_ACCOMPAGNEMENT[0];
            f.etape = 4;
          }
        }
        f.main = 'Équipe';
        noteSuivi(f, 'Note', k + ' : ' + valeur('u-txt'));
        fermeFenetre();
        affiche();
        message('Suite enregistrée');
      }
    );
  },
  bilan() {
    const f = demandeCourante(),
      x = etatBilan(f).x;
    ouvreFenetre(
      '',
      `<h2>Date du bilan</h2><p class="mute">Le rendez-vous s'ajoute aux échéances et à la fiche navette.</p
        ><div class="fg"
          >${champ('b-d', bilanPropose(f) ? 'Date proposée, à modifier au besoin' : 'Date', 'type="date" required', x?.d || (bilanPropose(f) > aujourdhui ? bilanPropose(f) : ''))}${champListe('b-k', 'Modalité', ['Rencontre', 'Visio', 'Appel'], x?.k || 'Visio')}</div
        >${boutonsFenetre('Enregistrer')}`,
      () => {
        if (x) f.ech.splice(f.ech.indexOf(x), 1);
        f.ech.push({
          d: valeur('b-d'),
          o: OBJET_BILAN,
          k: valeur('b-k')
        });
        const dt = valeur('b-d');
        fermeFenetre();
        affiche();
        message('Bilan prévu le ' + dateCourte(dt));
      }
    );
  },
  clore() {
    const f = demandeCourante();
    ouvreFenetre(
      'clore',
      `<h2>Clôturer</h2>${f.j.eval ? '' : '<p class="al">Le bilan avec l\'équipe n\'est pas encore fait.</p>'}<div
          class="fg"
          >${champListe('c-sol', 'Solution', SOLUTIONS, f.sol)}${champLong('c-txt', "Récapitulatif pour l'équipe", f.point, 3, 'required')}</div
        >${boutonsFenetre('Clôturer')}`,
      () => {
        f.sol = valeur('c-sol');
        f.point = valeur('c-txt');
        f.statut = 'Clos';
        f.j.cloture = aujourdhui;
        f.main = 'Équipe';
        noteSuivi(f, 'Note', "Clôture envoyée à l'équipe");
        delete navettes[f.id];
        onglet = 'nav';
        fermeFenetre();
        affiche();
        message('Facilitation close, la fiche navette est prête');
      }
    );
  }
};
function signaleEquipeConnue() {
  const v = $('#n-eq')?.value || '~',
    e = trouveEquipe(v),
    m = trouveMsp(v);
  if ($('#known')) {
    const n = e ? demandes.filter(f => f.e == e.id).length : 0;
    $('#known').textContent = e
      ? `Équipe connue, ${pluriel(n, 'demande')} déjà. La nouvelle sera rangée dessous.`
      : m
        ? `Trouvée dans FINESS : ${m.f}, ${m.a}. La carte d'identité sera pré-remplie.`
        : v.length > 3
          ? 'Équipe absente de FINESS ou en projet : précisez la commune et le département.'
          : '';
    $('#hors').hidden = !!(e || m) || v.length < 4;
    if (e || m) {
      $('#n-com').value = e ? e.commune : m.c;
      $('#n-dep').value = e ? e.dep : m.d;
    }
  }
}
