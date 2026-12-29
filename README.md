# Suivi des facilitations, FEMAS Hauts-de-France

Appli web de pilotage de la facilitation des équipes de MSP : carte, tableau, Kanban, indicateurs, fiche équipe et fiche navette.
Même socle que VPS et TREMPLIN : page web sans serveur, connexion Microsoft Entra ID, données dans une liste SharePoint.

Adresse prévue : https://apps.femas-hdf.fr/FACILITATION/. Démonstration (données fictives, sans connexion ni écriture) : ajouter `?demo`.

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
- `python3 -m http.server 5173`, puis http://localhost:5173
- `./publier.sh "message"`
