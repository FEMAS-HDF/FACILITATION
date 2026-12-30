// Bilan avec l'équipe : état, et règle des trois mois après le plan d'action

// Bilan avec l'équipe : fait (jalon daté), prévu (échéance « Bilan de l'accompagnement »), proposé (navette envoyée) ou à proposer
const OBJET_BILAN = "Bilan de l'accompagnement";
const RECONNAIT_BILAN = /bilan de l.accompagnement|temps de bilan|évaluation à distance/i;

// Où en est le bilan avec l'équipe
const etatBilan = f => {
  if (f.j.eval)
    return {
      k: 'fait',
      d: f.j.eval
    };
  const x = f.ech.filter(x => !x.ok && RECONNAIT_BILAN.test(x.o)).sort((a, b) => (a.d < b.d ? -1 : 1))[0];
  if (x)
    return {
      k: 'prevu',
      d: x.d,
      x
    };
  const n = f.nv.filter(x => x.m == 'Clôture').sort((a, b) => (a.d < b.d ? 1 : -1))[0];
  return n
    ? {
        k: 'propose',
        d: n.d
      }
    : {
        k: 'afaire'
      };
};

// Date proposée : trois mois après la remise du plan d'action ; jamais enregistrée d'office
const bilanPropose = f => {
  if (!estActivee(f) || !f.j.plan || f.statut != 'En cours' || ['fait', 'prevu'].includes(etatBilan(f).k)) return '';
  const d = new Date(f.j.plan + 'T12:00'),
    j = d.getDate();
  d.setMonth(d.getMonth() + 3);
  if (d.getDate() != j) d.setDate(0);
  return d.toISOString().slice(0, 10);
};
const bilanTexte = f => {
  const b = etatBilan(f);
  return {
    fait: 'fait le ' + dateCourte(b.d),
    prevu: (b.d < aujourdhui ? 'était prévu le ' : 'prévu le ') + dateCourte(b.d),
    propose: 'proposé le ' + dateCourte(b.d) + ', date à fixer',
    afaire: 'à proposer'
  }[b.k];
};
