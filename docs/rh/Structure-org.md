# esm-rh-app — Console de gestion des ressources humaines
## Architecture fonctionnelle complète
### Domaines RH → Sous-domaines → Tâches → Pages

```text
esm-rh-app — CONSOLE DE GESTION RH
│
├── 01. GESTION DU PERSONNEL
│   │   "Le cycle administratif et professionnel de la personne"
│   │   Rôle : gestionnaire RH / administration du personnel
│   │
│   ├── Annuaire & dossiers individuels
│   │   ├── Annuaire des collaborateurs
│   │   ├── Recherche multicritère & filtres
│   │   ├── Fiche collaborateur 360°
│   │   ├── Identité & coordonnées
│   │   ├── Informations personnelles
│   │   ├── Situation administrative
│   │   ├── Situation professionnelle
│   │   └── Historique du collaborateur
│   │
│   ├── Gestion des personnes
│   │   ├── Création d'une personne
│   │   ├── Identification & informations initiales
│   │   ├── Modification des informations
│   │   ├── Détection des doublons
│   │   └── Fusion / rapprochement des dossiers
│   │
│   ├── Relations de travail
│   │   ├── Création d'une relation de travail
│   │   ├── Contrats & engagements
│   │   ├── Avenants
│   │   ├── Renouvellements
│   │   ├── Suspension & reprise
│   │   ├── Préavis
│   │   ├── Clôture des relations
│   │   ├── Motifs de départ
│   │   └── Historique contractuel
│   │
│   ├── Documents RH
│   │   ├── Dossiers documentaires
│   │   ├── Pièces administratives
│   │   ├── Contrats & justificatifs
│   │   ├── Références documentaires
│   │   ├── Validité & échéances
│   │   ├── Documents expirés
│   │   └── Archivage documentaire
│   │
│   └── Situations administratives
│       ├── Statuts administratifs
│       ├── Positions administratives
│       ├── Disponibilité
│       ├── Détachement / mise à disposition
│       ├── Suspension administrative
│       └── Historique des situations
│
│
├── 02. TEMPS, ACTIVITÉS & ABSENCES
│   │   "La gestion du temps de travail et des indisponibilités"
│   │   Rôle : gestionnaire du temps / planning
│   │
│   ├── Présence & pointage
│   │   ├── Entrées & sorties
│   │   ├── Registre de présence
│   │   ├── Retards
│   │   ├── Sorties anticipées
│   │   ├── Absences constatées
│   │   ├── Alertes de présence
│   │   └── Historique de pointage
│   │
│   ├── Horaires & plannings
│   │   ├── Types d'horaires
│   │   ├── Horaires individuels
│   │   ├── Horaires collectifs
│   │   ├── Cycles de travail
│   │   ├── Rotations & équipes
│   │   ├── Affectations horaires
│   │   ├── Calendriers de travail
│   │   ├── Jours fériés & repos
│   │   └── Planification des activités
│   │
│   ├── Heures supplémentaires
│   │   ├── Demandes d'heures supplémentaires
│   │   ├── Déclaration des heures effectuées
│   │   ├── Contrôle des heures
│   │   ├── Calcul des majorations
│   │   ├── Règles de majoration (+25 %, +50 %, etc.)
│   │   ├── Approbation
│   │   └── Historique des heures supplémentaires
│   │
│   ├── Régularisations
│   │   ├── Demandes de correction
│   │   ├── Correction de pointage
│   │   ├── Justification des anomalies
│   │   ├── Validation des corrections
│   │   └── Historique des régularisations
│   │
│   ├── Gestion des absences
│   │   ├── Absences autorisées
│   │   ├── Absences injustifiées
│   │   ├── Absences pour maladie
│   │   ├── Absences exceptionnelles
│   │   ├── Absences réglementaires
│   │   └── Historique des absences
│   │
│   ├── Demandes de congé
│   │   ├── Soumission des demandes
│   │   ├── Instruction
│   │   ├── Vérification des droits
│   │   ├── Validation hiérarchique
│   │   ├── Approbation RH
│   │   ├── Délais de traitement / SLA
│   │   └── Historique des décisions
│   │
│   ├── Soldes & allocations
│   │   ├── Droits annuels
│   │   ├── Acquisition des droits
│   │   ├── Reports
│   │   ├── Consommations
│   │   ├── Soldes disponibles
│   │   ├── Régularisations de soldes
│   │   └── Soldes par relation de travail
│   │
│   └── Référentiels temporels
│       ├── Types de congés
│       ├── Catégories d'absences
│       ├── Quotas
│       ├── Règles d'acquisition
│       ├── Durées minimales / maximales
│       ├── Règles de report
│       ├── Calendriers réglementaires
│       └── Politiques de gestion du temps
│
│
├── 03. RECRUTEMENT & ACQUISITION
│   │   "L'identification et l'acquisition de nouveaux collaborateurs"
│   │   Rôle : recruteur / responsable acquisition des talents
│   │
│   ├── Besoins en recrutement
│   │   ├── Expression des besoins
│   │   ├── Demandes d'ouverture de postes
│   │   ├── Justification du recrutement
│   │   ├── Vérification des postes disponibles
│   │   ├── Prévision des effectifs
│   │   └── Validation des besoins
│   │
│   ├── Offres d'emploi
│   │   ├── Création des offres
│   │   ├── Description des emplois
│   │   ├── Compétences requises
│   │   ├── Publication des offres
│   │   ├── Gestion des annonces
│   │   └── Clôture des offres
│   │
│   ├── Candidatures
│   │   ├── Réception des candidatures
│   │   ├── Dossiers candidats
│   │   ├── CV & documents
│   │   ├── Présélection
│   │   ├── Classement des candidatures
│   │   ├── Suivi des candidatures
│   │   └── Historique des candidatures
│   │
│   ├── Entretiens & évaluations
│   │   ├── Planification des entretiens
│   │   ├── Commissions de recrutement
│   │   ├── Grilles d'évaluation
│   │   ├── Évaluation des candidats
│   │   ├── Comparaison des profils
│   │   └── Comptes rendus
│   │
│   ├── Décisions de recrutement
│   │   ├── Propositions de recrutement
│   │   ├── Sélection finale
│   │   ├── Décision de recrutement
│   │   ├── Notification des candidats
│   │   └── Constitution du dossier d'embauche
│   │
│   └── Embauche
│       ├── Préparation de l'embauche
│       ├── Création / rapprochement de la personne
│       ├── Création de la relation de travail
│       ├── Préparation de l'affectation initiale
│       ├── Documents d'embauche
│       └── Transmission au processus d'intégration
│
│
├── 04. MOUVEMENTS & PARCOURS PROFESSIONNELS
│   │   "L'évolution de la situation professionnelle des collaborateurs"
│   │   Rôle : gestionnaire des effectifs / mobilité / carrière
│   │
│   ├── Affectations & mouvements
│   │   ├── Nouvelle affectation
│   │   ├── Changement de poste
│   │   ├── Changement d'emploi
│   │   ├── Changement de Dimension
│   │   ├── Mutation
│   │   ├── Promotion
│   │   ├── Mobilité interne
│   │   ├── Affectations secondaires
│   │   ├── Affectations temporaires
│   │   ├── Mise à disposition
│   │   └── Historique des mouvements
│   │
│   ├── Gestion des quotités & effectifs
│   │   ├── Quotité de travail / FTE
│   │   ├── Répartition des quotités
│   │   ├── Occupation des postes
│   │   ├── Effectifs par Dimension
│   │   ├── Effectifs par emploi
│   │   └── Contrôle des capacités d'occupation
│   │
│   ├── Gestion des carrières
│   │   ├── Parcours professionnels
│   │   ├── Historique des carrières
│   │   ├── Progressions professionnelles
│   │   ├── Changements de niveau
│   │   ├── Promotions
│   │   └── Perspectives d'évolution
│   │
│   ├── Parcours collaborateurs
│   │   ├── Modèles de parcours
│   │   ├── Parcours d'arrivée
│   │   ├── Parcours de mobilité
│   │   ├── Parcours de départ
│   │   ├── Modèles de tâches
│   │   ├── Affectation des responsables
│   │   ├── Suivi opérationnel
│   │   └── Historique des parcours
│   │
│   ├── Onboarding & intégration
│   │   ├── Préparation de l'arrivée
│   │   ├── Formalités administratives
│   │   ├── Attribution des équipements
│   │   ├── Accès & habilitations
│   │   ├── Présentation de l'organisation
│   │   ├── Formation initiale
│   │   └── Suivi de l'intégration
│   │
│   └── Offboarding & départ
│       ├── Préparation du départ
│       ├── Préavis & formalités
│       ├── Restitution des équipements
│       ├── Révocation des accès
│       ├── Documents de sortie
│       ├── Clôture de la relation de travail
│       └── Archivage du dossier
│
│
├── 05. PERFORMANCE & DÉVELOPPEMENT
│   │   "L'évaluation, les compétences et la progression professionnelle"
│   │   Rôle : gestionnaire performance / talents / développement
│   │
│   ├── Cycles d'évaluation
│   │   ├── Création des campagnes
│   │   ├── Paramétrage des cycles
│   │   ├── Ouverture des évaluations
│   │   ├── Suivi des campagnes
│   │   ├── Relances
│   │   └── Clôture des campagnes
│   │
│   ├── Objectifs
│   │   ├── Définition des objectifs
│   │   ├── Objectifs individuels
│   │   ├── Objectifs collectifs
│   │   ├── Indicateurs de réalisation
│   │   ├── Suivi des progressions
│   │   └── Évaluation des résultats
│   │
│   ├── Évaluations
│   │   ├── Auto-évaluations
│   │   ├── Évaluations managériales
│   │   ├── Évaluations individuelles
│   │   ├── Évaluations collectives
│   │   ├── Grilles de notation
│   │   ├── Validation RH
│   │   ├── Approbation direction
│   │   └── Historique des évaluations
│   │
│   ├── Compétences & qualifications
│   │   ├── Référentiel des compétences
│   │   ├── Compétences détenues
│   │   ├── Compétences attendues
│   │   ├── Niveaux de maîtrise
│   │   ├── Certifications
│   │   ├── Qualifications
│   │   ├── Cartographie des compétences
│   │   └── Analyse des écarts
│   │
│   ├── Gestion des talents
│   │   ├── Identification des talents
│   │   ├── Potentiel professionnel
│   │   ├── Plans de succession
│   │   ├── Postes stratégiques
│   │   ├── Plans de développement
│   │   └── Suivi des talents
│   │
│   └── Formation & développement
│       ├── Analyse des besoins
│       ├── Plans de formation
│       ├── Catalogue de formations
│       ├── Organismes de formation
│       ├── Sessions de formation
│       ├── Inscriptions
│       ├── Participation
│       ├── Évaluations des formations
│       ├── Coûts de formation
│       └── Historique des formations
│
│
├── 06. ADMINISTRATION SOCIALE & CONFORMITÉ
│   │   "Les obligations sociales, administratives et réglementaires"
│   │   Rôle : administration sociale / conformité / gestionnaire SST
│   │
│   ├── Notes de frais
│   │   ├── Saisie des dépenses
│   │   ├── Justificatifs
│   │   ├── Soumission
│   │   ├── Instruction
│   │   ├── Imputation
│   │   ├── Validation
│   │   ├── Paiement
│   │   └── Historique des remboursements
│   │
│   ├── Discipline
│   │   ├── Dossiers disciplinaires
│   │   ├── Signalements
│   │   ├── Procédures disciplinaires
│   │   ├── Notifications
│   │   ├── Décisions
│   │   ├── Sanctions
│   │   └── Historique des procédures
│   │
│   ├── Réclamations & litiges
│   │   ├── Dépôt des réclamations
│   │   ├── Enregistrement
│   │   ├── Instruction
│   │   ├── Médiation
│   │   ├── Décisions
│   │   └── Suivi des litiges
│   │
│   ├── Santé & sécurité au travail (SST)
│   │   ├── Suivi des risques professionnels
│   │   ├── Accidents du travail
│   │   ├── Maladies professionnelles
│   │   ├── Déclarations d'accidents
│   │   ├── Suivi des dossiers
│   │   ├── Prévention
│   │   ├── Visites médicales professionnelles
│   │   └── Mesures correctives
│   │
│   ├── Déclarations & obligations sociales
│   │   ├── Dossiers CNSS
│   │   ├── Déclarations sociales
│   │   ├── Échéances réglementaires
│   │   ├── Suivi des cotisations
│   │   ├── Justificatifs
│   │   └── Historique des déclarations
│   │
│   ├── Relations sociales
│   │   ├── Représentants du personnel
│   │   ├── Instances représentatives
│   │   ├── Dialogue social
│   │   ├── Accords collectifs
│   │   ├── Réunions & procès-verbaux
│   │   └── Suivi des engagements sociaux
│   │
│   └── Avantages sociaux
│       ├── Catégories d'avantages
│       ├── Attribution des avantages
│       ├── Prestations sociales
│       ├── Indemnités
│       ├── Primes
│       └── Historique des attributions
│
│
├── 07. ORGANISATION & RÉFÉRENTIELS
│   │   "La définition de la structure et des règles organisationnelles"
│   │   Rôle : responsable organisation / DRH / administrateur RH
│   │
│   ├── Dimensions organisationnelles
│   │   ├── Arbre organisationnel générique
│   │   ├── Création de Dimensions
│   │   ├── Relations parent-enfant
│   │   ├── Hiérarchie à profondeur illimitée
│   │   ├── Types / catégories de Dimensions
│   │   ├── Gestion des rattachements
│   │   ├── Historique organisationnel
│   │   ├── Navigation à une date donnée
│   │   ├── Réorganisations
│   │   └── Visualisation de l'organigramme
│   │
│   ├── Postes
│   │   ├── Référentiel des postes
│   │   ├── Création & définition des postes
│   │   ├── Rattachement à une Dimension
│   │   ├── Emplois associés
│   │   ├── Fonctions associées
│   │   ├── Responsabilités
│   │   ├── Supervision & subordination
│   │   ├── Capacités d'occupation
│   │   ├── Postes occupés
│   │   ├── Postes vacants
│   │   └── Historique des postes
│   │
│   ├── Métiers
│   │   ├── Catalogue des métiers
│   │   ├── Familles de métiers
│   │   ├── Spécialités
│   │   ├── Niveaux
│   │   ├── Domaines professionnels
│   │   └── Historique des référentiels
│   │
│   ├── Emplois
│   │   ├── Catalogue des emplois
│   │   ├── Familles d'emplois
│   │   ├── Descriptions des emplois
│   │   ├── Missions & activités
│   │   ├── Responsabilités
│   │   ├── Qualifications requises
│   │   ├── Compétences attendues
│   │   ├── Niveaux professionnels
│   │   └── Historique des emplois
│   │
│   ├── Relations entre référentiels
│   │   ├── Métiers ↔ Emplois (N:N)
│   │   ├── Emplois ↔ Postes
│   │   ├── Postes → Dimensions
│   │   ├── Postes ↔ Fonctions associées
│   │   ├── Emplois ↔ Compétences
│   │   └── Postes ↔ Responsabilités
│   │
│   ├── Affectations de référence
│   │   ├── Référentiel des règles d'occupation
│   │   ├── Conditions d'affectation
│   │   ├── Règles de compatibilité
│   │   ├── Capacité d'occupation
│   │   ├── Règles de supervision
│   │   └── Règles de quotité
│   │
│   └── Référentiels administratifs RH
│       ├── Types de relations de travail
│       ├── Types de contrats
│       ├── Statuts
│       ├── Positions administratives
│       ├── Motifs d'entrée
│       ├── Motifs de sortie
│       ├── Motifs de suspension
│       ├── Catégories professionnelles
│       ├── Niveaux & classifications
│       └── Paramètres réglementaires
│
│
├── 08. PILOTAGE & ANALYSE RH
│   │   "La mesure, l'analyse et l'aide à la décision"
│   │   Rôle : DRH / direction / contrôle de gestion sociale
│   │
│   ├── Accueil & tableaux de bord
│   │   ├── Synthèse de l'activité RH
│   │   ├── Compteurs opérationnels
│   │   ├── Alertes & échéances
│   │   ├── Demandes en attente
│   │   └── Vue consolidée RH
│   │
│   ├── Indicateurs RH
│   │   ├── Effectifs
│   │   ├── ETP / FTE
│   │   ├── Turnover
│   │   ├── Absentéisme
│   │   ├── Répartition H/F
│   │   ├── Âge & ancienneté
│   │   ├── Masse salariale
│   │   ├── Recrutement
│   │   ├── Heures supplémentaires
│   │   ├── Formation
│   │   ├── Performance
│   │   └── Santé & sécurité
│   │
│   ├── Analyse des effectifs
│   │   ├── Effectifs par Dimension
│   │   ├── Effectifs par métier
│   │   ├── Effectifs par emploi
│   │   ├── Effectifs par poste
│   │   ├── Effectifs par statut
│   │   ├── Occupation & vacance
│   │   └── Évolution historique
│   │
│   ├── Simulation organisationnelle
│   │   ├── Scénarios de réorganisation
│   │   ├── Affectations hypothétiques
│   │   ├── Déplacements de postes
│   │   ├── Analyse des conflits
│   │   ├── Simulation des quotités
│   │   ├── Simulation des effectifs
│   │   ├── Comparaison avant / après
│   │   └── Validation & application d'un scénario
│   │
│   ├── Reporting & exports
│   │   ├── Rapports prédéfinis
│   │   ├── Rapports personnalisés
│   │   ├── Exports CSV / Excel / PDF
│   │   ├── États des effectifs
│   │   ├── États administratifs
│   │   └── Rapports réglementaires
│   │
│   └── Audit & contrôle RH
│       ├── Historique des modifications
│       ├── Traçabilité des opérations
│       ├── Contrôle des affectations
│       ├── Contrôle des relations de travail
│       ├── Anomalies & incohérences
│       └── Rapports de conformité
│
│
├── 09. DOMAINES D'EXTENSION RH
│   │   "Les domaines spécialisés intégrables à la plateforme"
│   │
│   ├── Paie & rémunération
│   │   ├── Éléments de rémunération
│   │   ├── Grilles salariales
│   │   ├── Composants de paie
│   │   ├── Primes & indemnités
│   │   ├── Variables de paie
│   │   ├── Calcul de la paie
│   │   ├── Bulletins de paie
│   │   ├── Cotisations & retenues
│   │   ├── Déclarations fiscales et sociales
│   │   └── Historique de rémunération
│   │
│   ├── Gestion avancée des compétences
│   │   ├── Référentiels spécialisés
│   │   ├── Cartographie des compétences
│   │   ├── Analyse des écarts
│   │   ├── Matrices de compétences
│   │   └── Plans de développement
│   │
│   ├── Gestion prévisionnelle des emplois
│   │   ├── GPEC / GEPP
│   │   ├── Prévisions des besoins
│   │   ├── Anticipation des départs
│   │   ├── Analyse des emplois sensibles
│   │   ├── Évolution des métiers
│   │   └── Planification des compétences
│   │
│   ├── Gestion des missions & déplacements
│   │   ├── Ordres de mission
│   │   ├── Demandes de déplacement
│   │   ├── Autorisations
│   │   ├── Frais de mission
│   │   ├── Justificatifs
│   │   └── Liquidation des missions
│   │
│   └── Autres domaines spécialisés
│       ├── Gestion des logements de fonction
│       ├── Gestion des équipements professionnels
│       ├── Gestion des avantages spécialisés
│       ├── Gestion des stages & apprentissages
│       └── Gestion des volontaires
│
│
├── 10. ESPACES UTILISATEURS
│   │   "Les expériences adaptées aux différents acteurs"
│   │
│   ├── Espace collaborateur
│   │   ├── Mon dossier
│   │   ├── Mes documents
│   │   ├── Mes relations de travail
│   │   ├── Mes affectations
│   │   ├── Mes horaires
│   │   ├── Mes présences
│   │   ├── Mes absences & congés
│   │   ├── Mes demandes
│   │   ├── Mes objectifs
│   │   ├── Mes évaluations
│   │   └── Mes formations
│   │
│   ├── Espace manager
│   │   ├── Mon équipe
│   │   ├── Collaborateurs directs
│   │   ├── Situation des effectifs
│   │   ├── Présences & absences
│   │   ├── Plannings
│   │   ├── Demandes à traiter
│   │   ├── Évaluations de l'équipe
│   │   └── Suivi des objectifs
│   │
│   ├── Espace recruteur
│   │   ├── Besoins en recrutement
│   │   ├── Offres
│   │   ├── Candidatures
│   │   ├── Entretiens
│   │   └── Décisions
│   │
│   └── Espace direction
│       ├── Tableau de bord stratégique
│       ├── Effectifs consolidés
│       ├── Indicateurs de performance
│       ├── Décisions stratégiques
│       └── Scénarios organisationnels
│
│
└── SERVICES TRANSVERSAUX
    │   "Les mécanismes communs aux différents domaines RH"
    │
    ├── Workflows & validations
    │   ├── Mes demandes
    │   ├── Mes validations
    │   ├── File de traitement transverse
    │   ├── Circuits de validation configurables
    │   ├── Étapes & niveaux d'approbation
    │   ├── Délégations
    │   ├── Règles de routage
    │   ├── Délais & SLA
    │   ├── Historique des décisions
    │   └── Approbations direction
    │
    ├── Gestion documentaire
    │   ├── Stockage documentaire
    │   ├── Référencement
    │   ├── Versionnement
    │   ├── Classification
    │   ├── Archivage
    │   └── Gestion des échéances
    │
    ├── Notifications & communication
    │   ├── Notifications système
    │   ├── Notifications email
    │   ├── Notifications internes
    │   ├── Rappels automatiques
    │   ├── Alertes
    │   └── Préférences de notification
    │
    ├── Historisation & audit
    │   ├── Historique des événements
    │   ├── Traçabilité des actions
    │   ├── Journal d'activité
    │   ├── Historique temporel
    │   └── Journal des décisions
    │
    ├── Autorisations & délégations
    │   ├── Rôles fonctionnels
    │   ├── Permissions
    │   ├── Périmètres organisationnels
    │   ├── Délégations temporaires
    │   └── Contrôle d'accès aux données
    │
    ├── Événements & intégrations
    │   ├── Événements métier
    │   ├── Publication d'événements
    │   ├── Abonnement aux événements
    │   ├── API d'intégration
    │   ├── Connecteurs externes
    │   └── Synchronisation inter-domaines
    │
    ├── Échéances & automatisations
    │   ├── Échéances contractuelles
    │   ├── Échéances documentaires
    │   ├── Échéances réglementaires
    │   ├── Tâches automatiques
    │   ├── Rappels programmés
    │   └── Traitements périodiques
    │
    └── Paramétrage global RH
        ├── Configuration générale
        ├── Politiques RH
        ├── Règles métier
        ├── Paramètres réglementaires
        ├── Circuits de traitement
        ├── Modèles de documents
        └── Paramètres des domaines
```

