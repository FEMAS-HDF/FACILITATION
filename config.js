// Réglages de l'appli « Suivi des facilitations » (FEMAS HDF).
// Ces identifiants ne sont pas des secrets : ils désignent l'appli inscrite dans Entra ID et l'emplacement des données.
// Les droits restent ceux de la personne connectée sur le site SharePoint CPOMOS.
window.FACONFIG = {
  clientId: 'cd70cc48-6c14-4fa6-87fc-1dee82741e47', // Entra ID : application « FACILITATION »
  tenantId: '2fd5f607-3a7c-4f83-bcf4-f93150a483d3', // annuaire FEMAS Hauts-de-France
  siteId: 'femashdf.sharepoint.com,f1b9f760-81d6-4a8d-acb7-d215460e0901,f44c56ed-0ade-452f-9692-3d9216aa2204', // site CPOMOS
  liste: 'Suivi facilitations',                     // liste SharePoint, une ligne par demande
  driveId: 'b!YPe58daBjUqst9IVRg4JAe1WTPTeCi9FlpI9khaqIgQShjkazWshQaffxVQjrt5Z', // bibliothèque Documents de CPOMOS
  annuaire: '5d61490e-5ef4-4d83-854c-5dc5ea3d7b73', // liste des comptes du site : noms et adresses des référents, lus à la connexion
  horsReferents: [51, 56],                          // comptes de l'annuaire qui ne sont jamais référents (numéros dans cette liste)
  formes: '28031fab-73fe-425f-adfe-2be628417064',   // liste « Personnes formees facilitation », une ligne par année
  dossiers: 'PACTE/FACILITATION',                   // puis /<année>/<équipe>
  rafraichir: 300000,                               // relecture toutes les 5 minutes
  neuf: true,                                       // nouveautés du 30/12/2026 actives aussi dans la vraie appli (false : démonstration seulement)
  claude: 'https://claude.ai/project/019f6596-0250-7486-816b-cbf760267865', // projet FACILITATION, réservé à ses membres
  suite: false,                                     // bouton « Demander à Claude » et copie Word du journal : démonstration seulement tant que ce réglage est à false
  scopes: ['User.Read', 'Sites.ReadWrite.All']
};

// Affichage sur téléphone et tablette : suit le réglage « neuf ».
if (window.FACONFIG.neuf || /[?&]demo\b/.test(location.search)) addEventListener('DOMContentLoaded', () => document.body.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'telephone.css' })));
