**formulaire universel de demande RH**, composé de sections standardisées et de sections spécialisées selon le type de demande.

L'objectif est que n'importe quelle organisation puisse utiliser le système, quel que soit son secteur, sa taille, son organisation interne ou son pays.

Il faut surtout distinguer trois niveaux :

1. **Obligatoire** : information indispensable pour soumettre ou traiter la demande.
2. **Conditionnel** : information obligatoire uniquement dans certains cas.
3. **Facultatif** : information complémentaire qui facilite le traitement.

Je vais te proposer une classification complète, utilisable directement pour concevoir ton SIRH.

# **1. Classification générale des sections**

Voici l'ordre recommandé des sections dans ton système.

# **Structure universelle d'une demande RH**

**01. Identification de la demande**

Obligatoire

Type, objet, catégorie, priorité, date de soumission et référence.

**02. Identification du demandeur**

Obligatoire

Identité, matricule, poste, service, établissement et coordonnées.

**03. Destinataire de la demande (Dimension concernées)**

Obligatoire

Service RH, responsable, gestionnaire ou organisation destinataire.
NB: Le destinataire peut être une dimension (service, établissement, organisation) ou une personne precise (ex: son responsable hiérarchique).

**04. Description de la demande**

Obligatoire

Objet, description, besoin exprimé et résultat attendu.

**05. Motif et justification**

Obligatoire

Raison, contexte, justification et circonstances.

**06. Informations complémentaires**

Conditionnel

Dates, durées, personnes concernées, montants, périodes, lieux et autres paramètres métier.

**07. Pièces justificatives**

Conditionnel

Documents, certificats, attestations, devis, formulaires et preuves.

**08. Déclarations du demandeur**

Conditionnel

Exactitude des informations, engagement, consentements réellement nécessaires et attestations.

**09. Validation hiérarchique**

Selon workflow

Responsable, supérieur hiérarchique, délégataire et approbateurs.

**10. Informations de traitement RH**

Interne RH

Affectation, analyse, commentaires internes, décision et traitement.

**11. Décision et clôture**

Interne RH

Décision finale, motif de refus, date d'exécution, résultat et clôture.

**12. Historique et traçabilité**

Automatique

Horodatages, modifications, validations, notifications et journal d'audit.

# **2. Détail de toutes les sections et informations demandées**

## **Section 01 — Identification de la demande**

Obligatoire

| Information                      | Type de champ    | Niveau       |
| -------------------------------- | ---------------- | ------------ |
| Type de demande                  | Liste déroulante | Obligatoire  |
| Catégorie                        | Liste déroulante | Obligatoire  |
| Sous-catégorie                   | Liste déroulante | Conditionnel |
| Objet / titre                    | Texte court      | Obligatoire  |
| Description courte               | Texte            | Obligatoire  |
| Date de soumission               | Automatique      | Obligatoire  |
| Référence de demande             | Automatique      | Obligatoire  |
| Niveau de priorité               | Sélection        | Conditionnel |
| Niveau d'urgence                 | Sélection        | Conditionnel |
| Canal de soumission              | Automatique      | Facultatif   |
| Confidentialité de la demande    | Sélection        | Conditionnel |
| Demande récurrente               | Oui / Non        | Facultatif   |
| Demande liée à une autre demande | Référence        | Facultatif   |

Exemples de types :

- Congé.
- Absence.
- Autorisation.
- Attestation.
- Formation.
- Mutation.
- Promotion.
- Recrutement.
- Remboursement.
- Réclamation.
- Modification administrative.
- Demande de matériel.
- Demande disciplinaire.

## **Section 02 — Identification du demandeur**

Obligatoire

| Information                    | Type        | Niveau       |
| ------------------------------ | ----------- | ------------ |
| Nom                            | Automatique | Obligatoire  |
| Prénom(s)                      | Automatique | Obligatoire  |
| Matricule                      | Automatique | Obligatoire  |
| Photo de profil                | Automatique | Facultatif   |
| Adresse e-mail professionnelle | Automatique | Obligatoire  |
| Téléphone professionnel        | Automatique | Conditionnel |
| Fonction / poste occupé        | Automatique | Obligatoire  |
| Département / service          | Automatique | Obligatoire  |
| Direction                      | Automatique | Conditionnel |
| Établissement                  | Automatique | Obligatoire  |
| Entité juridique employeur     | Automatique | Obligatoire  |
| Responsable hiérarchique       | Automatique | Obligatoire  |
| Type de contrat                | Automatique | Conditionnel |
| Date d'entrée                  | Automatique | Facultatif   |
| Statut professionnel           | Automatique | Obligatoire  |

