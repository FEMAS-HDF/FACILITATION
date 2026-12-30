# Suivi des facilitations, FEMAS Hauts-de-France

Appli web de pilotage de la facilitation des équipes de MSP : carte, tableau, Kanban, indicateurs, fiche équipe et fiche navette.
Même socle que VPS et TREMPLIN : page web sans serveur, connexion Microsoft Entra ID, données dans une liste SharePoint.

Adresse : https://apps.femas-hdf.fr/FACILITATION/. Démonstration (données fictives, sans connexion ni écriture) : ajouter `?demo`.

## Organisation du code
Pas d'outil de fabrication : les fichiers du dépôt sont ceux que le navigateur lit. Pour changer l'appli, ouvrir le fichier du sujet.

| Fichier | Rôle |
|---|---|
| `index.html` | page d'accueil de l'appli : en-tête, zones vides, liste des fichiers à charger (l'ordre compte) |
| `css/appli.css`, `css/telephone.css` | mise en forme ; adaptation au téléphone et au tactile |
| `js/config.js` | réglages : adresses des listes et des dossiers |
| `js/donnees.js` | connexion Microsoft, lecture et écriture SharePoint |
| `js/carte-contours.js` | contours des départements et des arrondissements, pour dessiner la carte |
| `js/outils.js` | petits outils partagés : recherche dans la page, dates, textes, date du jour |
| `js/demandes.js` | listes de choix, équipes et demandes, filtres, alertes, choses à faire, carte d'une demande |
| `js/bilan.js` | bilan avec l'équipe : état, et règle des trois mois après le plan d'action |
| `js/navette-textes.js` | fiche navette : rubriques par moment, textes proposés, pièces à demander |
| `js/documents.js` | documents SharePoint : lecture des dossiers, tri, dépôt |
| `js/word.js` | fabrication des fichiers Word (journal, passage long, fiche navette) |
| `js/journal.js` | journal : saisie, affichage, limite de 1 500 caractères, copie Word |
| `js/identite.js` | carte d'identité de l'équipe et fiche identité à transmettre |
| `js/ecarts.js` | alerte quand deux dossiers d'une même équipe ne disent pas la même chose |
| `js/claude.js` | bouton « Demander à Claude » |
| `js/navette.js` | fiche navette : contenu, affichage, textes en préparation |
| `js/dossier.js` | écran d'un dossier : en-tête, étapes, onglets, suivi |
| `js/ecran-carte.js` | écran Carte |
| `js/ecran-tableau.js` | écrans Tableau et Kanban |
| `js/ecran-indicateurs.js` | écran Indicateurs |
| `js/interface.js` | affichage de l'écran en cours, messages, copie, ambiance claire ou sombre |
| `js/formulaires.js` | fenêtres de saisie |
| `js/actions.js` | clics, saisies, clavier et glisser-déposer |
| `js/enregistrement.js` | lecture et enregistrement dans la liste SharePoint |
| `js/referents.js` | référents FEMAS : choix et affichage |
| `js/demarrage.js` | lancement de l'appli et relecture régulière |

## Navigation et tailles d'écran
- **Bouton maison** (comme dans VPS) : toute la région, filtres remis au départ. Le logo ramène aussi à la carte, sans toucher aux filtres. Il n'y a pas de bouton Retour ; la touche Échap referme un zoom de la carte.
- **Étapes** : quatre jalons détachés, à la couleur de l'étape ; un clic filtre. Le haut de page ne se déplace jamais d'un écran à l'autre.
- **Ordinateur** : `css/appli.css`. **Tablette** (701 à 1 000 px) et **téléphone** (jusqu'à 700 px) : `css/telephone.css`, chargé seulement sur petit écran ou écran tactile.
- Toute modification d'affichage se vérifie de 360 à 1 920 px, en clair et en sombre.

## Lexique
Noms courts des informations, dans `equipes` (notée `e`) et `demandes` (notée `f`) :

| Équipe | | Demande | |
|---|---|---|---|
| `e.ct` | contacts | `f.sv` | suivi, avec le récit du journal (`r`) |
| `e.pro` | professions | `f.ech` | échéances |
| `e.ps` | projet de santé | `f.act` | actions |
| `e.ri` | règlement intérieur | `f.nv` | fiches navettes envoyées |
| `e.docs` | documents | `f.br` | fiches navettes en préparation |
| `e.aut` | autres demandes à la FEMAS | `f.j` | dates des étapes franchies |
| `e.ecarts` | écarts entre deux dossiers | `f.e` | numéro de l'équipe |

## Où sont les données
| Donnée | Emplacement | Accès par l'appli |
|---|---|---|
| Demandes et équipes | site CPOMOS, liste « Suivi facilitations » | lecture ; écriture des seuls champs modifiés |
| Documents | site CPOMOS, `PACTE/FACILITATION/<année>/<équipe>` | lecture ; création de dossier et dépôt de fichiers à la demande |
| MSP en place | `msp.json` (extraction FINESS, données publiques, sans téléphone) | lecture |

Ce dépôt ne contient aucune donnée réelle de facilitation, aucun contact et aucun secret. `demo/` est entièrement fictif.

## La liste
Une ligne par demande. `NumEquipe` regroupe les demandes d'une équipe ; les champs d'équipe sont répétés sur chacune de ses lignes et mis à jour ensemble. Les colonnes sont décrites dans `liste.json`.

Champs à une information par ligne :
- **Suivi** : `JJ/MM/AA : Type, texte (1,5 h)`, la plus récente en tête
- **Echeances** : `JJ/MM/AA : Type, objet`
- **Actions** : `FEMAS : texte` ou `Équipe : texte`
- **Journal** : un bloc par passage, `=== <ligne du Suivi>`, puis `Présents :`, `Écrit par :`, `Modifié par :`, une ligne vide et le récit
- **NavetteTextes** : textes en préparation, un bloc par rubrique
- **Navettes** : `JJ/MM/AA : Activation, retour JJ/MM/AA : texte`
- **Contacts** : `Nom ; Prénom ; Fonction ; Profession ; Téléphone ; Mail`
- **AutresDemandes** : `JJ/MM/AA : objet (état)`
- **Professions** : `4 Infirmier`

Une ligne écrite autrement à la main est conservée telle quelle.

## Enregistrement
- La ligne est relue juste avant chaque écriture. Le Suivi et les autres champs à lignes sont fusionnés ; pour un champ simple modifié ailleurs entre-temps, la valeur déjà enregistrée est gardée et l'appli le signale.
- En cas de panne, l'appli affiche « Non enregistré » et réessaie toutes les 30 secondes.
- La liste est relue toutes les 5 minutes, jamais pendant une saisie.
- L'appli ne supprime aucune ligne ni aucun fichier.

## Sécurité
- Comptes @femas-hdf.fr de l'annuaire FEMAS seulement. Les droits sont ceux de la personne sur CPOMOS.
- CSP : l'appli ne joint que Microsoft Graph et la connexion Microsoft. Polices Google tolérées.
- Tout texte venant des données est échappé ; seuls les liens `https://` sont ouverts.

## Essayer et publier
Toujours essayer en démonstration (`?demo`) avant de publier.
- `python3 -m http.server 5173`, puis http://localhost:5173
- `./publier.sh "message"` : contrôle le code, change le numéro de version, publie