---

## FONDATIONS MÉTIER PARTAGÉES

Les objets fondamentaux qui structurent les différents domaines :

1. Personne : individu identifié.
2. Relation de travail : lien contractuel ou statutaire avec une organisation employeuse.
3. Dimension : unité organisationnelle générique, hiérarchique et à profondeur illimitée.
4. Métier : domaine professionnel.
5. Emploi : fonction professionnelle et ensemble d'activités associées.
6. Poste : position définie dans l'organisation.
7. Affectation : lien historisé entre une personne et une position professionnelle et organisationnelle.
8. Compétence : capacité professionnelle définie et évaluée.
9. Qualification : titre, diplôme ou certification attestant une aptitude.
10. Document : pièce ou ressource documentaire rattachée à un objet métier.
11. Événement métier : fait significatif produit par un domaine.
12. Demande : opération soumise à un processus d'instruction ou de décision.

## PRINCIPES STRUCTURANTS

- Séparation entre personne, relation de travail et affectation.
- Séparation entre métier, emploi, poste et Dimension.
- Relations N:N lorsque la réalité métier le nécessite.
- Dimensions organisationnelles génériques à hiérarchie illimitée.
- Historisation des changements et navigation à une date donnée.
- Séparation entre définition des référentiels et exécution des opérations.
- Autonomie fonctionnelle des domaines métier.
- Mutualisation des mécanismes transversaux sans fusionner les règles métier.
- Workflows configurables selon les processus et les responsabilités.
- Communication inter-domaines par contrats et événements explicites.
- Interfaces adaptées aux rôles et responsabilités des utilisateurs.
- Extensibilité par ajout de domaines, de référentiels, de processus et d'expériences utilisateur.
- Aucune dépendance obligatoire à une hiérarchie organisationnelle universelle.
- Aucun domaine spécialisé ne doit dupliquer les fondations métier existantes.
```

