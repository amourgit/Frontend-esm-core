# **Architecture complète de la fiche POSTE — EGEN RH**

Je te propose de concevoir le Poste comme un véritable objet RH et organisationnel, et non comme une simple fiche contenant un intitulé, un service et un responsable.

L'objectif est qu'un responsable RH puisse créer, configurer, rattacher, caractériser et suivre n'importe quel poste, que ce soit dans une entreprise privée, une université, un établissement public ou une administration.

Je vais conserver les concepts que nous avons établis :

**Métier → Emploi → Poste → Affectation**

Avec la **Dimension** comme structure organisationnelle générique et hiérarchique.

Il faut également respecter une règle fondamentale :

> Un poste définit une position dans l'organisation. Il ne représente ni la personne qui l'occupe, ni son contrat de travail, ni nécessairement son autorisation budgétaire.

# **1. Vue d'ensemble de la fiche Poste**

Je recommande de répartir la création d'un poste en 12 grands blocs fonctionnels.

## **POSTE — Fiche de création**

Architecture fonctionnelle du formulaire RH

### **01**

**Identification du poste**

Identité, référence et désignation

### **02**

**Classification du poste**

Nature organisationnelle et catégories

### **03**

**Rattachement organisationnel**

Dimension de référence et hiérarchie

### **04**

**Référentiel professionnel**

Métier, emploi et spécialité

### **05**

**Nature et caractéristiques**

Permanence, durée et occupation

### **06**

**Responsabilités et hiérarchie**

Encadrement et relations fonctionnelles

### **07**

**Conditions d'exercice**

Lieu, horaires et conditions de travail

### **08**

**Compétences et qualifications**

Diplômes, expérience et savoir-faire

### **09**

**Gestion budgétaire**

Autorisations, financement et effectifs

### **10**

**Règles d'occupation**

Capacité, cumul et modalités d'attribution

### **11**

**Documents et validations**

Actes, justificatifs et approbations

### **12**

**Cycle de vie et historique**

Statut, dates et traçabilité

Ces 12 blocs constituent la structure fonctionnelle. Ils ne doivent pas nécessairement être présentés dans un seul formulaire interminable : on peut les répartir dans un assistant de création avec des sections conditionnelles.

# **2. Identification du poste**

C'est l'identité administrative et descriptive du poste.

| Champ                   | Description                           | Exemple                              |
| ----------------------- | ------------------------------------- | ------------------------------------ |
| Référence du poste      | Identifiant unique                    | POST-001                             |
| Intitulé du poste       | Nom officiel du poste                 | Responsable comptabilité             |
| Intitulé abrégé         | Désignation courte                    | Resp. comptabilité                   |
| Description             | Présentation générale                 | Supervision des activités comptables |
| Objectif du poste       | Finalité de son existence             | Assurer la fiabilité comptable       |
| Code interne            | Code de classement interne            | FIN-RESP-001                         |
| Date de création        | Date de création du poste             | 01/01/2027                           |
| Date de prise d'effet   | Date à laquelle il devient applicable | 01/02/2027                           |
| Date de fin de validité | Date de fin éventuelle                | Facultative                          |
| Version                 | Version de la fiche                   | 1.0                                  |
| Observations            | Commentaires complémentaires          | Poste créé par réorganisation        |

**Règle :** la référence du poste est unique et ne doit pas dépendre de la personne qui l'occupe. Si Jean quitte le poste et que Marie le reprend, le poste conserve son identifiant.

# **3. Classification du poste**

C'est ici que le responsable RH détermine la nature du poste.

Il faut proposer plusieurs axes de classification indépendants.

## **3.1 Nature organisationnelle**

| Valeur         | Description                                                    |
| -------------- | -------------------------------------------------------------- |
| Organique      | Prévu dans la structure organisationnelle officielle.          |
| Non organique  | Créé en dehors de la structure organique officielle.           |
| Structurel     | Correspond à un besoin durable de l'organisation.              |
| Hors structure | N'est pas intégré à la structure organisationnelle habituelle. |
| Temporaire     | Créé pour une période limitée.                                 |

