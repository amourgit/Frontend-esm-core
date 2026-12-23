# Méga-prompt : application RH native du Core EGEN (frontend)

Tu es l'équipe frontend chargée de construire l'application **Ressources humaines** du Core EGEN, de zéro, complète, professionnelle et cohérente. Lis tout avant d'écrire une ligne.

## 1. Mission et décisions prises

- On construit le RH **de zéro**. Frappe HR et ERPNext servent de **référence fonctionnelle** (comportements, cas limites), jamais de code à copier : leur code est sous GPL.
- L'application est **native du Core** : `packages/apps/esm-rh-app`, paquet `@egen/esm-rh-app`, totalement autonome.
- **Frontend uniquement.** Le backend viendra quand `egen-core-backend` sera prêt, comme pour les autres apps. Jusque-là, les données sont simulées derrière des interfaces que le backend remplacera sans toucher aux écrans.
- La **paie est hors périmètre** : elle sera un service distinct.
- La structure organisationnelle vient de **Dimension** (annexe A), considérée comme reçue du microservice référentiel après synchronisation.

## 2. Pourquoi cette refonte

Les SIRH classiques donnent à un employé une société, un département, une désignation et un responsable. Chez nous, une même personne peut être enseignante dans une faculté, cheffe d'un département, responsable d'une filière et membre d'une commission, simultanément ou successivement. Le modèle doit donc séparer :

| Notion | Définition |
|---|---|
| Personne | individu, dossier unique |
| Emploi | relation contractuelle avec un employeur légal |
| Métier (Job) | nature du travail et compétences attendues |
| Poste | position identifiable, existant même vacant |
| Affectation | occupation datée d'un poste, avec quotité ; titulaire ou intérim |
| Mandat | responsabilité ou fonction datée dans une Dimension |
| Supervision | lien entre postes, distinct de l'arbre des Dimensions |
| Dimension | structure organisationnelle, fournie par le référentiel |

Règles : plusieurs emplois et affectations possibles ; rien n'est écrasé, on clôt et on crée ; vacant, occupé ou intérim se **déduisent** ; une seule affectation principale par emploi à une date ; aucun cycle de supervision ; personne ne valide sa propre demande ; une fonction RH n'accorde pas à elle seule un droit informatique.

## 3. Limite de responsabilité

**Dans le RH :** personnes, emplois, contrats, postes, affectations, mandats, recrutement, intégration et départ, congés, temps, évaluation, compétences, formation, carrière, demandes de dépenses et d'avances, documents RH, discipline, effectifs, rapports.

**Hors du RH :** calcul de paie, bulletins, rémunérations, comptabilité, virements (service Paie) ; authentification (Keycloak) ; comptes et annuaire (midPoint, OpenLDAP) ; autorisations techniques (SpiceDB) ; gestion de projets ; messagerie ; dossiers médicaux. Le RH peut émettre des demandes ou des états vers ces services, pas faire leur travail. N'affiche aucun montant de salaire.

## 4. Dépôt, accès et règles du dépôt

| Dépôt | Usage |
|---|---|
| https://github.com/amourgit/Frontend-esm-core.git (`main`) | là où tu travailles |
| https://github.com/amourgit/Frontend-esm-framework.git | framework `@egen-civitas/*`, consommé depuis npm |
| https://github.com/amourgit/egen-core-backend.git | futur backend, lecture seule |


Secret : jamais dans un fichier, un commit, une URL de remote ou un log. Utilise `GH_TOKEN` ou un gestionnaire d'identifiants. Il sera révoqué à la fin de la mission.

Avant de coder, lis `AGENTS.md`, `CLAUDE.md`, `docs/integration-apps/`, `docs/dimensions/README.md`, puis les apps `esm-annuaire-app`, `esm-user-profile-app` et `esm-dimensions-app` comme modèles.
- Paquets du dépôt : `@egen/*` en `workspace:*`. Framework : `@egen-civitas/*`. UI : `@egen/ui-kit`. Aucun Carbon.
- `git pull --rebase` avant de commencer et avant chaque push.
- Avant chaque push : `yarn verify`, `yarn turbo run build`, `yarn verify:publish`, sur tout le dépôt. Jamais `--no-verify`.
- Tiens `docs/rh/SUIVI-RH.md` : verrouille la fonctionnalité en cours (poussé avant de coder), puis note ce qui est fait et testé.