**Principe important :** le demandeur ne doit pas ressaisir des informations déjà présentes dans son dossier RH. Le système doit les récupérer automatiquement.

## **Section 03 — Destinataire de la demande**

Obligatoire

| Information                       | Niveau       |
| --------------------------------- | ------------ |
| Organisation destinataire         | Obligatoire  |
| Service destinataire              | Obligatoire  |
| Responsable destinataire          | Conditionnel |
| Gestionnaire RH affecté           | Automatique  |
| Responsable hiérarchique concerné | Automatique  |
| Personne spécifiquement désignée  | Facultatif   |
| Niveau de traitement              | Automatique  |
| Circuit de validation             | Automatique  |

Cette section doit être dynamique : une demande de congé peut aller au responsable hiérarchique, puis aux RH, tandis qu'une demande d'attestation peut aller directement au gestionnaire RH.

## **Section 04 — Description de la demande**

Obligatoire

| Information                           | Niveau       |
| ------------------------------------- | ------------ |
| Objet détaillé                        | Obligatoire  |
| Description complète                  | Obligatoire  |
| Nature du besoin                      | Obligatoire  |
| Situation actuelle                    | Conditionnel |
| Situation souhaitée                   | Conditionnel |
| Résultat attendu                      | Obligatoire  |
| Date souhaitée de réalisation         | Conditionnel |
| Délai souhaité                        | Conditionnel |
| Conséquences en cas de non-traitement | Facultatif   |
| Informations complémentaires          | Facultatif   |

Le champ de description doit accepter un texte suffisamment long.

## **Section 05 — Motif et justification**

Obligatoire

C'est une section particulièrement importante.

| Information                        | Niveau       |
| ---------------------------------- | ------------ |
| Motif principal                    | Obligatoire  |
| Sous-motif                         | Conditionnel |
| Justification détaillée            | Obligatoire  |
| Contexte de la demande             | Conditionnel |
| Circonstances particulières        | Facultatif   |
| Événement déclencheur              | Conditionnel |
| Date de survenance                 | Conditionnel |
| Référence à un événement antérieur | Facultatif   |
| Commentaire explicatif             | Facultatif   |
| Conséquences ou impacts            | Facultatif   |

### **Exemples de motifs génériques**

- Motif personnel.
- Motif familial.
- Motif professionnel.
- Motif médical.
- Motif administratif.
- Motif financier.
- Motif organisationnel.
- Motif exceptionnel.
- Motif réglementaire.
- Motif académique ou formation.
- Autre motif.

Attention : ne rends pas systématiquement obligatoire la divulgation de détails médicaux ou personnels sensibles. Il faut demander uniquement les informations nécessaires au traitement.

## **Section 06 — Informations complémentaires**

Conditionnel

Cette section varie selon la nature de la demande.

| Information                  | Niveau       |
| ---------------------------- | ------------ |
| Date de début                | Conditionnel |
| Date de fin                  | Conditionnel |
| Durée                        | Conditionnel |
| Période concernée            | Conditionnel |
| Heure de début               | Conditionnel |
| Heure de fin                 | Conditionnel |
| Nombre de jours              | Conditionnel |
| Personne concernée           | Conditionnel |
| Service concerné             | Conditionnel |
| Poste concerné               | Conditionnel |
| Lieu concerné                | Conditionnel |
| Montant demandé              | Conditionnel |
| Devise                       | Conditionnel |
| Budget estimé                | Conditionnel |
| Centre de coûts              | Conditionnel |
| Projet concerné              | Facultatif   |
| Personne remplaçante         | Conditionnel |
| Observations complémentaires | Facultatif   |

Le moteur de formulaires doit afficher uniquement les champs pertinents.

## **Section 07 — Pièces justificatives**

Conditionnel

Il faut construire un véritable système de gestion des documents.

| Information                     | Niveau                        |
| ------------------------------- | ----------------------------- |
| Document justificatif principal | Conditionnel                  |
| Documents complémentaires       | Facultatif                    |
| Type de document                | Obligatoire si fichier fourni |
| Nom du document                 | Automatique                   |
| Description du document         | Facultatif                    |
| Date du document                | Conditionnel                  |
| Organisme émetteur              | Conditionnel                  |
| Numéro de référence             | Conditionnel                  |
| Date d'expiration               | Conditionnel                  |
| Version du document             | Automatique                   |
| Format du fichier               | Automatique                   |
| Taille du fichier               | Automatique                   |
| Date de dépôt                   | Automatique                   |
| Visibilité / confidentialité    | Automatique                   |
| Commentaire sur le document     | Facultatif                    |