Attention : organique et temporaire ne sont pas nécessairement opposés. Un poste temporaire peut être officiellement autorisé dans une structure.

## **3.2 Nature budgétaire**

| Valeur         | Description                                             |
| -------------- | ------------------------------------------------------- |
| Budgétaire     | Associé à un dispositif d'autorisation budgétaire.      |
| Non budgétaire | Sans position budgétaire individualisée.                |
| Cofinancé      | Financé par plusieurs sources.                          |
| Subventionné   | Financé totalement ou partiellement par une subvention. |
| Autofinancé    | Supporté par les ressources propres de l'organisation.  |

Il faut également pouvoir renseigner le statut de financement :

- Financement prévu ;
- Financement approuvé ;
- Financement disponible ;
- Financement partiel ;
- Financement épuisé ;
- Non financé.

Ces états concernent le financement, pas l'occupation du poste.

## **3.3 Nature fonctionnelle**

| Valeur                  | Description                                                     |
| ----------------------- | --------------------------------------------------------------- |
| Direction               | Poste de direction stratégique ou exécutive.                    |
| Encadrement             | Poste chargé de superviser une équipe.                          |
| Opérationnel            | Poste directement impliqué dans les activités.                  |
| Support                 | Poste qui soutient les autres fonctions.                        |
| Fonctionnel transversal | Poste intervenant sur plusieurs structures.                     |
| Coordination            | Poste chargé de coordonner des activités.                       |
| Expertise               | Poste fondé principalement sur une expertise spécialisée.       |
| Conseil                 | Poste principalement consacré au conseil et à l'accompagnement. |

Un poste peut avoir une catégorie principale et éventuellement plusieurs caractéristiques complémentaires.

## **3.4 Nature temporelle**

| Valeur      | Description                                       |
| ----------- | ------------------------------------------------- |
| Permanent   | Répond à un besoin durable.                       |
| Temporaire  | Répond à un besoin limité.                        |
| Saisonnier  | Correspond à une activité saisonnière.            |
| Occasionnel | Répond à un besoin ponctuel.                      |
| Projet      | Existe pour la réalisation d'un projet déterminé. |

Il faut prévoir les dates de début et de fin lorsque le caractère du poste l'exige.

## **3.5 Mode d'occupation prévu**

| Valeur     | Description                                                                               |
| ---------- | ----------------------------------------------------------------------------------------- |
| Individuel | Une seule personne peut occuper le poste simultanément.                                   |
| Partagé    | Plusieurs personnes se répartissent les responsabilités du poste.                         |
| Multiple   | Plusieurs titulaires peuvent occuper des positions associées au même dispositif de poste. |

Je recommande de distinguer le mode d'occupation de la capacité numérique. Par exemple, un poste individuel a une capacité de 1, tandis qu'un poste à occupation multiple peut avoir une capacité de 3.

# **4. Rattachement organisationnel**

Ce bloc est particulièrement important dans notre architecture.

Le responsable RH doit pouvoir rattacher le poste à une structure organisationnelle sans imposer une hiérarchie fixe Direction → Département → Service.

On utilise exclusivement le référentiel **Dimension**.

| Champ                       | Description                                                | Exemple              |
| --------------------------- | ---------------------------------------------------------- | -------------------- |
| Dimension de référence      | Structure à laquelle le poste est rattaché                 | Service comptabilité |
| Dimension parente           | Structure supérieure, normalement déduite de la hiérarchie | Direction financière |
| Établissement               | Entité d'appartenance, si applicable                       | Université nationale |
| Site de rattachement        | Site administratif de référence                            | Site de Libreville   |
| Responsable de rattachement | Responsable de la structure                                | Directeur financier  |
| Date de rattachement        | Date d'effet du rattachement                               | 01/01/2027           |

