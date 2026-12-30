# Mobilité et mouvements internes

Code : `packages/apps/esm-rh-app/src/domain/mobilite/` (règles pures), `features/mobilite/` (écrans),
`data/ports/mobility.ts` (contrat), `data/demo/mobility-*.ts` (démonstration).

## Principe
Un mouvement se décrit sur des axes séparés, jamais mélangés.

| Axe | Porté par |
| --- | --- |
| Nature | type de mouvement (classé en familles) |
| Origine | qui déclenche |
| Motif | pourquoi |
| Régime | déduit de l'effet du type : définitif ou temporaire |
| Destination | poste (la Dimension, le métier et le supérieur en découlent) |

Mouvement, motif, acte de décision et affectation sont des enregistrements distincts.

## Ce que l'organisation règle (Paramétrage → Règles de mobilité)
Types (activer, créer), familles, origines, motifs, circuits, ordre des niveaux, préfixe des références.
Par type : effet, sens attendu, origines admises, circuit (et circuit propre à une demande de l'agent),
pièces exigées, confidentialité, contrôles avec valeur et sévérité (bloquant ou avertissement).
Un dossier soumis garde la copie de son type et de son circuit.

## Effets sur les affectations
| Effet | À la prise de fonction | Au retour |
| --- | --- | --- |
| Définitif | clôt l'origine la veille, crée une principale | nouveau mouvement |
| Temporaire, poste réservé | origine suspendue (hors quotité), affectation temporaire | suspension levée |
| Temporaire, cumulé | affectation ajoutée, hors quotité | clôture de l'ajout |
| Sans affectation | trace seule (délégation) | clôture du dossier |

## Cycle du dossier
Brouillon → instruction (attente possible) → validé → décidé (acte) → pris en fonction → terminé.
Un circuit sans acte passe directement à « décidé ». Renvoi pour complément : retour au brouillon, nouveau passage.
Rejet et annulation sont définitifs ; un mouvement exécuté se corrige par un nouveau mouvement.
Étapes : avis et entretien n'arrêtent pas le dossier ; accord et validation défavorables le rejettent.
Une étape sans acteur trouvé revient aux gestionnaires RH ; une étape peut être réattribuée avec motif.
Les dossiers liés (permutation, réorganisation) s'exécutent ensemble ou pas du tout.

## Couverture des situations métier
| Situations | Se traduisent par |
| --- | --- |
| Promotion au concours, au mérite, à l'ancienneté, sur sélection, après formation | Promotion + motif |
| Emploi de direction, poste de commandement | Nomination à un emploi supérieur |
| Rétrogradations, déclassement, fin de commandement | types descendants |
| Mobilité fonctionnelle, de métier, de spécialité, de filière | Changement de fonction ou Reconversion |
| Mutations entre services, directions, établissements, Dimensions, zones | Mutation ou Mutation géographique ; l'écart est calculé |
| Restructuration, suppression, fusion, scission, fermeture, transfert | Réaffectation organisationnelle + motif |
| Aptitude, santé, risques, inadéquation | Reclassement ou Aménagement + motif |
| Intérim, suppléance, mission | temporaire cumulé |
| Détachement, mise à disposition, renfort, projet, rotation, immersion, stage | temporaire, poste réservé |
| Délégation de fonctions ou de signature | Délégation (sans affectation) |
| Demandes de l'agent (rapprochement, convenance, études…) | origine « Demande de l'agent » + motif |
| Réintégrations et retours | Réintégration + motif, ou « Constater le retour » d'un temporaire |

## Appels à candidatures internes (`/rh/mobilite/appels`)
Brouillon → ouvert → clos → pourvu (ou annulé). Une candidature par personne et par appel ; dates et
ancienneté contrôlées. La note et l'appréciation restent entre gestionnaires. Retenir une personne crée
un dossier de mouvement en brouillon (origine « candidature interne ») ; le rejeter ou l'annuler remet la
candidature en présélection.

## Réorganisation en masse (`/rh/mobilite/reorganisations`)
Lignes saisies ou collées (`matricule ; code du poste`), contrôlées avant écriture. Création tout ou rien,
puis actions groupées : soumettre, valider ses étapes, enregistrer un acte commun, constater les prises de
fonction. « Indivisible » exécute tous les dossiers ensemble. Chaque refus est rapporté dossier par dossier.

## Actes, pièces, notifications
- Modèles d'actes réglables avec champs `{{…}}` ; l'acte émis est figé, imprimable ou enregistrable en PDF.
- Pièces et CV : fichiers gardés dans IndexedDB (navigateur), formats bureautiques et images, taille réglable.
- Notifications dans l'application ; échéances calculées à la consultation ; relance à la demande.

## Ce qui attend un serveur
- Envoi par courriel ou SMS, relances automatiques programmées.
- Stockage partagé des fichiers, analyse antivirus, signature électronique.
- Droits et confidentialité à revérifier côté serveur.

## Hors périmètre
- Changement d'employeur légal : il relève de la relation de travail.
- Aucun montant de rémunération : seul un indicateur « à transmettre à la paie ».
- L'accord personnel n'est donnable que par la personne, depuis son compte.
- Pendant un temporaire, la supervision et les congés suivent l'affectation d'origine.
- Rendu navigateur, impression, mobile et lecteur d'écran non testés.