### **Catégories de pièces jointes**

- Pièce d'identité.
- Certificat médical.
- Attestation.
- Justificatif de domicile.
- Diplôme.
- Certificat de formation.
- Contrat.
- Avenant.
- Lettre de demande.
- Lettre explicative.
- Devis.
- Facture.
- Reçu.
- Rapport.
- Compte rendu.
- Autorisation.
- Décision administrative.
- Preuve de paiement.
- Autre document.

**Important :** chaque type de demande doit posséder sa propre liste de pièces obligatoires, conditionnelles et facultatives. Il ne faut jamais imposer une pièce médicale à toutes les demandes, par exemple.

## **Section 08 — Déclarations du demandeur**

Conditionnel

| Information                                            | Niveau                    |
| ------------------------------------------------------ | ------------------------- |
| Déclaration d'exactitude des informations              | Obligatoire si nécessaire |
| Confirmation de lecture des conditions                 | Conditionnel              |
| Attestation sur l'honneur                              | Conditionnel              |
| Confirmation des pièces fournies                       | Conditionnel              |
| Engagement à fournir des justificatifs complémentaires | Facultatif                |
| Signature électronique                                 | Selon procédure           |
| Date de déclaration                                    | Automatique               |
| Identité du déclarant                                  | Automatique               |

Évite d'utiliser une case de consentement générale pour toutes les opérations RH. Une déclaration d'information ou une base légale appropriée est souvent plus pertinente qu'un consentement artificiel.

# **3. Sections spécialisées selon le type de demande**

C'est ici que ton système doit devenir réellement flexible.

Les sections précédentes constituent le socle commun. Les sections suivantes sont ajoutées dynamiquement en fonction du formulaire sélectionné.

## **A. Demande de congé**

Exemple de formulaire spécialisé

| Information demandée                | Niveau                      |
| ----------------------------------- | --------------------------- |
| Type de congé                       | Obligatoire                 |
| Motif                               | Selon type de congé         |
| Date de début                       | Obligatoire                 |
| Date de fin                         | Obligatoire                 |
| Nombre de jours                     | Calcul automatique          |
| Nature des jours (ouvrés/ouvrables) | Automatique selon politique |
| Solde disponible                    | Automatique                 |
| Adresse pendant le congé            | Conditionnel                |
| Téléphone de contact                | Facultatif                  |
| Remplaçant                          | Conditionnel                |
| Justificatif                        | Selon type                  |
| Commentaire                         | Facultatif                  |

## **B. Demande d'absence**

| Information    | Niveau                            |
| -------------- | --------------------------------- |
| Type d'absence | Obligatoire                       |
| Date           | Obligatoire                       |
| Heure de début | Conditionnel                      |
| Heure de fin   | Conditionnel                      |
| Durée          | Automatique ou obligatoire        |
| Motif          | Obligatoire                       |
| Justificatif   | Selon politique et réglementation |
| Commentaire    | Facultatif                        |

## **C. Demande de formation**

| Information                      | Niveau       |
| -------------------------------- | ------------ |
| Intitulé de la formation         | Obligatoire  |
| Organisme de formation           | Conditionnel |
| Objectif pédagogique             | Obligatoire  |
| Compétence à acquérir            | Obligatoire  |
| Domaine de formation             | Obligatoire  |
| Date souhaitée                   | Conditionnel |
| Durée                            | Conditionnel |
| Modalité (présentiel/distanciel) | Facultatif   |
| Lieu                             | Conditionnel |
| Coût estimé                      | Conditionnel |
| Devis                            | Conditionnel |
| Justification professionnelle    | Obligatoire  |
| Impact sur le travail            | Facultatif   |
| Certification attendue           | Facultatif   |

## **D. Demande d'attestation administrative**

| Information                  | Niveau       |
| ---------------------------- | ------------ |
| Type d'attestation           | Obligatoire  |
| Organisme destinataire       | Conditionnel |
| Objet de l'attestation       | Obligatoire  |
| Informations à faire figurer | Conditionnel |
| Langue souhaitée             | Facultatif   |
| Nombre d'exemplaires         | Conditionnel |
| Format (numérique/papier)    | Conditionnel |
| Date souhaitée               | Facultatif   |
| Mode de retrait ou livraison | Conditionnel |

## **E. Demande de mutation**