[Modern infographic for company organizational structure - blue version](https://images.openai.com/static-rsc-4/9J_NGIXn8eOU7Afr1dQdYP7tlcUkCvKB-ykLiXChixvXhAwtp5P4YHTM0OyLmc3ofSyd4_D21k9J2Xf4nx3rK02NeAG1j7KXIN6kcZ6-pFvt-dZYqces_qRgNIej3fNIkiQJ8fpa02-rusR1gr-69CKgGFJBsK0smkAVFY5-mwJ0EG3XmKWZVTW7Sfv4NxB7?purpose=inline)

**Règle importante :** le poste possède une Dimension de référence, mais son titulaire peut exercer dans une autre Dimension au moment de son affectation.

Il faut également prévoir :

- Un poste transversal sans Dimension de référence obligatoire ;
- Un poste rattaché directement à une Dimension de niveau supérieur ;
- Un poste dont le rattachement change dans le temps.

Un changement de rattachement doit être historisé, sans modifier rétroactivement les anciennes données.

# **5. Référentiel professionnel : Métier et Emploi**

C'est ici que l'on rattache le poste à la nomenclature professionnelle.

Il ne faut pas confondre le poste et l'emploi.

| Champ                     | Description                               | Exemple                          |
| ------------------------- | ----------------------------------------- | -------------------------------- |
| Métier                    | Domaine professionnel                     | Comptabilité                     |
| Emploi principal          | Fonction exercée                          | Comptable                        |
| Emplois secondaires       | Autres fonctions éventuellement associées | Contrôleur comptable             |
| Spécialité                | Domaine précis d'expertise                | Comptabilité générale            |
| Filière professionnelle   | Famille de métiers                        | Filière financière               |
| Niveau professionnel      | Niveau de classification                  | Cadre                            |
| Catégorie professionnelle | Catégorie conventionnelle ou statutaire   | Catégorie A                      |
| Référentiel applicable    | Convention, statut ou nomenclature        | Convention collective applicable |

Je recommande que le poste puisse être associé à un ou plusieurs emplois, si les règles de ton référentiel le permettent.

Par exemple :

```plaintext
MÉTIER : COMPTABILITÉ
    │
    ├── EMPLOI : Comptable général
    ├── EMPLOI : Comptable fournisseurs
    └── EMPLOI : Comptable clients
              │
              ▼
       POSTE : Responsable comptabilité
```

Les emplois secondaires ne doivent pas être utilisés pour contourner une mauvaise modélisation du poste. Ils correspondent à de véritables fonctions associées à la position.

# **6. Responsabilités et relations hiérarchiques**

Un poste doit également décrire sa place dans le fonctionnement humain de l'organisation.

## **6.1 Autorité hiérarchique**

| Champ                          | Description                                                   |
| ------------------------------ | ------------------------------------------------------------- |
| Poste supérieur                | Poste auquel celui-ci rend compte hiérarchiquement.           |
| Responsable hiérarchique       | Fonction ou poste du supérieur direct.                        |
| Niveau hiérarchique            | Position dans la structure de responsabilité.                 |
| Autorité hiérarchique          | Indique si le poste possède une autorité sur d'autres postes. |
| Postes subordonnés             | Postes placés sous son autorité.                              |
| Nombre de collaborateurs prévu | Effectif théorique à encadrer.                                |

## **6.2 Relations fonctionnelles**

| Champ                   | Description                                                 |
| ----------------------- | ----------------------------------------------------------- |
| Postes partenaires      | Postes avec lesquels il collabore.                          |
| Responsable fonctionnel | Autorité fonctionnelle éventuelle.                          |
| Structures partenaires  | Dimensions avec lesquelles il travaille.                    |
| Relations externes      | Partenaires, clients, fournisseurs ou organismes concernés. |

**Exemple : Responsable comptabilité**

- Supérieur hiérarchique : Directeur financier.
- Subordonnés : Comptables clients, fournisseurs et généraux.
- Relations fonctionnelles : Direction des ressources humaines, direction générale, contrôle de gestion.

Attention : un responsable fonctionnel n'est pas nécessairement un supérieur hiérarchique.

# **7. Conditions d'exercice du poste**

Ce bloc décrit les conditions matérielles et organisationnelles dans lesquelles le poste est exercé.

| Champ                        | Description                       | Exemple                             |
| ---------------------------- | --------------------------------- | ----------------------------------- |
| Lieu de travail de référence | Localisation habituelle           | Libreville                          |
| Site de travail              | Site physique                     | Siège social                        |
| Mode de travail              | Présentiel, hybride, distant      | Présentiel                          |
| Régime horaire               | Organisation du temps de travail  | Temps plein                         |
| Durée hebdomadaire           | Nombre d'heures prévues           | 40 heures                           |
| Horaires particuliers        | Horaires spécifiques              | Travail en rotation                 |
| Travail de nuit              | Indique une éventuelle obligation | Oui / Non                           |
| Déplacements                 | Déplacements professionnels       | Fréquents                           |
| Conditions particulières     | Contraintes d'exercice            | Travail en environnement industriel |
| Équipements nécessaires      | Matériel associé au poste         | Ordinateur, véhicule                |
| Risques professionnels       | Risques associés au poste         | Risque électrique                   |

Il faut faire attention à ne pas enregistrer ici les horaires réellement travaillés par le salarié. Ce sont les conditions théoriques du poste. Les horaires individuels relèvent ensuite de la gestion du temps de travail.

# **8. Compétences et qualifications exigées**

Cette partie définit le profil attendu pour occuper le poste.

Je recommande une structure en plusieurs sous-catégories.

## **8.1 Formation**

- Niveau d'études minimum ;
- Diplômes exigés ;
- Certifications professionnelles ;
- Domaines de formation ;
- Formations complémentaires souhaitées.

## **8.2 Expérience**

- Expérience professionnelle minimale ;
- Expérience dans le métier ;
- Expérience dans une fonction similaire ;
- Expérience en encadrement ;
- Expérience sectorielle.

## **8.3 Compétences techniques**

Exemple pour le Responsable comptabilité :

- Comptabilité générale ;
- Fiscalité ;
- Analyse financière ;
- Gestion budgétaire ;
- Maîtrise des logiciels comptables.

## **8.4 Compétences comportementales**

- Leadership ;
- Organisation ;
- Communication ;
- Rigueur ;
- Travail en équipe ;
- Capacité décisionnelle.

## **8.5 Habilitations et autorisations**

- Habilitations professionnelles ;
- Autorisations réglementaires ;
- Agréments ;
- Permis professionnels ;
- Certifications obligatoires.

Chaque compétence doit pouvoir être associée à un niveau attendu :

| Niveau        | Signification                                 |
| ------------- | --------------------------------------------- |
| Débutant      | Connaissance élémentaire                      |
| Intermédiaire | Maîtrise opérationnelle                       |
| Avancé        | Maîtrise approfondie                          |
| Expert        | Maîtrise spécialisée et capacité de référence |

Le profil exigé appartient au poste. Le profil réellement détenu appartient à la personne. Cette distinction permettra de comparer les deux lors du recrutement ou de l'affectation.

# **9. Gestion budgétaire et autorisations d'effectifs**

C'est un bloc à part entière, mais il doit rester indépendant du poste organisationnel.

Un responsable RH doit pouvoir rattacher une ou plusieurs autorisations budgétaires à un poste, selon le modèle de gestion adopté.

| Champ                            | Description                              |
| -------------------------------- | ---------------------------------------- |
| Soumis à autorisation budgétaire | Oui / Non                                |
| Référence de l'autorisation      | Identifiant de l'autorisation            |
| Exercice budgétaire              | Année concernée                          |
| Nombre autorisé                  | Nombre de positions autorisées           |
| Nombre financé                   | Nombre de positions financées            |
| Budget prévisionnel              | Coût prévu                               |
| Source de financement            | Budget propre, subvention, partenaire... |
| Dimension budgétaire             | Unité ou centre budgétaire               |
| Ligne budgétaire                 | Référence comptable ou budgétaire        |
| Nature de la dépense             | Personnel, indemnités, charges...        |
| Date d'autorisation              | Date d'approbation                       |
| Date de validité                 | Période de validité                      |
| Autorité d'approbation           | Organisme ou responsable habilité        |

**Une nuance essentielle :** si une autorisation budgétaire permet de financer cinq personnes, il vaut mieux représenter les cinq positions autorisées comme cinq unités distinctes lorsque leur occupation doit être suivie individuellement. On peut également gérer une enveloppe collective avec une capacité de cinq.

Ne crée donc pas systématiquement une nouvelle position budgétaire pour chaque poste organisationnel : cela dépend du référentiel budgétaire utilisé.

# **10. Règles d'occupation du poste**

Ce bloc détermine les conditions dans lesquelles le poste peut être attribué.

| Champ                                   | Description                                 |
| --------------------------------------- | ------------------------------------------- |
| Capacité maximale                       | Nombre de titulaires simultanés             |
| Occupation individuelle                 | Oui / Non                                   |
| Occupation multiple                     | Oui / Non                                   |
| Partage autorisé                        | Oui / Non                                   |
| Affectation externe autorisée           | Oui / Non                                   |
| Affectation hors Dimension de référence | Oui / Non                                   |
| Remplacement autorisé                   | Oui / Non                                   |
| Mobilité autorisée                      | Oui / Non                                   |
| Cumul avec un autre poste               | Oui / Non                                   |
| Conditions d'éligibilité                | Conditions particulières                    |
| Validation obligatoire                  | Circuit de validation                       |
| Autorité habilitée                      | Personne ou structure autorisée à approuver |

Je recommande également de prévoir une politique de contrôle du rattachement effectif.

Par exemple :

- Dimension de référence obligatoire ;
- Dimension différente autorisée ;
- Dimension différente soumise à validation ;
- Dimension libre parmi les structures autorisées.

Cela permet de reprendre notre distinction entre service de référence et service effectif.

# **11. Documents, justificatifs et validation**

Un poste peut être créé, modifié ou supprimé sur la base de documents administratifs.

Il faut prévoir un espace documentaire associé.

| Document                      | Utilité                                      |
| ----------------------------- | -------------------------------------------- |
| Décision de création          | Justifie la création du poste.               |
| Organigramme approuvé         | Justifie son rattachement organisationnel.   |
| Fiche de description du poste | Décrit les responsabilités et missions.      |
| Autorisation budgétaire       | Justifie l'autorisation financière.          |
| Décision de restructuration   | Justifie une modification organisationnelle. |
| Référentiel de classification | Justifie sa catégorie professionnelle.       |
| Décision de suppression       | Justifie sa suppression.                     |

Il faut aussi prévoir un circuit de validation configurable :

1. Création par le gestionnaire RH.
2. Vérification par le responsable RH.
3. Vérification budgétaire si nécessaire.
4. Approbation par l'autorité compétente.
5. Publication du poste dans le référentiel actif.

Tous les postes ne doivent pas nécessairement suivre le même circuit.

# **12. Cycle de vie et historique du poste**

Un poste ne doit pas être simplement actif ou inactif. Il possède un cycle de vie.

Je propose les états suivants :

| État          | Signification                                                        |
| ------------- | -------------------------------------------------------------------- |
| Brouillon     | Poste en cours de préparation.                                       |
| En validation | Poste soumis à approbation.                                          |
| Approuvé      | Poste autorisé.                                                      |
| Actif         | Poste utilisable dans les opérations RH.                             |
| Suspendu      | Poste temporairement indisponible.                                   |
| Gelé          | Poste dont l'occupation ou le recrutement est temporairement bloqué. |
| À supprimer   | Poste dont la suppression est prévue.                                |
| Supprimé      | Poste retiré du référentiel actif.                                   |
| Archivé       | Poste conservé uniquement pour consultation historique.              |

Il faut distinguer ces états de l'occupation :

- Vacant ;
- Occupé ;
- Partiellement occupé ;
- Réservé.

Un poste peut être actif et vacant. Il peut être actif et occupé. Il peut être gelé tout en ayant encore un titulaire, selon les règles applicables.

Il faut également historiser :

- Les changements d'intitulé ;
- Les changements de Dimension de référence ;
- Les changements d'emploi associé ;
- Les modifications de capacité ;
- Les changements de classification ;
- Les modifications budgétaires ;
- Les décisions de suspension et de suppression.

Une modification importante doit pouvoir produire une nouvelle version de la fiche du poste, avec sa date d'effet.

# **13. Structure conceptuelle complète des données**

Voici maintenant le squelette que je recommande pour la modélisation de ton domaine RH.

Je ne conseille pas de mettre les 12 blocs dans une seule table `poste`. Le poste doit être l'objet central, avec des relations vers des référentiels et des entités spécialisées.

ENTITÉ CENTRALE

**POSTE**

Identité, description, dates, état et paramètres généraux.

**POSTE_CLASSIFICATION**

Catégories et natures

**POSTE_DIMENSION**

Rattachement de référence

**POSTE_EMPLOI**

Emplois associés

**POSTE_RESPONSABILITE**

Responsabilités et hiérarchie

**POSTE_CONDITION**

Conditions d'exercice

**POSTE_COMPETENCE**

Compétences exigées

**POSTE_OCCUPATION_RULE**

Règles d'occupation

**POSTE_BUDGET_LINK**

Liens budgétaires

**POSTE_DOCUMENT**

Documents justificatifs

**POSTE_HISTORIQUE**

Historique et versions

RELATION OPÉRATIONNELLE

**AFFECTATION**

Personne + poste + Dimension d'exercice effectif + dates + acte d'affectation.

## **13.1 Proposition de découpage des entités**

| Entité                          | Responsabilité                                       |
| ------------------------------- | ---------------------------------------------------- |
| `poste`                         | Identité et informations générales                   |
| `poste_classification`          | Classification multidimensionnelle                   |
| `poste_dimension_history`       | Historique des rattachements organisationnels        |
| `poste_emploi`                  | Relations entre postes et emplois                    |
| `poste_responsabilite`          | Missions, responsabilités et relations hiérarchiques |
| `poste_condition`               | Conditions d'exercice                                |
| `poste_competence`              | Compétences et qualifications requises               |
| `poste_occupation_rule`         | Modalités et contraintes d'occupation                |
| `poste_budget_link`             | Association aux dispositifs budgétaires              |
| `budget_authorization`          | Autorisations budgétaires                            |
| `budget_authorization_position` | Positions ou unités autorisées, si individualisées   |
| `poste_document`                | Documents et justificatifs                           |
| `poste_version`                 | Historique des versions                              |
| `poste_status_history`          | Historique des changements d'état                    |
| `affectation`                   | Occupation effective du poste par une personne       |

Les référentiels de classification doivent être configurables :

```plaintext
CLASSIFICATION_CATEGORY
    ├── Organisationnelle
    ├── Budgétaire
    ├── Fonctionnelle
    ├── Temporelle
    ├── Occupation
    └── Autres catégories configurables

CLASSIFICATION_VALUE
    ├── Organique
    ├── Non organique
    ├── Permanent
    ├── Temporaire
    ├── Budgétaire
    ├── Non budgétaire
    └── ...
```

Il faut toutefois conserver les règles métier propres à chaque catégorie : certaines valeurs sont exclusives, d'autres cumulables, et certaines sont calculées plutôt que renseignées.

# **14. Exemple concret : création d'un poste complet**

Imaginons qu'une université souhaite créer un poste de Responsable comptabilité.

**Fiche POST-001**

Actif

# **Responsable comptabilité**

Référence POST-001 · Création : 01/01/2027

**Classification**

Organique

Budgétaire

Permanent

Encadrement

Occupation individuelle

**Rattachement organisationnel**

- Établissement : Université nationale
- Dimension de référence : Service comptabilité
- Dimension parente : Direction financière

  **Référentiel professionnel**
- Métier : Comptabilité
- Emploi : Responsable comptable
- Filière : Financière
- Niveau : Cadre

  **Responsabilités**
- Supérieur : Directeur financier
- Subordonnés : Comptables
- Encadrement prévu : 4 collaborateurs

  **Conditions**
- Lieu : Libreville
- Mode : Présentiel
- Régime : Temps plein
- Durée hebdomadaire : 40 heures

  **Qualifications**
- Formation : Bac+3 minimum
- Expérience : 5 ans minimum
- Compétences : Comptabilité, fiscalité, gestion budgétaire

  **Budget**
- Autorisation : AUT-2027-001
- Exercice : 2027
- Financement : Budget de l'établissement
- Capacité autorisée : 1

  **Occupation**
- Capacité : 1 personne
- Affectation hors Dimension de référence : Autorisée sous validation RH
- Remplacement : Autorisé

  **Occupation effective**

  **Jean**

  Affecté depuis le 01/01/2027

  Occupé

  Dimension effective : Service administratif. La Dimension de référence du poste reste Service comptabilité.

# **15. Ce qui doit être obligatoire et ce qui doit rester facultatif**

Il serait contre-productif d'obliger un responsable RH à remplir tous les champs pour créer un poste.

Je recommande cette logique :

| Bloc                      | Obligation                            |
| ------------------------- | ------------------------------------- |
| Identification            | Obligatoire                           |
| Classification principale | Obligatoire                           |
| Rattachement Dimension    | Selon la politique de l'organisation  |
| Emploi associé            | Obligatoire selon le référentiel RH   |
| Responsabilités           | Obligatoire pour les postes concernés |
| Conditions d'exercice     | Configurable                          |
| Compétences               | Configurable selon le poste           |
| Gestion budgétaire        | Conditionnelle                        |
| Règles d'occupation       | Obligatoire, avec valeurs par défaut  |
| Documents                 | Conditionnels                         |
| Validation                | Selon les règles organisationnelles   |

Le responsable RH doit pouvoir créer un poste simple sans remplir toutes les informations avancées, tout en ayant la possibilité de créer un poste extrêmement détaillé.

# **16. Ma recommandation finale pour EGEN RH**

Je ferais une distinction entre trois niveaux de configuration :

Niveau 1

**Configuration fondamentale**

Identité, emploi, Dimension de référence, classification principale, capacité d'occupation et statut.

Niveau 2

**Configuration organisationnelle et professionnelle**

Responsabilités, hiérarchie, conditions d'exercice, compétences, qualifications et relations fonctionnelles.

Niveau 3

**Configuration administrative et budgétaire avancée**

Autorisations budgétaires, financement, effectifs autorisés, documents, validations et historique réglementaire.

**Un dernier principe architectural :** le poste doit pouvoir exister indépendamment de son titulaire et, dans certains cas, indépendamment de son financement.

Il faut aussi éviter de confondre la capacité théorique d'un poste, le nombre de positions budgétaires autorisées et le nombre de personnes réellement affectées.

Ce sont trois mesures différentes.

Avec cette architecture, tu disposes d'un référentiel de postes suffisamment riche pour couvrir les organisations privées et publiques, sans enfermer EGEN RH dans un modèle administratif particulier.

C'est la structure que je retiendrais comme base de conception du module **Gestion des postes**.