### Deux points d'attention
1. La route `rh` est aujourd'hui celle de l'app externe HRMS. L'app native la reprend : retire l'entrée HRMS des fichiers `external-apps*.json` et laisse `EGEN_CORE_REDIRECT=false` côté HRMS.
2. Le Core possède déjà un système de « dimensions » servant de **contexte d'affichage** (`meta.dimensions`). Ne transforme pas les structures de l'annexe A en instances de ce contexte et ne modifie pas sa configuration. L'app RH lit le référentiel par son propre port `DimensionRepository` ; documente comment brancher plus tard la source commune.

## 5. Architecture frontend

```
src/
  domain/        types et règles métier en TypeScript pur, testés, sans React
  data/ports/    interfaces (repositories, commandes)
  data/demo/     implémentation simulée et jeux de données fictifs
  data/http/     vide pour l'instant, réservé au backend
  features/<domaine>/   pages et composants
  shared/        composants RH réutilisables
```

- Les écrans n'appellent que les ports, via SWR. Toute la simulation est dans `data/demo`.
- Les ports sont asynchrones, paginés, filtrés, avec erreurs typées, latence et échecs simulables. Les écrans gèrent chargement, vide, erreur et accès refusé.
- Les commandes métier (`demanderCongé`, `affecter`, `clôturer`, `valider`) vérifient les invariants ; pas de CRUD qui les contourne.
- Données de démo **fictives**, persistées localement avec un bouton « réinitialiser ». Elles ne protègent rien : indique-le dans le README.
- Rôles : employé, manager, gestionnaire RH, responsable RH, recruteur, formateur, auditeur. Un port `AccessPolicy` décide de ce qui est visible et faisable ; sélecteur de rôle en développement seulement.
- Produis `docs/rh/CONTRAT-API.md` : ressources, commandes, événements, erreurs et droits attendus du futur backend.

## 6. Pages et navigation

Déclare l'app dans `routes.json` (page `rh`, entrée de rail, entrées de barre du haut par section), avec chargement différé par domaine et une adresse stable pour chaque fiche et onglet.

| Section | Adresses | Contenu principal |
|---|---|---|
| Accueil | `/rh` | tableau de bord selon le rôle, alertes, échéances, raccourcis |
| Mon espace | `/rh/moi/*` | profil, emplois, affectations, demandes, soldes, temps, objectifs, formations, documents |
| Mon équipe | `/rh/equipe/*` | membres, présence, calendrier de couverture, validations, objectifs |
| Validations | `/rh/validations` | boîte unique, traitement par lot, délégation, motifs, historique |
| Personnes | `/rh/personnes`, `/rh/personnes/:id` | liste et dossier 360° avec frise chronologique |
| Organisation | `/rh/organisation/*` | explorateur de Dimensions à profondeur illimitée, organigramme de supervision, fiche structure |
| Postes | `/rh/postes/*`, `/rh/metiers/*` | catalogue, vacance, occupation, intérims, mandats |
| Emplois | `/rh/emplois/*` | contrats, avenants, périodes d'essai, statuts, fins de contrat |
| Recrutement | `/rh/recrutement/*` | besoins, offres, candidatures en kanban, entretiens, grilles, décisions |
| Parcours | `/rh/parcours/*` | intégration, mobilité, départ, listes de tâches |
| Congés | `/rh/conges/*` | demandes, soldes, types, politiques, jours fériés, calendrier |
| Temps | `/rh/temps/*` | pointages, feuilles de temps, plannings, rotations, heures supplémentaires, anomalies |
| Performance | `/rh/performance/*` | cycles, objectifs, auto-évaluation, évaluations, retours, calibrage |
| Talents | `/rh/talents/*` | référentiel et matrice de compétences, certifications, formations, carrières, succession |
| Frais | `/rh/frais/*` | notes de frais, missions, avances : demande et validation seulement |
| Documents | `/rh/documents/*` | modèles, attestations, échéances, demandes de signature |
| Relations | `/rh/relations/*` | réclamations, procédures disciplinaires, confidentialité renforcée |
| Analyses | `/rh/rapports/*` | effectifs, postes, absentéisme, rotation, exports |
| Paramètres | `/rh/parametres/*` | types, règles, circuits de validation, champs et formulaires personnalisés, numérotation |

## 7. Fonctionnalités avancées attendues