| Information             | Niveau       |
| ----------------------- | ------------ |
| Type de mutation        | Obligatoire  |
| Service actuel          | Automatique  |
| Service souhaité        | Obligatoire  |
| Poste actuel            | Automatique  |
| Poste souhaité          | Conditionnel |
| Établissement actuel    | Automatique  |
| Établissement souhaité  | Conditionnel |
| Date souhaitée          | Obligatoire  |
| Motif                   | Obligatoire  |
| Justification           | Obligatoire  |
| Compétences concernées  | Facultatif   |
| Documents justificatifs | Facultatif   |

## **F. Demande d'avance ou de prêt**

| Information                      | Niveau          |
| -------------------------------- | --------------- |
| Nature de la demande             | Obligatoire     |
| Montant demandé                  | Obligatoire     |
| Devise                           | Automatique     |
| Motif                            | Obligatoire     |
| Justification détaillée          | Obligatoire     |
| Durée de remboursement souhaitée | Conditionnel    |
| Modalité de remboursement        | Conditionnel    |
| Pièce justificative              | Selon politique |
| Historique des avances           | Automatique     |

## **G. Réclamation RH**

| Information                    | Niveau       |
| ------------------------------ | ------------ |
| Nature de la réclamation       | Obligatoire  |
| Personne ou service concerné   | Conditionnel |
| Date des faits                 | Conditionnel |
| Lieu des faits                 | Conditionnel |
| Description des faits          | Obligatoire  |
| Motif de contestation          | Obligatoire  |
| Témoins éventuels              | Facultatif   |
| Pièces justificatives          | Conditionnel |
| Résultat attendu               | Obligatoire  |
| Demande de confidentialité     | Conditionnel |
| Risque de représailles signalé | Facultatif   |

Les demandes sensibles doivent avoir un circuit de traitement confidentiel et un accès restreint.

## **H. Demande de recrutement**

| Information              | Niveau             |
| ------------------------ | ------------------ |
| Intitulé du poste        | Obligatoire        |
| Département              | Obligatoire        |
| Nombre de postes         | Obligatoire        |
| Motif du recrutement     | Obligatoire        |
| Remplacement ou création | Obligatoire        |
| Description du poste     | Obligatoire        |
| Compétences recherchées  | Obligatoire        |
| Niveau d'expérience      | Conditionnel       |
| Niveau de formation      | Conditionnel       |
| Type de contrat          | Obligatoire        |
| Date souhaitée d'entrée  | Conditionnel       |
| Budget salarial          | Selon autorisation |
| Responsable recruteur    | Obligatoire        |
| Fiche de poste           | Conditionnel       |

## **I. Demande de modification administrative**

| Information           | Niveau             |
| --------------------- | ------------------ |
| Type de modification  | Obligatoire        |
| Valeur actuelle       | Automatique        |
| Nouvelle valeur       | Obligatoire        |
| Motif de modification | Obligatoire        |
| Date d'effet          | Obligatoire        |
| Justificatif          | Selon modification |
| Commentaire           | Facultatif         |

Exemples : adresse, coordonnées, situation familiale, coordonnées bancaires, personne à contacter en cas d'urgence.

Les modifications de données personnelles sensibles doivent être soumises à des contrôles spécifiques.

## **J. Demande de remboursement de frais**

| Information                  | Niveau                      |
| ---------------------------- | --------------------------- |
| Type de dépense              | Obligatoire                 |
| Date de dépense              | Obligatoire                 |
| Montant                      | Obligatoire                 |
| Devise                       | Obligatoire                 |
| Motif                        | Obligatoire                 |
| Projet / mission             | Conditionnel                |
| Centre de coûts              | Conditionnel                |
| Moyen de paiement            | Conditionnel                |
| Facture / reçu               | Obligatoire selon politique |
| Coordonnées de remboursement | Automatique ou conditionnel |
| Commentaire                  | Facultatif                  |

# **4. Informations qui ne doivent PAS être demandées au demandeur**

Certaines données doivent être calculées, récupérées ou produites par le système.

| Information              | Source                 |
| ------------------------ | ---------------------- |
| Matricule                | Dossier RH             |
| Identité du salarié      | Dossier RH             |
| Solde de congés          | Moteur de calcul RH    |
| Ancienneté               | Historique d'emploi    |
| Responsable hiérarchique | Organigramme           |
| Circuit de validation    | Workflow               |
| Montant des droits       | Moteur de règles       |
| Statut de traitement     | Workflow               |
| Date de réception        | Système                |
| Numéro de demande        | Génération automatique |
| Gestionnaire affecté     | Règles d'affectation   |
| Décision finale          | Approbateur habilité   |
| Historique des actions   | Journal d'audit        |
| Notifications            | Système                |
| Date de clôture          | Système                |

# **5. Classification des champs selon leur importance**

