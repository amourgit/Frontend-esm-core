# Recrutement RH — étude et architecture cible (aucun code écrit)

Base : code de `main` au 30/12/2026, `MOBILITE.md`, `Structure-org.md` §03 et rapport d'analyse fourni par le propriétaire.

## 1. Existant

| Zone | Ce qui existe |
| --- | --- |
| `domain/recruitment.ts` | offre liée à un poste, candidature à 5 étapes figées, entretiens (date, type, note, avis) |
| `domain/mobilite/calls.ts` | appels internes : éligibilité, note /20, sélection qui ouvre un mouvement |
| `domain/mobilite/circuit.ts`, `rules.ts`, `domain/workflow.ts` | circuits, acteurs résolus, contrôles bloquants ou avertissements, copie figée dans le dossier |
| `domain/journey-templates.ts` | modèles de parcours |

Les briques « composables » sont surtout dans la mobilité. Le recrutement externe n'en utilise aucune.

### Défauts relevés à la lecture (1 à 6 reproduits par test et corrigés au lot R0 ; 7 reste à faire)
1. `hireApplication` ne crée **aucune affectation** : le poste reste vacant après l'embauche.
2. `hireApplication` ne contrôle pas la durée du contrat et force `endDate: null` : un CDD sans terme est possible (`createEmployment`, lui, contrôle).
3. Quatre tâches d'intégration codées en dur s'ajoutent aux modèles automatiques : doublons possibles.
4. `updateOpening` accepte tout changement de statut (ex. `FILLED` → `OPEN`).
5. Un employé rattaché à une candidature externe reçoit un second contrat, sans passer par la mobilité.
6. Pas de contrôle de doublon de candidature sur une même offre.
7. Aucune ressource « recrutement » dans les droits ; les commandes de démonstration ne contrôlent pas l'acteur.

## 2. Ce qu'il faut corriger dans le rapport d'analyse

| Rapport | Constat |
| --- | --- |
| Pas de texte national sur les données personnelles | **Faux** : loi n°001/2011 modifiée par la loi n°025/2023, autorité APDPVP. Déclaration, finalité, conservation et droits sont à traiter comme des obligations (contenu exact à valider par un juriste). |
| Examen médical « art. 245 » | L'art. 20 exige un **certificat médical** (aptitude, non-contagion) à la conclusion du contrat. L'art. 245 n'a pas été vérifié. |
| Licenciement, « commission du contentieux », loi 27/2012 | Le Code prévoit entretien préalable et délais (art. 64-66), autorisation de l'inspecteur pour le motif économique (art. 71). Hors recrutement. |
| Peu sur les étrangers | Priorité aux nationaux à compétence égale (art. 137), autorisation d'emploi **préalable** (art. 139-140). Quotas 5/10/15 % annoncés en 06/2024 (presse ; texte publié à confirmer). |
| Absent | Priorité de réembauche des licenciés économiques, 1 an (art. 75). Essai écrit (art. 45), maxima 6/3/1 mois (art. 49). CDD interdit sur un emploi permanent (art. 23). Contrat de mission visé par l'inspecteur sous 15 jours (art. 33). 5 % d'apprentis (art. 99) et 5 % en formation (art. 128) pour certaines entreprises. |
| Absent | Les **agents publics** ne relèvent pas du Code du travail (art. 1-2) : il faut des **régimes** (privé, fonction publique, autre), pas un droit unique. |
| Un « moteur de workflow » à créer | Il existe déjà en grande partie (mobilité) : le généraliser. |
| Microservices, portail candidat, multiposting | Services **externes** : le RH n'en porte que le contrat d'échange. |

Confirmés dans le texte : art. 9 (non-discrimination dès l'offre), 24 (CDD ≤ 24 mois), 25-26 (journaliers : bureau d'embauche, 300 000 FCFA par travailleur). Quota handicap (art. 218) : non vérifié.

## 3. Principes de conception (décisions)

1. **Un processus = une définition versionnée en JSON** : phases → activités → portes. Aucun enchaînement codé en dur. Un dossier garde la copie de sa version.
2. **Chaque activité a un seul responsable** : un module RH, un rôle humain ou un service externe.
3. **Une dépendance bloque une porte précise, pas tout le processus.** Le certificat médical bloque l'embauche, pas les entretiens. Le reste avance en parallèle.
4. **Trois niveaux** : `BLOCKING` (la porte reste fermée), `WARNING` (on passe, alerte et motif), `INFO` (envoi sans attente).
5. **Trois origines de règle** : légale (verrouillée, sans dérogation), organisation (réglable), recommandation (désactivable).
6. **Service non branché = traitement manuel** : le gestionnaire saisit la réponse avec pièce justificative. Le RH fonctionne avant les services externes.
7. **Étapes métier libres, statuts système fixes.** L'organisation nomme ses étapes ; chacune se rattache à un statut stable (reçue, en évaluation, retenue, proposée, engagée, close) pour les rapports.

