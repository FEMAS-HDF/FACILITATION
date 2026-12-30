// Données de l'appli « Suivi des facilitations », par Microsoft Graph, avec le compte de la personne connectée.
// Une seule liste SharePoint : une ligne par demande ; les champs d'équipe sont répétés sur les lignes d'une même équipe (NumEquipe).
// Rien n'est stocké dans ce dépôt. Mode démonstration (données fictives, sans connexion ni écriture) : ajouter ?demo à l'adresse.
(function () {
  const C = window.FACONFIG,
    GR = 'https://graph.microsoft.com/v1.0';
  const S = { app: null, compte: null, moi: null, demo: /[?&]demo\b/.test(location.search) };
  const LISTE = () => GR + '/sites/' + C.siteId + '/lists/' + encodeURIComponent(C.liste);
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  const parChemin = p => GR + '/drives/' + C.driveId + '/root:/' + enc(p) + ':';

  // ---------- connexion ----------
  async function jeton() {
    try {
      return (await S.app.acquireTokenSilent({ scopes: C.scopes, account: S.compte })).accessToken;
    } catch (e) {
      // Une saisie non enregistrée serait perdue par la redirection : on prévient au lieu de quitter la page
      if (window.FACNONENREGISTRE && window.FACNONENREGISTRE())
        throw new Error('session Microsoft expirée : copiez votre saisie, puis rechargez la page');
      await S.app.acquireTokenRedirect({ scopes: C.scopes, account: S.compte });
      return new Promise(() => {});
    }
  }
  async function brut(url, opt) {
    const t = await jeton();
    return fetch(
      url,
      Object.assign({}, opt, { cache: 'no-store', headers: Object.assign({ Authorization: 'Bearer ' + t }, (opt || {}).headers) })
    );
  }
  async function appel(url, opt) {
    const rep = await brut(
      url,
      Object.assign({}, opt, { headers: Object.assign({ 'Content-Type': 'application/json' }, (opt || {}).headers) })
    );
    const j = rep.status === 204 ? {} : await rep.json().catch(() => ({}));
    if (!rep.ok) {
      const e = new Error((j.error && j.error.message) || 'Microsoft Graph, code ' + rep.status);
      e.status = rep.status;
      throw e;
    }
    return j;
  }
  async function connexion() {
    const app = new msal.PublicClientApplication({
      auth: {
        clientId: C.clientId,
        authority: 'https://login.microsoftonline.com/' + C.tenantId,
        redirectUri: location.origin + location.pathname.replace(/index\.html$/, '').replace(/\/$/, '')
      }, // sans barre finale, comme dans Entra ID
      cache: { cacheLocation: 'localStorage' }
    });
    const retour = await app.handleRedirectPromise();
    const ok = a => a && a.tenantId === C.tenantId && /@femas-hdf\.fr$/i.test(a.username || '');
    const tous = app.getAllAccounts(),
      compte = [retour && retour.account, ...tous].find(ok);
    if (!compte) {
      const intrus = (retour && retour.account) || tous[0];
      if (intrus && sessionStorage.getItem('fac-relogin')) {
        sessionStorage.removeItem('fac-relogin');
        throw new Error(
          'Le compte ' + intrus.username + " n'est pas accepté. Rechargez la page et choisissez votre adresse @femas-hdf.fr."
        );
      }
      if (intrus) sessionStorage.setItem('fac-relogin', '1');
      await app.loginRedirect({ scopes: C.scopes, prompt: 'select_account', domainHint: 'femas-hdf.fr' });
      return new Promise(() => {});
    }
    sessionStorage.removeItem('fac-relogin');
    S.app = app;
    S.compte = compte;
    S.moi = await appel(GR + '/me?$select=displayName,givenName,surname,mail,businessPhones').catch(() => ({
      displayName: compte.name
    }));
  }

  // ---------- champs ----------
  const J = [
    ['regulation', 'JalonRegulation'],
    ['activation', 'JalonActivation'],
    ['primo', 'JalonPrimo'],
    ['cadrage', 'JalonCadrage'],
    ['plan', 'JalonPlan'],
    ['oeuvre', 'JalonOeuvre'],
    ['eval', 'JalonEvaluation'],
    ['cloture', 'JalonCloture'],
    ['projet', 'JalonProjet']
  ];
  const DATES = new Set(['DateDemande', 'SignatureACI', 'AccordARS', 'ProchaineEcheance', ...J.map(j => j[1])]);
  const LIGNES = new Set([
    'Suivi',
    'Echeances',
    'Actions',
    'Navettes',
    'Contacts',
    'AutresDemandes',
    'Professions',
    'NotesInternes'
  ]); // une information par ligne : fusion ligne à ligne
  const EQUIPE = [
    'Title',
    'NumEquipe',
    'FINESS',
    'Commune',
    'Departement',
    'Adresse',
    'Existence',
    'Sites',
    'NombreSites',
    'CPTS',
    'AdhesionFEMAS',
    'SignatureACI',
    'ProjetSante',
    'FormeJuridique',
    'Statuts',
    'ReglementInterieur',
    'Professions',
    'Leader',
    'Coordination',
    'CoordinationType',
    'CoordinationTemps',
    'Contacts',
    'AutresDemandes',
    'CPTSAdhesion',
    'AdhesionType',
    'Plexus',
    'LeaderNom',
    'CoordinationNom',
    'CoordinationDemarrage',
    'FormationPACTE',
    'RevisionProjet',
    'ThematiquesProjet',
    'FormesJuridiques',
    'FormePrecisions'
  ];
  const DEMANDE = [
    'Code',
    'DateDemande',
    'Canal',
    'Origine',
    'Nature',
    'Interlocuteur',
    'Demande',
    'DemandeFormulee',
    'NotesInternes',
    'Thematiques',
    'MotifPrincipal',
    'Urgence',
    'Parcours',
    'Etape',
    'Statut',
    'TypeAccompagnement',
    'PhaseVie',
    'Referent',
    'QuiALaMain',
    'AccordARS',
    'SuiteDonnee',
    'Solution',
    'PointSituation',
    'Echeances',
    'ProchaineEcheance',
    'Actions',
    'Suivi',
    'Journal',
    'Navettes',
    'NavetteTextes',
    'Dossier',
    ...J.map(j => j[1])
  ];
  const CHAMPS = [...EQUIPE, ...DEMANDE];
  const FACULTATIFS = [
    'DemandeFormulee',
    'NotesInternes',
    'JalonProjet',
    'Journal',
    'NavetteTextes',
    'CPTSAdhesion',
    'AdhesionType',
    'Plexus',
    'LeaderNom',
    'CoordinationNom',
    'CoordinationDemarrage',
    'FormationPACTE',
    'RevisionProjet',
    'ThematiquesProjet',
    'FormesJuridiques',
    'FormePrecisions'
  ]; // colonnes ajoutées après la V1 : l'appli fonctionne sans elles, mais n'enregistre pas ces champs
  const paris = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' });
  const jour = v => {
    if (!v) return '';
    const t = new Date(v);
    return isNaN(t) ? '' : paris.format(t);
  };
  const auj = () => paris.format(new Date());
  const dateSP = d => (d ? d + 'T12:00:00Z' : null); // midi : le jour ne change jamais avec le fuseau
  // Ligne Graph → valeurs simples (texte, nombre, AAAA-MM-JJ)
  function simple(fields) {
    const o = {};
    for (const k of CHAMPS) {
      const v = fields[k];
      o[k] = DATES.has(k) ? jour(v) : v == null ? '' : typeof v === 'number' ? v : String(v).replace(/\r\n?/g, '\n').trim();
    }
    return o;
  }
  const versGraph = c => {
    const o = {};
    for (const k in c) o[k] = DATES.has(k) ? dateSP(c[k]) : c[k] === '' ? null : c[k];
    return o;
  };

  // ---------- écriture lisible des lignes datées ----------
  const jma = d => (d ? d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : '');
  const amj = t => {
    const m = /^(\d\d)\/(\d\d)\/(?:20)?(\d\d)$/.exec(t || '');
    if (!m) return '';
    const d = '20' + m[3] + '-' + m[2] + '-' + m[1];
    return isNaN(Date.parse(d)) ? '' : d;
  };
  const net = t =>
    String(t == null ? '' : t)
      .replace(/\s*\n\s*/g, ' ')
      .trim();
  // Chaque ligne relue garde son texte d'origine (raw) si l'appli ne l'écrirait pas à l'identique : rien n'est réécrit sans raison
  const lire = (txt, un, ecrire) =>
    String(txt || '')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .map(l => {
        const o = un(l);
        if (ecrire(o) !== l) o.raw = l;
        return o;
      });
  const ecrireTout = (l, un) => l.map(o => o.raw || un(o)).join('\n');
  const TYPES = ['Appel', 'Mail', 'Rencontre', 'Visio', 'Entretien', 'Atelier', 'Commission', 'Travail interne', 'Note'],
    alt = TYPES.join('|');
  const SV = {
    un: l => {
      let m = /^(\d\d\/\d\d\/(?:20)?\d\d)\s*:\s*(.*)$/.exec(l),
        d = m ? amj(m[1]) : '',
        t = d ? m[2] : l,
        h = 0,
        k = 'Note';
      if ((m = /\s*\((\d+(?:,\d+)?) h\)$/.exec(t))) {
        h = +m[1].replace(',', '.');
        t = t.slice(0, m.index);
      }
      if ((m = new RegExp('^(' + alt + ')(?:, |$)').exec(t))) {
        k = m[1];
        t = t.slice(m[0].length);
      }
      return { d, k, t, h };
    },
    ec: o =>
      (o.d ? jma(o.d) + ' : ' : '') +
      o.k +
      (net(o.t) ? ', ' + net(o.t) : '') +
      (o.h ? ' (' + String(o.h).replace('.', ',') + ' h)' : '')
  };
  const EC = {
    un: l => {
      const m = new RegExp('^(\\d\\d/\\d\\d/(?:20)?\\d\\d)\\s*:\\s*(?:(' + alt + '), )?(.*)$').exec(l);
      return m && amj(m[1]) ? { d: amj(m[1]), k: m[2] || 'Note', o: m[3] } : { d: auj(), k: 'Note', o: l };
    },
    ec: o => jma(o.d) + ' : ' + o.k + ', ' + net(o.o)
  };
  const AC = {
    un: l => {
      const m = /^(FEMAS|Équipe)\s*:\s*(.*)$/.exec(l);
      return m ? { q: m[1], t: m[2] } : { q: 'FEMAS', t: l };
    },
    ec: o => o.q + ' : ' + net(o.t)
  };
  const NV = {
    un: l => {
      const m = /^(\d\d\/\d\d\/\d\d) : (Activation|Étape|Clôture)(?:, retour (\d\d\/\d\d\/\d\d)(?: : (.*))?)?$/.exec(l);
      return m ? { d: amj(m[1]), m: m[2], r: m[3] ? { d: amj(m[3]), t: m[4] || '' } : null } : { d: '', m: 'Étape', r: null };
    },
    ec: o => jma(o.d) + ' : ' + o.m + (o.r ? ', retour ' + jma(o.r.d) + (net(o.r.t) ? ' : ' + net(o.r.t) : '') : '')
  };
  const pv = t => net(t).replace(/\s*;\s*/g, ', ');
  const CT = {
    un: l => {
      const [nom = '', pre = '', fo = '', pr = '', t = '', m = ''] = l.split(';').map(x => x.trim());
      return { nom, pre, fo, pr, t, m };
    },
    ec: c =>
      [c.nom, c.pre, c.fo, c.pr, c.t, c.m]
        .map(pv)
        .join(' ; ')
        .replace(/(\s;)+\s*$/, '')
        .trim()
  };
  const AU = {
    un: l => {
      const m = /^(\d\d\/\d\d\/(?:20)?\d\d)\s*:\s*(.*?)(?: \((Demandé|En cours|Terminé|[^()]+)\))?$/.exec(l);
      return m ? { d: amj(m[1]), t: m[2], s: m[3] || '' } : { d: '', t: l, s: '' };
    },
    ec: o => (o.d ? jma(o.d) + ' : ' : '') + net(o.t) + (o.s ? ' (' + net(o.s) + ')' : '')
  };
  // Textes de la fiche navette en préparation : un bloc par moment, lisible tel quel dans SharePoint. Effacé à l'envoi, la copie Word prend le relais
  const NT = {
    lire: t => {
      const br = { mots: {}, syn: {} };
      ('\n' + String(t || '').trim())
        .split('\n=== ')
        .slice(1)
        .forEach(b => {
          const i = (b + '\n').indexOf('\n'),
            m = /^(Activation|Étape|Clôture), (texte du mail|synthèse)$/.exec(b.slice(0, i).trim());
          if (m)
            br[m[2] === 'synthèse' ? 'syn' : 'mots'][m[1]] = b
              .slice(i + 1)
              .trim()
              .replace(/^ ===/gm, '===');
        });
      return br;
    },
    ec: br =>
      br
        ? ['Activation', 'Étape', 'Clôture']
            .flatMap(m =>
              [
                ['mots', 'texte du mail'],
                ['syn', 'synthèse']
              ]
                .filter(([k]) => br[k] && br[k][m] != null)
                .map(([k, n]) => ('=== ' + m + ', ' + n + '\n' + br[k][m].trim().replace(/^===/gm, ' ===')).trim())
            )
            .join('\n\n')
        : ''
  };
  // Journal : un bloc par passage du Suivi qui a un récit, des présents ou un auteur. La première ligne du bloc reprend la ligne du Suivi, qui sert de repère.
  // Un bloc dont la ligne n'existe plus est gardé tel quel (perdus) : aucun récit ne disparaît sans action de quelqu'un
  const JO = {
    blocs: t =>
      ('\n' + String(t || '').trim())
        .split('\n=== ')
        .slice(1)
        .map(b => '=== ' + b.trim()),
    un: b => {
      const L = b.slice(4).split('\n'),
        o = { cle: L.shift().trim(), p: '', a: '', ma: '', md: '', r: '' };
      while (L.length && L[0].trim()) {
        const m = /^(Présents|Écrit par|Modifié par) : (.*)$/.exec(L[0]);
        if (!m) break;
        L.shift();
        if (m[1] === 'Présents') o.p = m[2];
        else if (m[1] === 'Écrit par') o.a = m[2];
        else {
          const z = /^(.*), (\d\d\/\d\d\/\d\d)$/.exec(m[2]);
          o.ma = z ? z[1] : m[2];
          o.md = z ? amj(z[2]) : '';
        }
      }
      o.r = L.join('\n').trim().replace(/^ ===/gm, '===');
      return o;
    },
    ec: (cle, o) =>
      [
        '=== ' + cle,
        o.p && 'Présents : ' + net(o.p),
        o.a && 'Écrit par : ' + net(o.a),
        o.ma && 'Modifié par : ' + net(o.ma) + (o.md ? ', ' + jma(o.md) : '')
      ]
        .filter(Boolean)
        .join('\n') + (o.r ? '\n\n' + o.r.trim().replace(/^===/gm, ' ===') : ''),
    lire: (sv, t) => {
      const perdus = [];
      for (const b of JO.blocs(t)) {
        const { cle, ...o } = JO.un(b),
          l = sv.find(x => (x.raw || SV.ec(x)) === cle && !x.r && !x.p && !x.a);
        l ? Object.assign(l, o) : perdus.push(b);
      }
      return perdus;
    },
    ecrire: (sv, perdus) =>
      [...sv.filter(l => l.r || l.p || l.a).map(l => JO.ec(l.raw || SV.ec(l), l)), ...(perdus || [])].join('\n\n')
  };
  const PR = {
    un: l => {
      const m = /^(\d+)\s+(.+)$/.exec(l);
      return m ? [m[2], +m[1]] : [l, 0];
    }
  };

  const ETAPES = ['', 'Accueillir', 'Diagnostiquer', 'Accompagner', 'Évaluer'],
    STATUTS = ['En cours', 'En attente', 'Clos', 'Sans suite'];
  const decoupe = t =>
    String(t || '')
      .split(',')
      .map(x => x.trim())
      .filter(Boolean);
  function versEquipe(r) {
    const num = v => Math.max(0, Math.round(+v || 0));
    return {
      id: num(r.NumEquipe),
      nom: r.Title,
      commune: r.Commune,
      dep: String(r.Departement).replace(/[^0-9AB]/g, ''),
      finess: String(r.FINESS),
      adr: r.Adresse,
      exist: r.Existence,
      site: r.Sites,
      nbs: num(r.NombreSites) || 1,
      cpts: r.CPTS,
      cptsA: r.CPTSAdhesion || '',
      adhT: r.AdhesionType || '',
      plexus: r.Plexus || '',
      leadN: r.LeaderNom || '',
      coorN: r.CoordinationNom || '',
      dem: r.CoordinationDemarrage || '',
      pacte: r.FormationPACTE || '',
      rev: String(r.RevisionProjet || '').split(', ')[0],
      revA: String(r.RevisionProjet || '').split(', ')[1] || '',
      pdsT: decoupe(r.ThematiquesProjet),
      fj: r.FormesJuridiques ? decoupe(r.FormesJuridiques) : null,
      fjP: r.FormePrecisions || '',
      riO: null,
      riD: '',
      adhesion: String(r.AdhesionFEMAS),
      aci: r.SignatureACI,
      ps: r.ProjetSante,
      forme: r.FormeJuridique,
      statuts: r.Statuts,
      ri: r.ReglementInterieur,
      leader: r.Leader,
      coordo: r.Coordination,
      coType: r.CoordinationType,
      coTps: r.CoordinationTemps,
      pro: String(r.Professions).split('\n').filter(Boolean).map(PR.un),
      ct: lire(r.Contacts, CT.un, CT.ec),
      aut: lire(r.AutresDemandes, AU.un, AU.ec),
      docs: [],
      lon: 0,
      lat: 0
    };
  }
  function versDemande(id, r, TH) {
    const j = {};
    if (r.DateDemande) j.demande = r.DateDemande;
    J.forEach(([k, c]) => {
      if (r[c]) j[k] = r[c];
    });
    const themes = String(r.Thematiques)
        .split('\n')
        .map(t => TH.indexOf(t.trim()))
        .filter(i => i >= 0),
      mo = TH.indexOf(r.MotifPrincipal);
    const sv = lire(r.Suivi, SV.un, SV.ec),
      perdus = JO.lire(sv, r.Journal);
    return {
      id,
      e: Math.round(+r.NumEquipe || 0),
      date: r.DateDemande,
      code: r.Code,
      canal: r.Canal,
      origine: r.Origine,
      portee: r.Nature,
      par: r.Interlocuteur,
      demande: r.Demande,
      form: r.DemandeFormulee || '',
      note: r.NotesInternes || '',
      themes,
      motif: mo < 0 ? '' : mo,
      urg: r.Urgence,
      parcours: r.Parcours || 'Complet',
      etape: Math.max(1, ETAPES.indexOf(r.Etape)),
      statut: STATUTS.includes(r.Statut) ? r.Statut : 'À préciser',
      type: r.TypeAccompagnement,
      phase: r.PhaseVie,
      ref: r.Referent,
      main: r.QuiALaMain || 'FEMAS',
      accord: r.AccordARS,
      suite: r.SuiteDonnee,
      sol: r.Solution,
      point: r.PointSituation,
      ech: lire(r.Echeances, EC.un, EC.ec),
      act: lire(r.Actions, AC.un, AC.ec),
      sv,
      perdus,
      nv: lire(r.Navettes, NV.un, NV.ec),
      br: NT.lire(r.NavetteTextes),
      dossier: r.Dossier,
      j
    };
  }
  // Équipe + demande → valeurs simples de la ligne
  function versLigne(e, f, TH) {
    const up = f.ech.filter(x => !x.ok),
      pro = up.map(x => x.d).sort()[0] || '';
    const r = {
      Title: e.nom,
      NumEquipe: e.id,
      FINESS: String(e.finess || '').replace(/\s/g, ''),
      Commune: e.commune,
      Departement: e.dep,
      Adresse: e.adr,
      Existence: e.exist,
      Sites: e.site,
      NombreSites: +e.nbs || 1,
      CPTS: e.cpts,
      AdhesionFEMAS: e.adhesion,
      SignatureACI: e.aci,
      ProjetSante: e.ps,
      FormeJuridique: e.forme,
      Statuts: e.statuts,
      ReglementInterieur: e.ri,
      Professions: e.pro.map(p => (p[1] ? p[1] + ' ' + p[0] : p[0])).join('\n'),
      Leader: e.leader,
      Coordination: e.coordo,
      CoordinationType: e.coType,
      CoordinationTemps: e.coTps,
      Contacts: ecrireTout(e.ct, CT.ec),
      AutresDemandes: ecrireTout(e.aut, AU.ec),
      CPTSAdhesion: e.cptsA,
      AdhesionType: e.adhT,
      Plexus: e.plexus,
      LeaderNom: e.leadN,
      CoordinationNom: e.coorN,
      CoordinationDemarrage: e.dem,
      FormationPACTE: e.pacte,
      RevisionProjet: [e.rev, e.revA].filter(Boolean).join(', '),
      ThematiquesProjet: (e.pdsT || []).join(', '),
      FormesJuridiques: (e.fj || []).join(', '),
      FormePrecisions: e.fjP,
      Code: f.code,
      DateDemande: f.date,
      Canal: f.canal,
      Origine: f.origine,
      Nature: f.portee,
      Interlocuteur: f.par,
      Demande: f.demande,
      DemandeFormulee: f.form || '',
      NotesInternes: f.note || '',
      Thematiques: f.themes.map(i => TH[i]).join('\n'),
      MotifPrincipal: f.motif === '' ? '' : TH[f.motif],
      Urgence: f.urg,
      Parcours: f.parcours,
      Etape: ETAPES[f.etape],
      Statut: f.statut === 'À préciser' ? '' : f.statut,
      TypeAccompagnement: f.type,
      PhaseVie: f.phase,
      Referent: f.ref,
      QuiALaMain: f.main,
      AccordARS: f.accord,
      SuiteDonnee: f.suite,
      Solution: f.sol,
      PointSituation: f.point,
      Echeances: ecrireTout(up, EC.ec),
      ProchaineEcheance: pro,
      Actions: ecrireTout(f.act, AC.ec),
      Suivi: ecrireTout(f.sv, SV.ec),
      Journal: JO.ecrire(f.sv, f.perdus),
      Navettes: ecrireTout(f.nv, NV.ec),
      NavetteTextes: NT.ec(f.br),
      Dossier: f.dossier
    };
    J.forEach(([k, c]) => {
      r[c] = f.j[k] || '';
    });
    for (const k of CHAMPS)
      if (r[k] == null) r[k] = '';
      else if (typeof r[k] === 'string') r[k] = r[k].trim();
    return r;
  }

  // ---------- liste ----------
  async function verifier() {
    let cols;
    try {
      cols = (await appel(LISTE() + '/columns?$top=200')).value;
    } catch (e) {
      if (e.status === 404)
        throw new Error(
          'La liste « ' +
            C.liste +
            " » est introuvable, ou votre compte n'y a pas accès. Elle est réservée aux salariés de la FEMAS."
        );
      if (e.status === 403) throw new Error("Votre compte n'a pas accès à la liste « " + C.liste + ' » du site CPOMOS.');
      throw e;
    }
    FACULTATIFS.forEach(k => {
      const i = CHAMPS.indexOf(k);
      if (i >= 0 && !cols.some(c => c.name === k)) CHAMPS.splice(i, 1);
    });
    const abs = CHAMPS.filter(k => !cols.some(c => c.name === k));
    if (abs.length) throw new Error('Colonnes absentes de la liste : ' + abs.join(', ') + '.');
    const ref = cols.find(c => c.name === 'Referent');
    return { referents: (ref.choice && ref.choice.choices) || [] };
  }
  // Noms et adresses des comptes FEMAS du site : aucun n'est écrit dans ce dépôt
  async function annuaire() {
    const j = await appel(
      GR + '/sites/' + C.siteId + '/lists/' + C.annuaire + '/items?$expand=fields($select=EMail,FirstName,LastName)&$top=500'
    );
    return j.value
      .filter(
        i => !C.horsReferents.includes(+i.id) && i.fields && i.fields.LastName && /@femas-hdf\.fr$/i.test(i.fields.EMail || '')
      )
      .map(i => ({ pre: i.fields.FirstName || '', nom: i.fields.LastName, mail: i.fields.EMail.toLowerCase() }));
  }
  async function lireLignes() {
    const L = [];
    let u = LISTE() + '/items?$expand=fields&$top=500';
    while (u) {
      const j = await appel(u);
      j.value.forEach(it => L.push(ligne(it)));
      u = j['@odata.nextLink'];
    }
    return L;
  }
  const ligne = it => ({
    id: +it.id,
    tag: it.eTag,
    modif: it.lastModifiedDateTime || '',
    par: (it.lastModifiedBy && it.lastModifiedBy.user && it.lastModifiedBy.user.displayName) || '',
    r: simple(it.fields || {})
  });
  const relire = async id => ligne(await appel(LISTE() + '/items/' + id + '?$expand=fields'));
  async function creer(r) {
    const c = {};
    for (const k of CHAMPS) if (r[k] !== '') c[k] = r[k];
    const it = await appel(LISTE() + '/items', { method: 'POST', body: JSON.stringify({ fields: versGraph(c) }) });
    return relire(it.id);
  }

  // Fusion ligne à ligne : mes lignes, plus celles ajoutées ailleurs, moins celles retirées ailleurs
  function fusion(base, moi, eux, date) {
    const B = base.split('\n').filter(Boolean),
      M = moi.split('\n').filter(Boolean),
      X = eux.split('\n').filter(Boolean);
    const out = M.filter(l => X.includes(l) || !B.includes(l));
    X.filter(l => !B.includes(l) && !out.includes(l)).forEach(l => {
      const cle = z => (date && /^\d\d\/\d\d\/\d\d/.test(z) ? z.slice(6, 8) + z.slice(3, 5) + z.slice(0, 2) : '');
      const i = date ? out.findIndex(z => cle(z) && cle(z) <= cle(l)) : -1;
      i < 0 ? out.push(l) : out.splice(i, 0, l);
    });
    return out.join('\n');
  }
  // Journal : même fusion, passage par passage. Si deux personnes ont repris le même passage, les deux versions sont gardées
  function fusionJ(base, moi, eux) {
    const B = JO.blocs(base),
      M = JO.blocs(moi),
      X = JO.blocs(eux),
      out = M.filter(b => X.includes(b) || !B.includes(b));
    return [...out, ...X.filter(b => !B.includes(b) && !out.includes(b))].join('\n\n');
  }
  // Textes de la navette : chacun garde ce qu'il a changé ; si deux personnes changent le même texte, le dernier enregistré l'emporte (l'autre reste dans l'historique des versions)
  function fusionN(base, moi, eux) {
    const B = NT.lire(base),
      M = NT.lire(moi),
      X = NT.lire(eux);
    for (const k of ['mots', 'syn'])
      for (const m of ['Activation', 'Étape', 'Clôture'])
        if (M[k][m] !== B[k][m]) {
          if (M[k][m] == null) delete X[k][m];
          else X[k][m] = M[k][m];
        }
    return NT.ec(X);
  }
  // Écrit les seuls champs modifiés, sur la ligne relue juste avant. Rend la ligne enregistrée et les champs en conflit (valeur d'ailleurs gardée)
  async function modifier(id, base, moi) {
    for (let essai = 0; ; essai++) {
      const eux = await relire(id),
        chg = {},
        conflits = [];
      for (const k of CHAMPS) {
        if (moi[k] === base[k]) continue;
        if (eux.r[k] === base[k]) chg[k] = moi[k];
        else if (eux.r[k] === moi[k]) continue;
        else if (k === 'Journal') chg[k] = fusionJ(String(base[k]), String(moi[k]), String(eux.r[k]));
        else if (k === 'NavetteTextes') chg[k] = fusionN(String(base[k]), String(moi[k]), String(eux.r[k]));
        else if (LIGNES.has(k)) chg[k] = fusion(String(base[k]), String(moi[k]), String(eux.r[k]), k === 'Suivi');
        else if (k !== 'ProchaineEcheance') conflits.push(k);
      }
      if (!Object.keys(chg).length) return { l: eux, conflits, par: eux.par };
      try {
        await appel(LISTE() + '/items/' + id + '/fields', {
          method: 'PATCH',
          headers: { 'If-Match': eux.tag },
          body: JSON.stringify(versGraph(chg))
        });
        return { l: await relire(id), conflits, par: eux.par };
      } catch (e) {
        if (e.status !== 412 || essai > 2) throw e;
      }
    }
  }

  // ---------- dossiers SharePoint : <dossiers>/<année>/<équipe> ----------
  const enfants = async u => {
    const L = [];
    while (u) {
      const j = await appel(u);
      L.push(...j.value);
      u = j['@odata.nextLink'];
    }
    return L;
  };
  async function annee(y) {
    try {
      return (await enfants(parChemin(C.dossiers + '/' + y) + '/children?$top=200&$select=id,name,folder,webUrl')).filter(
        x => x.folder
      );
    } catch (e) {
      if (e.status === 404) return [];
      throw e;
    }
  }
  async function fichiers(id, prof = 0, sous = '', chemin = '') {
    const L = await enfants(
        GR +
          '/drives/' +
          C.driveId +
          '/items/' +
          id +
          '/children?$top=200&$select=id,name,folder,file,size,webUrl,lastModifiedDateTime'
      ),
      out = L.filter(x => x.file).map(x => ({
        nom: x.name,
        url: /^https:\/\//.test(x.webUrl) ? x.webUrl : '',
        d: jour(x.lastModifiedDateTime),
        sous,
        chemin,
        taille: x.size || 0
      }));
    if (prof < 2)
      for (const x of L.filter(x => x.folder && x.folder.childCount))
        out.push(...(await fichiers(x.id, prof + 1, x.name, (chemin ? chemin + '/' : '') + x.name)));
    return out;
  }
  const nomDossier = n =>
    n
      .replace(/["*:<>?/\\|#%]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[ .~]+|[ .]+$/g, '')
      .slice(0, 100);
  async function creerDossier(y, nom) {
    const mk = (parent, n) =>
      appel(parChemin(parent) + '/children', {
        method: 'POST',
        body: JSON.stringify({ name: n, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' })
      }).catch(e => {
        if (e.status !== 409) throw e;
      });
    const n = nomDossier(nom);
    if (!n) throw new Error("nom d'équipe inutilisable pour un dossier");
    await mk(C.dossiers, String(y));
    await mk(C.dossiers + '/' + y, n);
    return n;
  }
  async function deposer(id, fichier, remplace) {
    const rep = await brut(
      GR +
        '/drives/' +
        C.driveId +
        '/items/' +
        id +
        ':/' +
        encodeURIComponent(fichier.name) +
        ':/content?@microsoft.graph.conflictBehavior=' +
        (remplace ? 'replace' : 'rename'),
      { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: fichier }
    );
    if (!rep.ok) throw new Error('dépôt de ' + fichier.name + ' refusé (code ' + rep.status + ')');
    return (await rep.json().catch(() => ({}))).name || fichier.name;
  }

  // ---------- personnes formées (indicateur du CPOM) : une ligne par année, sans nom ----------
  const FORMES = () => GR + '/sites/' + C.siteId + '/lists/' + C.formes + '/items';
  async function lireFormes() {
    const o = {};
    (await appel(FORMES() + '?$expand=fields&$top=200')).value.forEach(i => {
      o[i.fields.Title] = [+i.fields.Facilitateurs || 0, +i.fields.Mediateurs || 0];
    });
    return o;
  }
  async function ecrireFormes(y, v) {
    const l = (await appel(FORMES() + '?$expand=fields&$top=200')).value.find(i => i.fields.Title === String(y)),
      c = { Facilitateurs: v[0], Mediateurs: v[1] };
    return l
      ? appel(FORMES() + '/' + l.id + '/fields', { method: 'PATCH', body: JSON.stringify(c) })
      : appel(FORMES(), { method: 'POST', body: JSON.stringify({ fields: { Title: String(y), ...c } }) });
  }

  window.FACDATA = {
    get demo() {
      return S.demo;
    },
    get moi() {
      return S.moi || {};
    },
    get compte() {
      return S.compte && S.compte.username;
    },
    connexion,
    verifier,
    annuaire,
    lireLignes,
    creer,
    modifier,
    versEquipe,
    versDemande,
    versLigne,
    CHAMPS,
    EQUIPE,
    auj,
    annee,
    fichiers,
    creerDossier,
    deposer,
    nomDossier,
    lireFormes,
    ecrireFormes,
    _test: { fusion, simple, NT, fusionN }
  };
})();