1. **Vue à date** : consulter l'organisation, les postes et les affectations à une date passée ou future.
2. **Simulation de réorganisation** : préparer des mouvements, voir les impacts (valideurs, postes, effectifs) sans modifier le réel.
3. **Moteur de circuits configurable** : étapes, conditions, valideurs par supervision ou mandat, délais, relances, escalade, délégation.
4. **Détection de conflits** : cumul interdit, quotité totale dépassée, chevauchements, poste surchargé, absence sans couverture.
5. **Personnalisation sans code** : champs, formulaires, types, statuts, vues enregistrées, colonnes.
6. **Productivité** : recherche globale, actions par lot, import CSV avec prévisualisation et rapport d'erreurs, export.
7. **Traçabilité** : historique « qui, quoi, quand, pourquoi » sur chaque fiche.
8. **Successions** : postes critiques, successeurs, préparation.

Une fonctionnalité non listée mais présente dans ERPNext/Frappe HR et dans la limite du §3 doit être ajoutée. Commence par en faire l'inventaire.

## 8. Règles métier de référence

- Le congé appartient à l'**emploi**. Valideur par défaut : occupant du poste supérieur de l'affectation principale ; s'il est vacant, remonter la supervision, puis chercher le mandat responsable dans la Dimension et ses ancêtres. Aucun valideur : blocage explicite. Le valideur retenu est enregistré.
- Évaluation et objectifs : par affectation ou mandat. Recrutement : part d'un poste. Compétences et certifications : à la personne. Frais : à l'emploi, imputés à une affectation choisie.
- Dimensions : identifiants UUID, jamais le nom ; lecture seule ; aucune liste de niveaux codée en dur ; un seul parent à une date ; une structure fermée reste dans l'historique mais refuse toute nouvelle affectation.
- Dates sans heure manipulées comme dates, sans décalage de fuseau.

## 9. Qualité

- Interface en français et anglais (tous les textes traduits), thèmes clair et sombre du Core, responsive jusqu'au mobile, accessible au clavier et au lecteur d'écran.
- Listes performantes sur 10 000 personnes (pagination, virtualisation).
- Aucune donnée personnelle dans l'URL, les logs ou les messages d'erreur.
- Tests : règles de domaine de façon exhaustive, ports, parcours principaux de chaque page. Pas de page factice ni de bouton sans effet : ce qui n'est pas fait n'est pas affiché.

## 10. Lots

| Lot | Contenu | Terminé quand |
|---|---|---|
| 0 | inventaire fonctionnel, architecture, squelette, ports, référentiel, navigation, `CONTRAT-API.md` | app montée dans le Core, chaîne verte |
| 1 | Organisation, Personnes, Emplois, Métiers, Postes, Affectations, Mandats, vue à date | scénario de l'annexe B (organisation) vert |
| 2 | Circuits, Validations, Congés, Mon espace, Mon équipe | parcours de congé complet pour trois rôles |
| 3 | Temps et présences | pointage à validation |
| 4 | Recrutement et parcours | d'un poste vacant à une affectation |
| 5 | Performance et Talents | une évaluation par affectation |
| 6 | Frais, Documents, Relations | parcours complets avec droits |
| 7 | Rapports, Paramétrage, simulation de réorganisation | inventaire fonctionnel entièrement couvert ou écarts motivés |

Livre lot par lot, poussé et vert. **Après le lot 2, présente le résultat et attends la validation** avant de continuer. Décide seul les détails d'implémentation et consigne-les ; demande si le sens métier change. Dis toujours ce qui n'a pas été testé.

## Annexe A : référentiel Dimension

À placer dans `src/data/demo/dimensions.snapshot.json`, à ne jamais modifier pour faire passer un test. Valide à l'import : unicité, références, absence de cycle, parents autorisés, dates. Données d'exemple.

