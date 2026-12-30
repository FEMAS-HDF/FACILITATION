// Écran Indicateurs

const mediane = a => {
  a = a.sort((x, y) => x - y);
  return a.length ? (a.length % 2 ? a[a.length >> 1] : Math.round((a[a.length / 2 - 1] + a[a.length / 2]) / 2)) : null;
};
let listesIndicateurs = {};
const projetAncien = (e, Y) => {
  const m = String(e.ps).match(/\b(?:19|20)\d\d\b/g);
  return !!m && +Y - Math.max(...m) >= 5;
};
let personnesFormees = {
  2025: [3, 1],
  2026: [5, 2]
};
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset?.fo == null) return;
  const n = Math.max(0, Math.round(+t.value || 0));
  t.value = n;
  (personnesFormees[anneeIndicateurs] ??= [0, 0])[+t.dataset.fo] = n;
  if (estDemo()) return message('Chiffre ' + anneeIndicateurs + ' modifié');
  const y = anneeIndicateurs;
  FACDATA.ecrireFormes(y, personnesFormees[y])
    .then(() => message('Chiffre ' + y + ' enregistré'))
    .catch(e => message('Chiffre non enregistré : ' + e.message));
});

// Écran Indicateurs
function ecranIndicateurs() {
  listesIndicateurs = {};
  const Y = anneeIndicateurs,
    inY = x => x && x.startsWith(Y),
    en = demandes.filter(f => f.statut == 'En cours'),
    rec = demandes.filter(f => inY(anneeDemande(f))),
    ac = demandes.filter(
      f =>
        estActivee(f) &&
        (f.statut != 'À préciser' || anneeDemande(f) == Y) &&
        (f.j.activation || anneeDemande(f) || '9') <= Y + '-12-31' &&
        (!f.j.cloture || f.j.cloture >= Y + '-01-01')
    ),
    nw = demandes.filter(f => estActivee(f) && inY(f.j.activation || anneeDemande(f))),
    clo = demandes.filter(f => estActivee(f) && inY(f.j.cloture)),
    dur = mediane(clo.filter(f => f.j.activation).map(f => joursEntre(f.j.activation, f.j.cloture))),
    temps = demandes.reduce((t, f) => t + f.sv.filter(l => inY(l.d)).reduce((a, l) => a + (+l.h || 0), 0), 0),
    ask = demandes.filter(f => estActivee(f) && f.j.plan && !f.j.eval && bilanPropose(f) && bilanPropose(f) < aujourdhui),
    rev = demandes.filter(f => demandes.filter(x => x.e == f.e).length > 1);
  const K = (id, v, t, sm, l, c = 'var(--ink)') => {
      listesIndicateurs[id] = [t, l];
      return `<button data-set="${id}" style="--c:${c}"
        ><span class="n">${v}</span><b>${t}</b><small>${sm}</small></button
      >`;
    },
    B = (id, t, rows, c) => {
      const m = Math.max(1, ...rows.map(r => r[1].length));
      return `<section class="bx"
        ><h3>${t}</h3>${rows
          .map((r, i) => {
            listesIndicateurs[id + i] = [t + ' : ' + r[0], r[1]];
            return `<button class="hb" data-set="${id + i}" style="--c:${r[2] || c}"
              ><span>${echappe(r[0])}</span><s style="width:${(r[1].length / m) * 100}%"></s><b>${r[1].length}</b></button
            >`;
          })
          .join('')}</section
      >`;
    };
  const cl = demandes.filter(f => f.sol && inY(f.j.cloture)),
    pa = ac.filter(f => f.themes.includes(THEME_PROJET_SANTE)),
    pd = demandes.filter(f => inY(f.j.projet)),
    pt = [...new Set([...pa, ...pd])],
    atl = f => f.sv.filter(l => l.k == 'Atelier' && inY(l.d)).length,
    mots = [...new Set(cl.map(f => f.motif))].sort(),
    sols = SOLUTIONS.filter(x => cl.some(f => f.sol == x));
  return `<div class="ih"><h2>Pilotage courant</h2><span class="mute">Chaque chiffre ouvre sa liste</span></div
    ><div class="kp"
      >${K('a', en.length, 'Demandes en cours', 'dont ' + pluriel(en.filter(f => !estActivee(f)).length, 'non activée'), en)}${K(
        'b',
        en.filter(f => f.main == 'FEMAS').length,
        'La FEMAS a la main',
        'une action nous attend',
        en.filter(f => f.main == 'FEMAS')
      )}${K(
        'c',
        en.filter(f => alertes(f).length).length,
        'En alerte',
        'échéance, accord ou silence',
        en.filter(f => alertes(f).length),
        'var(--red)'
      )}${K('n', demandes.filter(navetteConseillee).length, 'Navettes à envoyer', 'activation, étape ou clôture', demandes.filter(navetteConseillee), 'var(--e1)')}${K('d', ask.length, 'Bilans à programmer', 'plan remis depuis plus de trois mois', ask)}</div
    >
    <div class="ih"
      ><h2>Activité de l'année ${Y}</h2
      ><div class="sg"
        >${[...new Set([aujourdhui.slice(0, 4), ...demandes.map(anneeDemande)])]
          .filter(Boolean)
          .sort()
          .reverse()
          .map(y => `<button data-y="${y}" aria-pressed="${y == Y}">${y}</button>`)
          .join('')}</div
      ></div
    ><div class="kp"
      >${K('e', rec.length, 'Sollicitations reçues', 'activées ou non', rec)}${K('f', nw.length, 'Facilitations activées', "dans l'année", nw)}${K(
        'i',
        dureeTexte(temps),
        'Temps tracé',
        'durées du Suivi',
        demandes.filter(f => f.sv.some(l => inY(l.d)))
      )}${K('k', new Set(rev.map(f => f.e)).size, 'Équipes revenues', 'toutes années', rev)}</div
    >
    <div class="g2"
      >${B('m', 'Suite donnée aux sollicitations', [
        ['Activée', rec.filter(estActivee), 'var(--e2)'],
        ['Conseil donné', rec.filter(f => f.suite == 'Conseil donné'), 'var(--e1)'],
        ['Orientée', rec.filter(f => f.suite == 'Orientée'), 'var(--out)'],
        ['Sans suite', rec.filter(f => f.suite == 'Sans suite'), 'var(--out)'],
        ['À décider', rec.filter(f => !f.suite), 'var(--red)']
      ])}${B('o', 'Avancement des facilitations suivies', [
        ['Activées', ac, 'var(--e2)'],
        ['Cadrage posé', ac.filter(f => f.j.cadrage), 'var(--e2)'],
        ["Plan d'action remis", ac.filter(f => f.j.plan), 'var(--e3)'],
        ['Mise en œuvre suivie', ac.filter(f => f.j.oeuvre), 'var(--e3)'],
        ["Bilan fait avec l'équipe", ac.filter(f => f.j.eval), 'var(--e4)']
      ])}${B(
        't',
        'Thématiques des demandes',
        THEMATIQUES.map((t, i) => [t, rec.filter(f => f.themes.includes(i))])
          .filter(r => r[1].length)
          .sort((a, b) => b[1].length - a[1].length),
        'var(--ac)'
      )}${B(
        'p',
        'Départements',
        DEPARTEMENTS.map(x => [x[1], rec.filter(f => equipeDe(f).dep == x[0])]).sort((a, b) => b[1].length - a[1].length),
        'var(--ac)'
      )}</div
    >
    <div class="ih"><h2>CPOM, facilitateur mis à disposition</h2><span class="mute">Annexe 1 de l'avenant n° 4</span></div
    ><div class="kp"
      >${K('g', new Set(ac.map(f => f.e)).size, 'MSP accompagnées', 'ayant bénéficié de cet appui', ac)}${K('h', dur == null ? '–' : dur + ' j', 'Durée médiane de la mission', "de l'activation à la clôture", clo)}${K(
        'q',
        ac.filter(f => !f.accord).length,
        'Validations ARS à dater',
        'préalable à chaque mission',
        ac.filter(f => !f.accord),
        ac.some(f => !f.accord) ? 'var(--red)' : 'var(--ink)'
      )}<div class="fo2"
        ><b>Personnes formées en ${Y}</b
        >${['facilitateurs', 'médiateurs'].map((t, i) => `<label><input type="number" min="0" max="999" data-fo="${i}" value="${personnesFormees[Y]?.[i] ?? 0}" /> ${t}</label>`).join('')}</div
      ></div
    >
    <section class="bx" style="margin-top:12px"
      ><h3>Motifs de difficulté et solutions, dossiers clos en ${Y}</h3
      ><div style="overflow-x:auto"
        >${
          cl.length
            ? `<table
                ><thead
                  ><tr><th>Motif principal</th>${sols.map(x => `<th>${echappe(x)}</th>`).join('')}</tr></thead
                ><tbody
                  >${mots.map(m => `<tr><td>${echappe(THEMATIQUES[m])}</td>${sols.map(x => `<td>${cl.filter(f => f.motif === m && f.sol == x).length || ''}</td>`).join('')}</tr>`).join('')}</tbody
                ></table
              >`
            : '<p class="mute">Aucun dossier clos cette année.</p>'
        }</div
      ></section
    >
    <div class="ih"
      ><h2>CPOM, actualisation des projets de santé</h2><span class="mute">Objectif : 5 projets actualisés par an</span></div
    ><div class="kp"
      >${K('r', new Set(pa.map(f => f.e)).size, 'MSP accompagnées', 'axe « réécriture du projet de santé »', pa)}${K(
        'u',
        pa.reduce((t, f) => t + atl(f), 0),
        'Ateliers réalisés',
        'notés « Atelier » au Suivi',
        pa.filter(atl)
      )}${K('v', pd.length + ' / 5', 'Projets actualisés', 'selon la date saisie dans la demande', pd)}</div
    >
    <section class="bx" style="margin-top:12px"
      ><h3>MSP accompagnées dans la réécriture en ${Y}</h3
      ><div style="overflow-x:auto"
        >${
          pt.length
            ? `<table
                ><thead
                  ><tr
                    ><th>MSP</th><th>Projet en vigueur</th><th>Ateliers</th><th>Validation ARS</th
                    ><th>Projet actualisé le</th></tr
                  ></thead
                ><tbody
                  >${pt
                    .map(f => {
                      const e = equipeDe(f);
                      return `<tr data-e="${e.id}" data-f="${f.id}" tabindex="0"
                        ><td>${echappe(e.nom)}</td
                        ><td
                          >${e.ps ? echappe(e.ps) + (projetAncien(e, Y) ? ' <span class="al">plus de 5 ans</span>' : '') : '<span class="vide">À renseigner</span>'}</td
                        ><td>${atl(f) || ''}</td><td>${f.accord ? dateCourte(f.accord) : '<span class="al">À dater</span>'}</td
                        ><td>${dateCourte(f.j.projet)}</td></tr
                      >`;
                    })
                    .join('')}</tbody
                ></table
              >`
            : '<p class="mute">Aucune demande ne porte encore cet axe. Il se coche dans « Modifier la demande », thématiques.</p>'
        }</div
      ></section
    >`;
}