### Activité (modèle)
| Champ | Rôle |
| --- | --- |
| `kind` | `TASK` (humain), `APPROVAL`, `EVALUATION`, `EXTERNAL`, `AUTOMATIC` |
| `owner` | rôle + règle de résolution par Dimension, ou code de service |
| `gate`, `severity` | porte concernée et niveau |
| `dependsOn`, `condition` | ordre et activation (voie, contrat, régime, nationalité…) |
| `sla`, `onTimeout` | délai, relance, escalade ; jamais de validation tacite par défaut |

### Échange avec un service externe
`PRÊTE → ENVOYÉE → PRISE EN CHARGE → EN COURS → RÉUSSIE / REFUSÉE / ÉCHOUÉE / EXPIRÉE / ANNULÉE`

Demande et réponse portent un identifiant de corrélation et une clé d'idempotence, ne transmettent que les données nécessaires, et suivent l'enveloppe standard **CloudEvents** (contrat décrit en AsyncAPI). Côté écran : port `ProcessExchangePort`, avec un simulateur dans `data/demo`. L'exécution fiable appartient au futur backend (moteur BPMN existant de type Flowable à évaluer) ; le navigateur ne fait que simuler.

### Dimensions
On utilise le référentiel `DimensionRepository`, pas le contexte d'affichage `meta.dimensions`.
Héritage : organisation → dimension parente → dimension du poste ; le plus proche gagne ; les règles légales ne se surchargent pas. Les acteurs se résolvent en remontant le même arbre ; personne trouvée = revient aux gestionnaires RH, jamais sauté.

## 4. Interne et externe : un moteur, des voies, un tronc commun

```
Besoin ─┬─ Voie interne (appel)         ─┐
        ├─ Voie externe (offre publique) ─┤→ Évaluation → Décision ─┬─ interne : mouvement (mobilité)
        ├─ Vivier / spontanée            ─┤     (commune)            └─ externe : proposition → formalités → embauche
        └─ Directe (nomination)          ─┘
```

- Le besoin choisit la stratégie : interne seul, externe seul, parallèle, interne puis externe après un délai.
- Côté RH, `Posting` et `JobOpening` sont lus comme une **Offre** unique, et les deux candidatures comme une **Candidature** (projection `trunk.ts`, lot R2c). Les données restent chez leur module ; une fusion en base relève du futur serveur.
- La mobilité garde les mouvements, actes, réorganisations et l’écran des appels ; le suivi commun est dans le recrutement.
- Changement d'employeur légal : voie d'embauche, pas mouvement (déjà hors périmètre de la mobilité).
- Candidat interne : information du responsable actuel réglable (à la candidature, à la présélection, à la décision) ; personne n'évalue un appel où il concourt.

## 5. Modules à développer dans le RH

| # | Module | Responsabilité | État |
| --- | --- | --- | --- |
| 0 | **Processus** (socle) | définitions, portes, acteurs, délais, instances | à généraliser depuis la mobilité |
| 1 | **Paramétrage** | processus types, étapes, formulaires, motifs, portée par Dimension, simulation, versions | partiel (circuits) |
| 2 | **Conformité** | paquets de règles par pays et régime, sources, dates d'effet | partiel (`policies.ts`) |
| 3 | **Besoins** | demande, justification, poste ou création de poste, contrat envisagé, approbations, stratégie de voies | absent |
| 4 | **Offres** | contenu, critères d'éligibilité, dates, places, versions | partiel |
| 5 | **Candidats et vivier** | dossier unique, pièces, doublons, consentement, étiquettes | partiel (dossier Candidat) |
| 6 | **Candidatures** | réception, recevabilité, suivi (kanban), rejets motivés, retrait | partiel |
| 7 | **Évaluation** | grilles pondérées, épreuves, entretiens, commissions, conflits d'intérêts | partiel |
| 8 | **Sélection et décision** | classement, liste d'attente, procès-verbal, décision | absent |
| 9 | **Proposition** | conditions (sans montant de salaire), réponse, expiration, repli sur liste d'attente | absent |
| 10 | **Formalités préalables** | checklist par régime, contrat, nationalité ; pièces et vérifications | absent |
| 11 | **Embauche** | transaction unique : dossier, contrat, essai, affectation, intégration | à corriger |
| 12 | **Intégration et essai** | parcours, échéances, confirmation ou rupture | existe (parcours, essais) |
| 13 | **Échanges** | catalogue de services, demandes, réponses, reprises, saisie manuelle | absent |
| 14 | **Confidentialité et trace** | droits par module, finalités, conservation, purge, journal | partiel |
| 15 | **Pilotage** | file « ce qui bloque et chez qui », délais par phase, sources, conformité | partiel |