```json
{
 "schema_version": "1.0",
 "source": "egen-dimension",
 "mode": "FULL",
 "sequence": 1,
 "snapshot_id": "9e382d47-6e56-5af3-be8f-0faaac57afed",
 "generated_at": "2026-12-23T00:00:00Z",
 "templates": [
  {"id":"0bab6de0-31e7-55b3-b914-f2acc1f74b5a","code":"ORGANIZATION","name":"Organisation","version":1,"can_be_root":true,"allowed_parent_templates":[],"can_be_legal_employer":true},
  {"id":"4218a5dc-8d90-5e70-8a9c-4da72653878a","code":"UNIVERSITY","name":"Université","version":1,"can_be_root":true,"allowed_parent_templates":["ORGANIZATION"],"can_be_legal_employer":true},
  {"id":"014608f6-19b9-5fcf-89a2-b237c475bbcc","code":"FACULTY","name":"Faculté","version":1,"can_be_root":false,"allowed_parent_templates":["UNIVERSITY"],"can_be_legal_employer":false},
  {"id":"637e50ff-70e0-533f-bddd-61c8bf7ee5d1","code":"DEPARTMENT","name":"Département","version":1,"can_be_root":false,"allowed_parent_templates":["FACULTY"],"can_be_legal_employer":false},
  {"id":"28283d54-260c-56b4-b8d7-ce5303ead003","code":"PROGRAM","name":"Filière","version":1,"can_be_root":false,"allowed_parent_templates":["DEPARTMENT"],"can_be_legal_employer":false},
  {"id":"67e6172a-1f8f-54bc-88af-c8b4bbfa8cf9","code":"LEVEL","name":"Niveau","version":1,"can_be_root":false,"allowed_parent_templates":["PROGRAM"],"can_be_legal_employer":false},
  {"id":"073785c7-d1af-5db4-b295-318930dd3298","code":"CLASS","name":"Classe","version":1,"can_be_root":false,"allowed_parent_templates":["LEVEL"],"can_be_legal_employer":false},
  {"id":"63a6de70-a599-524e-bee9-a02b0682b1a8","code":"DIRECTION","name":"Direction","version":1,"can_be_root":false,"allowed_parent_templates":["ORGANIZATION","UNIVERSITY","DIRECTION"],"can_be_legal_employer":false},
  {"id":"1fcad50f-fd21-50f9-aac2-aa9f0542b2ee","code":"SERVICE","name":"Service","version":1,"can_be_root":false,"allowed_parent_templates":["DIRECTION","FACULTY","SERVICE"],"can_be_legal_employer":false},
  {"id":"bf668887-9126-51cd-a966-ef934a3a627c","code":"COMMITTEE","name":"Commission","version":1,"can_be_root":false,"allowed_parent_templates":["UNIVERSITY","FACULTY","ORGANIZATION"],"can_be_legal_employer":false},
  {"id":"18a31842-7dde-5488-90bd-a8c830e86d3d","code":"LABORATORY","name":"Laboratoire","version":1,"can_be_root":false,"allowed_parent_templates":["DEPARTMENT","LABORATORY","FACULTY"],"can_be_legal_employer":false}
 ],
 "dimensions": [
  {"id":"3486fb8a-b702-592f-8f09-1ebd5514737b","code":"UNIV","name":"Université Nationale","template_id":"4218a5dc-8d90-5e70-8a9c-4da72653878a","is_legal_employer":true,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"992a3ecc-2c22-5d0c-b747-08fb77b94f64","code":"FAC-SCI","name":"Faculté des Sciences","template_id":"014608f6-19b9-5fcf-89a2-b237c475bbcc","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"bde34d58-c7ef-5ddc-bd2c-672a63c48bcd","code":"DEP-INFO","name":"Département d'Informatique","template_id":"637e50ff-70e0-533f-bddd-61c8bf7ee5d1","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"050d21fb-7bb9-5bc5-84c8-83c17089a977","code":"FIL-GL","name":"Génie Logiciel","template_id":"28283d54-260c-56b4-b8d7-ce5303ead003","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"e0130a8e-3e90-5456-a4d7-1ce67502b2e3","code":"L3-GL","name":"Licence 3 Génie Logiciel","template_id":"67e6172a-1f8f-54bc-88af-c8b4bbfa8cf9","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"706644f2-823d-5643-8087-0dcabf1a15b3","code":"CL-A","name":"Classe A","template_id":"073785c7-d1af-5db4-b295-318930dd3298","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"11683fe5-9387-5603-bd18-82d65b5e0e1e","code":"LAB-IA","name":"Laboratoire IA","template_id":"18a31842-7dde-5488-90bd-a8c830e86d3d","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"8781faff-c5c9-5984-9ad4-e20cbb3ce737","code":"LAB-IA-VIS","name":"Équipe Vision","template_id":"18a31842-7dde-5488-90bd-a8c830e86d3d","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"fc04d08c-eb08-50d7-b179-15098036955a","code":"LAB-IA-VIS-3D","name":"Cellule Vision 3D","template_id":"18a31842-7dde-5488-90bd-a8c830e86d3d","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"935edcbc-4ba9-5f4b-95e4-b14b2299fa4f","code":"FAC-DROIT","name":"Faculté de Droit","template_id":"014608f6-19b9-5fcf-89a2-b237c475bbcc","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"a882b00c-8f25-5927-a93d-7ac9f71d4066","code":"DEP-MATH","name":"Département de Mathématiques","template_id":"637e50ff-70e0-533f-bddd-61c8bf7ee5d1","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"43d37714-5fad-5f18-950f-2ddafdbd2f43","code":"COM-SCI","name":"Commission scientifique","template_id":"bf668887-9126-51cd-a966-ef934a3a627c","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"0b474421-8e62-51ca-ad40-5c7356ffb595","code":"DIR-RH","name":"Direction des Ressources Humaines","template_id":"63a6de70-a599-524e-bee9-a02b0682b1a8","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"96d393b5-a945-527a-aec8-c6995a87d1f6","code":"SRV-PERS","name":"Service du Personnel","template_id":"1fcad50f-fd21-50f9-aac2-aa9f0542b2ee","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"07238892-067d-552c-ae1d-733298f6ba43","code":"SRV-ANCIEN","name":"Service des Archives","template_id":"1fcad50f-fd21-50f9-aac2-aa9f0542b2ee","is_legal_employer":false,"status":"CLOSED","valid_from":"2024-09-01","valid_to":"2026-08-31","version":1},
  {"id":"0d950037-a4ec-5877-891f-019a6853b8d4","code":"ORG-CIV","name":"Organisation pilote","template_id":"0bab6de0-31e7-55b3-b914-f2acc1f74b5a","is_legal_employer":true,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"0e19664f-111b-5967-a03d-529cb6d65daa","code":"DIR-TECH","name":"Direction technique","template_id":"63a6de70-a599-524e-bee9-a02b0682b1a8","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1},
  {"id":"023750bd-7fe4-5722-abbb-a1445cc6c0f4","code":"SRV-DEV","name":"Service Développement","template_id":"1fcad50f-fd21-50f9-aac2-aa9f0542b2ee","is_legal_employer":false,"status":"ACTIVE","valid_from":"2024-09-01","valid_to":null,"version":1}
 ],
 "relations": [
  {"id":"a5b786ec-ed6f-5349-a608-2102c7def86a","type":"HIERARCHY","parent_id":"3486fb8a-b702-592f-8f09-1ebd5514737b","child_id":"992a3ecc-2c22-5d0c-b747-08fb77b94f64","valid_from":"2024-09-01","valid_to":null},
  {"id":"204e68a3-509b-56a3-a5a6-5b208e478a28","type":"HIERARCHY","parent_id":"992a3ecc-2c22-5d0c-b747-08fb77b94f64","child_id":"bde34d58-c7ef-5ddc-bd2c-672a63c48bcd","valid_from":"2024-09-01","valid_to":null},
  {"id":"87c37d48-a1e0-54fc-b63a-68dc99d55df1","type":"HIERARCHY","parent_id":"bde34d58-c7ef-5ddc-bd2c-672a63c48bcd","child_id":"050d21fb-7bb9-5bc5-84c8-83c17089a977","valid_from":"2024-09-01","valid_to":null},
  {"id":"66f315a1-2b03-5344-ad5e-974503d7498d","type":"HIERARCHY","parent_id":"050d21fb-7bb9-5bc5-84c8-83c17089a977","child_id":"e0130a8e-3e90-5456-a4d7-1ce67502b2e3","valid_from":"2024-09-01","valid_to":null},
  {"id":"b64eb2e9-4925-54bb-a86f-7b13a91cf9d9","type":"HIERARCHY","parent_id":"e0130a8e-3e90-5456-a4d7-1ce67502b2e3","child_id":"706644f2-823d-5643-8087-0dcabf1a15b3","valid_from":"2024-09-01","valid_to":null},
  {"id":"b2c7e886-3d8f-5cce-a911-338f298841cb","type":"HIERARCHY","parent_id":"bde34d58-c7ef-5ddc-bd2c-672a63c48bcd","child_id":"11683fe5-9387-5603-bd18-82d65b5e0e1e","valid_from":"2024-09-01","valid_to":null},
  {"id":"cc2d32a5-366e-53f9-8523-ecd539e631e1","type":"HIERARCHY","parent_id":"11683fe5-9387-5603-bd18-82d65b5e0e1e","child_id":"8781faff-c5c9-5984-9ad4-e20cbb3ce737","valid_from":"2024-09-01","valid_to":null},
  {"id":"025b6ca2-c328-5d24-8f3d-4850ba273312","type":"HIERARCHY","parent_id":"8781faff-c5c9-5984-9ad4-e20cbb3ce737","child_id":"fc04d08c-eb08-50d7-b179-15098036955a","valid_from":"2024-09-01","valid_to":null},
  {"id":"1970c43d-c22c-5eb9-9527-703231c022fb","type":"HIERARCHY","parent_id":"3486fb8a-b702-592f-8f09-1ebd5514737b","child_id":"935edcbc-4ba9-5f4b-95e4-b14b2299fa4f","valid_from":"2024-09-01","valid_to":null},
  {"id":"130dcc5f-d133-550b-a0b2-e0253781a821","type":"HIERARCHY","parent_id":"935edcbc-4ba9-5f4b-95e4-b14b2299fa4f","child_id":"a882b00c-8f25-5927-a93d-7ac9f71d4066","valid_from":"2024-09-01","valid_to":"2025-08-31"},
  {"id":"0af35429-c516-5019-b3a2-8b72f0d0149a","type":"HIERARCHY","parent_id":"992a3ecc-2c22-5d0c-b747-08fb77b94f64","child_id":"a882b00c-8f25-5927-a93d-7ac9f71d4066","valid_from":"2025-09-01","valid_to":null},
  {"id":"f7059d66-1e99-58fd-821f-0938826c7ee2","type":"HIERARCHY","parent_id":"3486fb8a-b702-592f-8f09-1ebd5514737b","child_id":"43d37714-5fad-5f18-950f-2ddafdbd2f43","valid_from":"2024-09-01","valid_to":null},
  {"id":"8cf0c11d-6520-56bf-80b1-7c7b454cf5d6","type":"HIERARCHY","parent_id":"3486fb8a-b702-592f-8f09-1ebd5514737b","child_id":"0b474421-8e62-51ca-ad40-5c7356ffb595","valid_from":"2024-09-01","valid_to":null},
  {"id":"d0944791-c144-58f5-b409-59c46c98ee30","type":"HIERARCHY","parent_id":"0b474421-8e62-51ca-ad40-5c7356ffb595","child_id":"96d393b5-a945-527a-aec8-c6995a87d1f6","valid_from":"2024-09-01","valid_to":null},
  {"id":"d461ecd6-edca-59de-aaa3-d37fa99939b7","type":"HIERARCHY","parent_id":"0b474421-8e62-51ca-ad40-5c7356ffb595","child_id":"07238892-067d-552c-ae1d-733298f6ba43","valid_from":"2024-09-01","valid_to":"2026-08-31"},
  {"id":"1a73d5dc-4943-5ca7-91b5-249970b8b176","type":"HIERARCHY","parent_id":"0d950037-a4ec-5877-891f-019a6853b8d4","child_id":"0e19664f-111b-5967-a03d-529cb6d65daa","valid_from":"2024-09-01","valid_to":null},
  {"id":"d070a91a-2aa9-5610-9493-24fc024f2cba","type":"HIERARCHY","parent_id":"0e19664f-111b-5967-a03d-529cb6d65daa","child_id":"023750bd-7fe4-5722-abbb-a1445cc6c0f4","valid_from":"2024-09-01","valid_to":null}
 ]
}
```

## Annexe B : scénario d'acceptation

« Mme N. » (fictive) a un dossier unique et un emploi à `UNIV` : affectation principale d'enseignante au `DEP-INFO`, seconde affectation de cheffe du `DEP-MATH`, mandat à `COM-SCI`, intérim de six mois à `FIL-GL`.

Vérifie : sa situation aujourd'hui et au 2025-03-01 ; `DEP-MATH` sous `FAC-DROIT` avant le 2025-09-01 puis sous `FAC-SCI` ; un seul solde de congés ; le bon valideur même si le poste supérieur est vacant ; refus d'une affectation à `SRV-ANCIEN` après le 2026-08-31 ; affichage correct de `LAB-IA-VIS-3D` sans code propre à son niveau ; même fonctionnement pour `ORG-CIV`.

**Commence par le lot 0.**