Je te conseille de ne pas utiliser uniquement trois niveaux. Pour ton moteur de formulaires, crée cette classification plus précise :

| Code | Classification | Signification                     |
| ---- | -------------- | --------------------------------- |
| M    | Obligatoire    | Toujours requis                   |
| C    | Conditionnel   | Requis selon une règle            |
| O    | Optionnel      | Facultatif                        |
| A    | Automatique    | Renseigné par le système          |
| R    | Réservé        | Saisi par RH ou un approbateur    |
| D    | Dérivé         | Calculé à partir d'autres données |
| X    | Non applicable | Masqué selon le contexte          |

Exemple : le nombre de jours de congé est `D`, le motif est `M`, le justificatif médical peut être `C`, le commentaire supplémentaire est `O` et la décision finale est `R`.

# **6. Architecture recommandée pour ton moteur de formulaires**

Je te conseille de ne surtout pas coder un formulaire différent en dur pour chaque type de demande.

Il faut créer un système de formulaires configurables.

## **Moteur universel de demandes RH**

**Catalogue des types de demandes**

Congés · Absences · Formation · Mutation · Réclamation · Recrutement...

**Configuration du formulaire**

Sections · Champs · Types · Obligations · Visibilité

**Moteur de règles conditionnelles**

Afficher · Masquer · Exiger · Calculer · Valider

**Soumission et validation**

Contrôle · Workflow · Approbations · Notifications

**Traitement RH**

Décision et exécution

**Archivage**

Documents et audit

### **Structure de données proposée**

Voici les objets que je créerais :

| Entité                   | Rôle                           |
| ------------------------ | ------------------------------ |
| `request_types`          | Catalogue des demandes         |
| `request_categories`     | Catégories                     |
| `form_templates`         | Modèles de formulaires         |
| `form_versions`          | Versions des formulaires       |
| `form_sections`          | Sections configurables         |
| `form_fields`            | Champs configurables           |
| `field_options`          | Choix des listes               |
| `field_rules`            | Règles conditionnelles         |
| `field_validations`      | Validations                    |
| `request_submissions`    | Demandes soumises              |
| `request_answers`        | Réponses du demandeur          |
| `request_attachments`    | Pièces jointes                 |
| `request_declarations`   | Déclarations                   |
| `request_approvals`      | Approbations                   |
| `request_comments`       | Commentaires                   |
| `request_assignments`    | Affectations aux gestionnaires |
| `request_status_history` | Historique des statuts         |
| `request_audit_logs`     | Journal d'audit                |

### **Exemple de configuration d'un champ**

```json
{
  "key": "absence_reason",
  "label": "Motif de l'absence",
  "type": "select",
  "section": "justification",
  "required": true,
  "visibility": "always",
  "options": [
    "personal",
    "family",
    "medical",
    "professional",
    "exceptional",
    "other"
  ],
  "validation": {
    "min_length": 1
  }
}
```

# **7. Ma recommandation finale : les niveaux de formulaire**

Pour une expérience utilisateur professionnelle, je recommande de présenter les formulaires en quatre niveaux progressifs.

**Niveau 1 — Informations essentielles**

Indispensable

Identification, demandeur, destinataire, objet et description.

**Niveau 2 — Justification**

Indispensable

Motif, raisons, contexte et résultat attendu.

**Niveau 3 — Informations spécifiques**

Dynamique

Dates, montants, durées, personnes concernées, pièces justificatives et paramètres métier.

**Niveau 4 — Informations complémentaires**

Facultatif

Commentaires, observations, informations supplémentaires et déclarations complémentaires.

**Une règle fondamentale :** le caractère obligatoire d'un champ doit dépendre du type de demande, de la juridiction, de la politique de l'organisation et parfois du statut du demandeur. Il ne faut pas confondre « obligatoire pour le système » et « légalement obligatoire ».

## **8. Ce que je te recommande de construire ensuite**

Le véritable objectif est de disposer d'un **catalogue exhaustif des formulaires RH**, et pas seulement d'un formulaire générique.

Je te propose de structurer le catalogue autour de ces familles :

1. Administration du personnel.
2. Congés et absences.
3. Temps et activités.
4. Paie et rémunération.
5. Recrutement.
6. Intégration.
7. Formation.
8. Évaluation et performance.
9. Mobilité et carrière.
10. Discipline et réclamations.
11. Santé et sécurité.
12. Avantages sociaux.
13. Frais professionnels.
14. Relations sociales.
15. Départ et fin de contrat.
16. Gestion documentaire.
17. Organisation et effectifs.
18. Demandes exceptionnelles.
... etc.