Chaque module : `domain/recrutement/<module>` (pur, testé), un port, ses écrans, ses événements. Un module n'écrit jamais dans les données d'un autre : il passe par une commande. Tous dans `esm-rh-app` ; pas de nouveaux paquets tant qu'aucun second consommateur n'existe. Composition des écrans : extensions et `ui-kit`.

## 6. Pipeline et responsabilités (processus type, tout réglable)

| Phase | Gestionnaire RH | Service externe | Attendu en retour | Niveau par défaut |
| --- | --- | --- | --- | --- |
| Besoin | instruit, fait approuver | Budget / finances | disponibilité budgétaire | BLOCKING → offre |
| Offre | rédige, approuve | Communication : diffusion, suivi marketing | publiée (lien, dates), statistiques | publication BLOCKING → ouverture externe ; statistiques INFO |
| Candidature | recevabilité | Portail carrière / jobboards | candidature, pièces, consentement | INFO (entrée) |
| Candidature | — | Messagerie (courriel, SMS) | accusé de remise | INFO |
| Évaluation | convoque, note | Agenda | créneau confirmé | WARNING |
| Évaluation | exploite | Plateforme de tests | résultat | réglable |
| Évaluation | demande | Vérification diplômes / références | conforme ou non | WARNING → décision |
| Décision | anime la commission | Autorité décisionnaire | accord | BLOCKING → proposition |
| Proposition | émet | Signature électronique | signé / refusé | BLOCKING → embauche |
| Formalités | suit | Médecine du travail | **aptitude seulement**, jamais le dossier médical | BLOCKING légal → embauche |
| Formalités | constitue le dossier | Administration du travail (étranger) | autorisation d'emploi | BLOCKING légal → embauche |
| Formalités | demande | Bureau d'embauche (journaliers) | enregistrement | BLOCKING légal |
| Formalités | commande | Société d'intérim | agrément, affiliation, visa du contrat | BLOCKING |
| Embauche | déclenche | CNSS / CNAMGS | immatriculation | BLOCKING sur un jalon daté après embauche |
| Après | suit | Paie | prise en compte | WARNING |
| Après | suit | Comptes et accès (midPoint) | comptes créés | WARNING avant le 1er jour |
| Après | suit | Matériel, formation, accueil | fait | INFO / WARNING |

Le RH ne publie pas, ne fait pas de marketing, n'envoie pas lui-même les messages, ne tient pas le dossier médical : il **demande, attend ou non, et constate**.

## 7. Cas à couvrir par la configuration
CDI, CDD (terme précis ou incertain, saisonnier), journalier, mission d'intérim, temps partiel, intermittent, apprentissage, stage, professionnalisation ; concours ; vacataire et prestataire (hors contrat de travail) ; recrutement en nombre (une offre, plusieurs postes) ; désistement, offre refusée, réouverture, annulation, infructueux ; réembauche d'un ancien employé.

## 8. Lots

| Lot | Contenu | Terminé quand |
| --- | --- | --- |
| R0 | défauts du §1 et tests | une embauche affecte le poste et respecte les règles de contrat |
| R1 | socle Processus extrait de la mobilité, sans changer son comportement | tests de mobilité inchangés et verts |
| R2 | Besoins, Offres et Candidatures unifiées, voies, migration des données de démonstration | interne et externe sur le même tronc |
| R3 | Évaluation, Décision, Proposition | parcours complet jusqu'à l'accord signé |
| R4 | Échanges, Formalités, Conformité | file des blocages avec service responsable |
| R5 | Paramétrage avancé, confidentialité, pilotage | un processus créé sans code |

## 9. À confirmer
- Le recrutement de la **fonction publique** (concours, actes) doit-il entrer dès R2 ? Par défaut : le modèle le permet, le paquet de règles vient ensuite.
- Faire valider par un juriste le paquet « Gabon » avant de verrouiller une règle.

## Sources
- Code du travail, loi n°022/2021 : `https://www.droit-afrique.com/uploads/Gabon-Code-2021-travail.pdf` (lu jusqu'à l'art. 146)
- Loi n°025/2023 : `https://www.afapdp.org/wp-content/uploads/2023/12/Gabon-Loi-025-2023-du-12-juillet-2023-portant-modification-de-la-loi-001-2011-du-25-septembre-relative-a-la-protection-des-donnees-a-caractere-personnel.pdf`
- Quotas étrangers : `https://www.agenceecofin.com/gestion-publique/2906-119889-le-gabon-restreint-a-30-le-quota-de-main-d-uvre-etrangere`
