// Alerte quand deux dossiers d'une même équipe ne disent pas la même chose

// Équipe suivie dans deux dossiers : signale les renseignements qui diffèrent d'un dossier à l'autre, la bonne version se choisit d'un clic
const NOMS_COLONNES = {
  Title: "Nom de l'équipe",
  Commune: 'Commune',
  Departement: 'Département',
  Adresse: 'Adresse',
  Contacts: 'Contacts',
  Professions: 'Professionnels',
  LeaderNom: 'Leader',
  Leader: 'Fonction du leader',
  CoordinationNom: 'Coordination',
  Coordination: 'Fonction de la coordination',
  CoordinationType: 'Coordination interne ou externe',
  CoordinationTemps: 'Temps de coordination',
  NombreSites: 'Nombre de sites',
  Sites: 'Sites',
  AdhesionFEMAS: 'Adhésion FEMAS',
  SignatureACI: "Signature de l'ACI",
  ProjetSante: 'Projet de santé',
  FormeJuridique: 'Forme juridique',
  FormesJuridiques: 'Forme juridique',
  ReglementInterieur: 'Règlement intérieur',
  AutresDemandes: 'Autres demandes'
};
const versionTexte = t =>
  t.trim()
    ? t
        .trim()
        .split('\n')
        .map(l =>
          echappe(
            l
              .split(';')
              .map(x => x.trim())
              .filter(Boolean)
              .join(', ')
          )
        )
        .join('<br>')
    : '<span class="vide">Rien</span>';

// Onglet Équipe : écarts à trancher
const panneauEcarts = e =>
  e.ecarts?.length
    ? `<section class="ec"
        ><h3>Les dossiers de cette équipe ne disent pas la même chose</h3>${e.ecarts
          .map(
            x =>
              `<p><b>${echappe(NOMS_COLONNES[x.k] || x.k)}</b></p
                ><div class="ecg"
                  >${x.v.map(v => `<div><small>Dossier de ${echappe(String(v.a || 'date inconnue'))}</small><p>${versionTexte(v.t)}</p><button class="btn" data-ec="${echappe(x.k)}" data-ei="${echappe(String(v.id))}">Garder cette version</button></div>`).join('')}</div
                >`
          )
          .join('')}</section
      >`
    : '';
document.addEventListener('click', ev => {
  const b = ev.target.closest?.('[data-ec]');
  if (!b) return;
  ev.stopPropagation();
  const e = equipeCourante(),
    k = b.dataset.ec,
    x = e.ecarts.find(q => q.k == k),
    v = x.v.find(q => String(q.id) == b.dataset.ei);
  if (!estDemo()) gardeVersion(e, k, v.t);
  e.ecarts = e.ecarts.filter(q => q != x);
  affiche();
  message("Version gardée dans les dossiers de l'équipe");
});
