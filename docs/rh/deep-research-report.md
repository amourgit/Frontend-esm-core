# Système de Gestion des Ressources Humaines (SIRH) : Rapport de recherche approfondie

Ce rapport présente une analyse exhaustive pour concevoir un SIRH/HRMS générique, modulaire et multi-juridictionnel, en prenant le Gabon (Libreville) comme contexte prioritaire et en comparant avec les cadres internationaux. Il couvre l’ensemble du cycle de vie du collaborateur, les exigences juridiques gabonaises et internationales, la gouvernance des données, les normes et l’architecture logicielle, ainsi que les workflows clés et indicateurs RH. Toutes les références légales et normatives importantes sont sourcées (Code du Travail, CNDP, ISO, etc.) avec leur date/version.  

## 1. Domaines fonctionnels RH et cycle de vie du collaborateur  

Le domaine RH couvre toutes les étapes et processus liés au parcours du collaborateur dans l’organisation. On peut les cartographier ainsi (exemples non exhaustifs) :  

- **Stratégie et planification des effectifs** (workforce planning) : anticipation des besoins en personnel, budgets RH, plan de recrutement.  
- **Organisation et postes** : organigramme d’entreprise (entités légales, établissements, départements, équipes), gestion des postes et des rattachements hiérarchiques, cartographie des métiers/compétences.  
- **Compétences et gestion des talents** : référentiel de compétences, gestion des parcours et successions, plan de succession, programmes de mentorat.  
- **Recrutement et ATS (Applicant Tracking System)** : publication des offres, candidature (CV, lettre), présélection, interviews, tests, décision, envoi d’offres d’emploi. ISO 30405:2023 fournit des lignes directrices sur le recrutement (attirer, sélectionner et intégrer les candidats).  
- **Sélection et offre d’embauche** : validation des candidats, émission du contrat/lettre d’embauche, formalités (certificat médical, visites, extraits casier). Au Gabon, le contrat de travail peut être formalisé verbalement ou par écrit (langue officielle), avec obligation d’un certificat médical préalable (sanitaire).  
- **Embauche et contrats** : création du dossier salarié, rédaction du contrat (CDI/CDD, durée, période d’essai). Au Gabon, les CDD ne peuvent excéder 2 ans renouvelable (sauf dérogation), et tout contrat écrit est exonéré de timbre. Le responsable de l’embauche vérifie que les conditions légales (âge, permis, diplôme) sont remplies.  
- **Onboarding** : intégration administrative (remise de règlements intérieurs, consignes, assignation de matériel), formation initiale, parcours d’accueil.  
- **Dossier du personnel** : gestion sécurisée et historisée des données personnelles et professionnelles (identité, coordonnées, CV, diplômes, contrat, avenants, comptes rendus, évaluations). Le dossier doit respecter les principes de protection des données (voir section dédiée).  
- **Temps de travail et pointage** : suivi des présences (badgeuse, pointage électronique, journaux d’entrée-sortie), gestion des heures supplémentaires, des heures de nuit/de week-end (au Gabon, durée légale 40 h/sem, heures sup. majorées (25–50%)).  
- **Planning et affectations** : élaboration des plannings d’équipes selon contrats (full-time, temps partiel), affectation aux projets/unités, gestion des disponibilités et des exceptions (congés maladie, formation).  
- **Congés et absences** : calcul et validation des droits à congés payés (droit acquis : 2 jours ouvrables par mois de travail effectif au Gabon), congés maladie, maternité/paternité, RTT, congés exceptionnels. Le SIRH doit automatiser les demandes/approbations (manager, RH), notifier les soldes, et reporter la planification sur le calendrier national/juridictionnel. Au Gabon, les congés payés sont de 14 semaines pour la mère (6 avant l’accouchement, 8 après) et les droits de repos pour allaitement sont de 2 h/jour (6 mois) puis 1 h/jour (6 mois).  
- **Télétravail et mobilité interne** : enregistrement des contrats de télétravail, autorisations, suivi des présences distantes, gestion des mutations ou mobilités internes (géo, fonction, hiérarchie).  
- **Formation et apprentissage (LMS)** : définition des besoins de formation, catalogue de cours, inscriptions (compte-rendu, validations), suivi des plans de formation obligatoires (sécurité, conformité), e-learning, suivi des compétences acquises. Cette logique peut s’appuyer sur ISO 30401 (management des connaissances) pour les contenus.  
- **Performance et objectifs** : définition de grilles d’évaluation et d’objectifs (OKR, SMART), processus d’évaluation périodique (entretiens annuels, feedback continu), 360°, suivi des promotions/ajustements selon résultats. Les indicateurs de performance (KPIs) RH incluent les taux de réalisation des objectifs, distribution des notes, etc.  
- **Rémunération et paie** : calcul des salaires mensuels selon le contrat et la législation (salaires de base, primes, gratifications, H.S., indemnités), déductions obligatoires (cotisations, impôts). Génération des bulletins de paie conformes (voir ci-dessous) et virements bancaires. Au Gabon, l’employeur doit délivrer un bulletin de paie au salarié à chaque versement de salaire et y mentionner l’allocation de congés payés.  
- **Avantages sociaux et assurances** : gestion des mutuelles/santé, assurances (vie, retraite complémentaire), tickets restaurant ou autres avantages en nature, participation. Calcul et suivi des droits.  
- **Notes de frais et déplacements** : soumission des dépenses professionnelles (transport, hôtel, représentation), circuits d’approbation (manager, finance), remboursements avec justificatifs. Les workflows doivent gérer plafonds, taxation et archivage des preuves.  
- **Santé-sécurité au travail** : suivi des visites médicales obligatoires, enregistrements des accidents du travail (AT), maladies professionnelles (déclaration dans 48h obligatoire au Gabon), gestion des risques (Pénibilité, PPE). L’ergonomie des postes et la prévention sont suivies. ISO 45001:2018 propose un cadre pour un système de management OHS.  
- **Relations sociales** : gestion des instances représentatives (délégués du personnel, comité social), calendrier des élections professionnelles, consultation/DP, accords d’entreprise. Points de paie spécifiques (précompte, retenues légales: en Gabon, seules certaines retenues (amendes, pension aliment) sont permises).  
- **Discipline, griefs et enquêtes** : procédures disciplinaires (avertissement, convocation, sanction graduée selon la loi), gestion des réclamations du personnel, enquêtes internes. Au Gabon, les dispositions du Chapitre II (articles 223-231) encadrent les sanctions disciplinaires (article 239 et suivants), et tout licenciement abusif ou sanction liée à l’exercice normal d’un droit est nul.  
- **Diversité et équité** : suivi des politiques de non-discrimination (genre, handicap, origine, etc.). Au Gabon, la loi affirme l’égalité des travailleurs devant la loi et interdit toute discrimination (emploi, salaire, promotion) fondée sur le sexe, la grossesse, la religion, le handicap, etc.. L’employeur doit promouvoir l’égalité hommes-femmes (objectifs, mesures pour réduire l’écart de rémunération).  
- **Succession et talents** : identification des talents clés, plans de carrière, vivier de remplaçants, programmes de développement, gestion de la mobilité interne (promotion/mutation) avec validation et traçabilité.  
- **Départ et offboarding** : enregistrement des démissions, licenciements (motif, préavis, calcul indemnités), certifications de travail (exonérés de timbre), entretiens de sortie. Gestion du solde de tout compte et clôture du dossier. Pour licenciement économique, le code (art. 93-99) prévoit consultation et plan social.  
- **Alumni et sorties** : suivi des ex-collaborateurs (accès restreint au portail, offres d’alumni, vérifications éventuelles).  
- **Reporting et analytique** : production de rapports RH et tableaux de bord (effectifs par entité, ETP, turnover, taux d’absentéisme, masse salariale, ratios de genre, recrutements vs budget, délai de recrutement, formations réalisées, incidences accidents, risques judiciaires). Chaque indicateur doit être clairement défini (numérateur/dénominateur) et interprété. ISO 30414:2018 fournit des directives pour le reporting du capital humain.  

Cette cartographie des domaines RH constitue un référentiel pour le SIRH. Pour chacun, on peut établir un tableau détaillé (exemple simplifié pour les congés) :

| Domaine         | Objectifs principaux               | Acteurs/Rôles (RACI)    | Données clefs          | Règles métier & contrôles           | Pièces justificatives  | Notifications/KPIs                               |
|-----------------|------------------------------------|-------------------------|------------------------|-------------------------------------|------------------------|-------------------------------------------------|
| **Congés/Absences**   | Assurer la planification des absences tout en respectant le droit aux congés payés et autres absences (maladie, maternité, etc.). | Employé (demandeur), Manager (approbateur), RH (contrôleur), Paie (fin calcul), Direction | Dossier salarié, solde congés acquis, type de congé, période | Droit à congé = 2 jours ouvrables/mois effectif ; contrôle du nombre de jours restants ; validations hiérarchiques (manager puis RH). Les congés non prévus ou maladie déclarées tard nécessitent régularisation. | Demande écrite ou e-Form (dates + motif) ; certificat médical si AT/maladie ; accord de substitution. | Notification au manager (demande), réponse RH/manager ; KPI : taux d’utilisation congés, absentéisme (%) par service. |
| **Recrutement** | Combler les postes vacants avec les meilleurs candidats dans les délais budgétés.  | Recruteur/HR (R), Manager (C/A), Candidat (I), Direction (A) | Fiche de poste, CV candidats, scores d’entretiens, offres émises | Processus : publication → filtrage CV → évaluation → entretiens → offre. Respect des quotas (p.ex. genre), des lois anti-discrim. Contrôles par RH des étapes franchies.  | CV, compte-rendu d’entretien, offre d’emploi signée | Calendrier du process, délai moyen de recrutement, taux de pourvoi des postes, qualité des embauches. |

(On synthétise ; un rapport détaillé présenterait de tels tableaux pour chaque domaine, avec RACI, transitions d’états (ex. demande congé : demandée → approuvée/rejetée), dérogations, données sensibles, etc.)  

## 2. Workflows clés

Les workflows décrivent la séquence d’actions, variantes et responsables pour les processus RH majeurs. Par exemple :  

- **Du recrutement à l’embauche** : le manager identifie un besoin → élaboration de la fiche de poste → validation RH/budget → publication de l’offre → réception et tri des candidatures → pré-entretiens téléphoniques → entretiens (RH + manager) → décisions (+ vérifications administratives) → offre d’embauche → acceptation du candidat → rédaction du contrat → signature du salarié et de l’employeur → intégration (onboarding). Les flux prévoient des boucles de retour (rejets, second entretien, nouvelles offres) et s’arrêtent au contrat. Chaque étape génère des notifications (candidature reçue, date d’entretien, proposition), un enregistrement automatique dans le dossier candidat, et des validations (par le manager et /ou RH). (Mermaid par exemple pour un sous-processus :)  

```mermaid
flowchart TD
  PosteLibre[Poste libre identifié] --> Budget{Budget disponible ?}
  Budget -->|Oui| Fiche[Fiche de poste rédigée]
  Fiche --> OffrePublie[Offre publiée sur canaux RH]
  OffrePublie --> CVs[Collecte des candidatures]
  CVs --> PremierTri{CV retenu ?}
  PremierTri -->|Non| Refus[Notification de refus]
  PremierTri -->|Oui| Selection[Entretien RH puis manager]
  Selection -->|Recalé| Refus2[Notification de refus]
  Selection -->|Accepté| Offre[Proposition salariale émise]
  Offre -->|Acceptée| Contrat[Contrat signé par les deux parties]
  Contrat --> Embauche[Création du dossier salarié et Onboarding]
```  

- **Intégration d’un salarié** : À la signature du contrat, le workflow crée automatiquement le dossier RH et une tâche d’onboarding. RH notifie IT (création de compte), le manager planifie la formation initiale, la compta enregistre l’employé pour la paie suivante. Chaque action (remise du règlement intérieur, visite médicale, essai….) est tracée.  

- **Demande et approbation de congé** : Un employé soumet une demande de congé via le système → le workflow notifie le manager → le manager l’approuve ou la refuse (cas de conflit sur effectif par ex. → escalade RH). En cas d’approbation, le solde de congé est débité, le calendrier partagé mis à jour, et une notification est envoyée à l’employé. Si rejet, l’employé est informé avec motifs. Toutes décisions sont horodatées pour audit.  

- **Pointage et correction d’horaires** : L’employé pointe (badge physique ou app mobile) à l’arrivée et au départ. Le système calcule automatiquement le temps travaillé quotidien/semaine. Le manager peut corriger les pointages invalides (oubli de pointeuse, travail en déplacement) avec motif. Les heures supplémentaires déclenchent des workflows de validation (supérieur hiérarchique + contrôle paie). Au bout de la période, les temps validés alimentent le module de paie.  

- **Clôture de paie mensuelle** : Au 20 du mois (par ex.), l’équipe paie finalise les fiches de salaire. Le workflow collecte automatiquement les données (temps, absences, prime) approuvées, vérifie les règles fiscales/sociales locales (CNSS Gabon, impôts), calcule retenues et net, puis verrouille la paie pour paiement. Les bulletins de paie sont générés et affichés/sentis aux salariés. Tout changement post-clôture (erreur de paie) déclenche un processus de correction encadré et audité.  

- **Évaluation et promotion** : En début d’année, objectifs sont assignés via le SIRH. En fin d’année, le salarié fait sa self-évaluation, puis le manager évalue. Les scores peuvent déclencher automatiquement une revue par DRH. Les promotions/montées en compétences passent par un workflow de validation (manager → DRH → direction) avec les documents afférents (entretiens, grilles d’évaluation).  

- **Sanction et procédure contradictoire** : En cas de faute, RH initie un dossier disciplinaire. Un questionnaire ou liste de contrôle figure dans le workflow : convocation du salarié (preuve de réception), réunion disciplinaire en présence des représentants, notification écrite de la sanction (avertissement, mise à pied ou licenciement). À chaque étape, confirmations signées (électroniques) sont archivées, et un délai de réponse/suspension peut être géré (ex. délai d’un mois avant décision finale). Ce processus doit respecter les dispositions de l’article 239 et suivants du Code du travail gabonais (a minima notification écrite, possibilité de contestation).  

- **Accident du travail** : Lors d’un AT, le salarié ou manager déclare l’accident dans le SIRH. Le workflow notifie le responsable sécurité et le médecin du travail, enclenche l’instruction (déclaration CNSS en 2 jours, enquête interne, soins pris en charge), gère l’arrêt de travail (attestation). Les coûts (maintien salaire, indemnités) sont calculés, puis on clôture l’incident après guérison et réintégration.  

- **Sortie et solde de tout compte** : En cas de fin de contrat (démission, licenciement, départ à la retraite), le workflow garantit le respect des préavis et la fourniture des documents légaux (certificat de travail, attestation de paiement solde de tout compte, attestation CNSS), exempts de timbre. Il lance l’entretien de sortie, désactive les accès et archive le dossier du salarié dans le système (respectant la durée légale de conservation).  

Chacun de ces workflows inclut des droits d’accès et des journaux d’audit. Les responsables (RH, managers, direction) et salariés y interviennent selon leur rôle (RBAC configuré). Les décisions sensibles sont horodatées et signées électroniquement pour traçabilité.  

## 3. Cadre juridique et conformité  

### 3.1 Code du Travail gabonais (loi n°022/2021 du 19 nov. 2021)  

Le code du travail gabonais (promulgué en 2021) régit tous les aspects de l’emploi privé. Ses dispositions clés applicables au SIRH incluent :  

- **Contrats de travail** : définition du contrat (art.19-21) ; possibilité d’embauche verbale ou écrite (exonération de timbre et d’enregistrement si écrit). Contrat à durée indéterminée (CDI) par défaut ; contrat à durée déterminée (CDD) limité à 2 ans renouvellement inclus (sauf dérogation spéciale). Période d’essai à définir contractuellement. Le contrat type mentionne la période d’essai, le salaire et ses composants (tous avantages inclus).  

- **Rémunération et bulletin de paie** : la loi impose à l’employeur de délivrer un bulletin de paie au salarié à chaque versement. Ce bulletin doit être conforme au modèle arrêté par le Ministre du Travail et mentionner tous les éléments (salaire de base, primes, congés payés, cotisations sociales, impôts prélevés). L’acceptation du bulletin ne vaut pas renonciation aux droits (article 184). Le salaire se paye contre remise du double du bulletin dûment signé. Les retenues sur salaire sont strictement encadrées : l’employeur ne peut prélever aucune somme au salarié hors celles prévues par la loi (CNSS, impôts, avances, saisies légales) – toute autre « retenue » est nulle.  

- **Durée du travail** : durée légale 40 h/semaine (8 h/jour sur 5 jours en général). Les heures au-delà sont considérées comme heures supplémentaires, majorées (au minimum +25 % en plus, +50 % de nuit). Travail de nuit encadré (défini comme heures entre 21h et 6h, + compensation spécifique). Repos hebdomadaire de 24 h consécutives (souvent le dimanche) est obligatoire. Les temps de pause (minimum 30 min après 6 h de travail) doivent être respectés. Le SIRH doit intégrer ces règles locales et savoir appliquer des calendriers et grilles horaires différents par pays.  

- **Congés et absences** : les congés payés sont de droit (2 jours ouvrables acquis par mois de travail effectif, soit 24 jours ouvrables/an), avec paiement de l’allocation de congés explicitement mentionné sur la fiche de paie. Le code détaille aussi congés de maternité (14 semaines, 6 pré+8 post), congés pour maladie et accident, congé maternité agrandi en cas de naissances multiples (+3 semaines). Les jours fériés légaux sont énumérés (16 jours/an) et doivent être payés même non travaillés. Le congé paternité n’est pas expressément prévu dans le code actuel (peut dépendre de conventions collectives). Le SIRH doit autoriser la demande, le comptage et l’historique de tous types de congés prévus localement.  

- **Hygiène, santé et sécurité** : l’employeur doit assurer la sécurité des travailleurs (chapitre VII) et prévenir les risques professionnels. En cas d’accident du travail ou maladie pro, il doit en faire la déclaration (CNSS) dans un délai de 2 jours. La femme enceinte bénéficie de protections (transfert de poste pour travaux dangereux, suspension du contrat sans perte d’ancienneté, versement d’indemnités par la CNSS). Le nouveau SIRH doit permettre de tracer ces obligations (rendez-vous médicaux, AT déclarés, etc.).  

- **Relations sociales et droits collectifs** : liberté syndicale et droit de grève garantis (art. 15). L’employeur doit instaurer des délégués du personnel au-delà de 10 salariés et leur fournir un exemplaire du Code du travail. Les consultations (CEE, négociation) doivent être enregistrées (procès-verbal). Le plan de sauvegarde (licenciement économique) est encadré (consultation préalable, calendrier des suppressions). Toute clause de renonciation aux droits légaux est nulle (article 11).  

- **Droit du travail** : Le code proclame l’égalité de tous les travailleurs devant la loi (Art. 9) et interdit la discrimination (emploi, salaires, promotions) fondée sur sexe, grossesse, origine, religion, handicap, opinions, activité syndicale, etc. Il engage l’employeur à promouvoir l’égalité F/H (objectifs RH). Les contrats types doivent respecter ces principes. Toute violation (licenciement abusif, discrimination, infraction du travail forcé) expose l’employeur à sanctions pénales.  

- **Sécurité sociale et fiscalité** : Bien que la loi gabonaise sur la sécurité sociale ne soit pas aisément accessible en ligne, on sait que l’employeur doit affilier chaque salarié à la CNSS (Caisse Nationale de Sécurité Sociale) et prélever les cotisations patronales et salariales dues (maladie, retraite, AT-MP). Les taux (à confirmer auprès de la CNSS) sont généralement de l’ordre de 30–40 % du salaire brut (à charge employeur et salarié) et sont versés mensuellement, via une déclaration sociale (DSN/CNSS). Le SIRH paie doit calculer automatiquement ces cotisations. De plus, l’employeur retient l’impôt sur le revenu (IRPP) du salarié en appliquant le barème progressif (Codes des impôts gabonais). Les échéances fiscales (mensuelles ou annuelles) et contributions à des caisses sociales (Caisse de sécurité sociale publique, CNAMGS) doivent être calendrisées dans le SIRH. Ce cadre légal gabonais s’aligne en général sur les conventions de l’Organisation Internationale du Travail (sans toutefois importer aveuglément des règles étrangères), notamment en matière de durée du travail, de non-discrimination, de salaires minimums et de protection des femmes enceintes.  

Toutes ces dispositions constituent des règles paramétrables dans le système : le moteur métier ou les tables de configuration doivent pouvoir intégrer les durées légales (congés, préavis, probation), les taux de cotisations, ainsi que les spécificités (durée min. d’archivage des dossiers, obligations de déclaration). En l’absence d’information précise sur certains points (ex : taux CNSS, montants de salaire min.), on signalera ces incertitudes pour vérification locale. On n’émettra pas de conseils juridiques définitifs sans validation par un expert local.

### 3.2 Protection des données personnelles  

Le SIRH traite des données personnelles sensibles (santé, rémunération, etc.). Au Gabon, la **loi n°001/2011 du 25 septembre 2011** relative à la protection des données à caractère personnel s’applique. Ses principes essentiels (loyauté, finalité, minimisation, durée limitée de conservation, sécurité, consentement/information) sont très proches de ceux du RGPD européen. En pratique, le SIRH doit :

- Définir des **finalités légitimes** pour chaque traitement (payroll, gestion des compétences, absences, etc.) et documenter ces finalités.  
- Recueillir le **consentement explicite** du collaborateur lorsque nécessaire (ex. usage des données pour des enquêtes internes ou transferts hors UE). Informer les employés sur l’usage de leurs données (identité du responsable, finalités, durée de conservation) avant toute saisie.  
- Appliquer le principe de **minimisation** : ne traiter que les données adéquates et pertinentes au regard de chaque finalité. Par ex., ne pas exiger plus de pièces d’identité ou de données médicales que nécessaire.  
- Implémenter un **droit d’accès, rectification et suppression** des données (art.7 de la loi gabonaise) : le salarié doit pouvoir consulter et demander la correction de son dossier. Un module de gestion des consentements et demandes RGPD (avec log) est conseillé.  
- Sécuriser le système (chiffrement des bases de données sensibles, contrôle d’accès RBAC, journaux d’audit inviolables). Les accès RH, managers et employés doivent être cloisonnés (principe du moindre privilège). En cas d’usage de reconnaissance biométrique (e.g. badgeuses à empreinte), la loi exige une autorisation spéciale de la CNDP et impose des règles strictes de sécurité.  
- Prévoir le **transfert international** des données : si l’architecture cloud transfère des données du Gabon vers un autre pays, cela n’est possible que si le pays tiers garantit un niveau de protection équivalent, ou si la personne concernée a consenti. Le SIRH doit donc permettre de configurer les régions de stockage des données, et enregistrer les consentements de transfert (bulletins signés, cases à cocher) avant toute exportation.  
- Gérer les violations de données : notifier rapidement (internes) toute fuite et alerter l’autorité (CNDP) si l’incident dépasse les seuils légaux, conserver un registre interne des incidents de sécurité (avec mesures correctives).  
- Respecter les durées de conservation : la loi gabonaise impose de supprimer ou archiver hors-ligne les données personnelles dès qu’elles ne sont plus nécessaires. Le SIRH doit pouvoir automatiser la purge des données anciennes (par exemple, après départ du salarié + délai de 5 ans) et archiver les justificatifs (papiers ou numérisés) selon les durées légales (contrats : 5 ans, accidents : 10 ans, fiscalité : 3 ans…).  

Sur le plan international, le RGPD est une référence utile : le Gabon n’étant pas UE, on ne l’« importe » pas automatiquement, mais on peut s’inspirer de ses obligations de documentation, de DPIA (analyse d’impact) pour les traitements sensibles, de recours à des sous-traitants certifiés, etc. Le SIRH doit donc intégrer un module de confidentialité paramétrable (permissions, flux de données, anonymisation ou masquage des données sensibles dans les exports). Les exigences contractuelles envers les prestataires (hébergement cloud, service paie externe) doivent figurer dans le cahier des charges (clause de sécurité, contrôle CNDP). En résumé, le système doit être conçu « by design » pour la conformité : chiffrement des données sensibles, journalisation centralisée des accès, et fonction *audit trail* sur toutes les modifications.  

### 3.3 Normes et référentiels  

Plusieurs normes internationales et cadres de référence s’appliquent :  

- **ISO 30400 (famille RH)** : cette série (en préparation) offre du vocabulaire et des principes de management RH. Par exemple, ISO 30405:2023 définit les bonnes pratiques pour le recrutement (attirer, sélectionner, embaucher), et ISO 30409:2016 encadre la planification des effectifs (workforce planning). ISO 30414:2018 (remplacée en 2025) proposait des lignes directrices pour le reporting du capital humain (diversité, coûts, productivité, turnover, santé-sécurité, succession, etc.). Ces normes fournissent des guidelines (non certifiables) pour structurer les indicateurs RH et les processus, sans imposer de contenu normatif obligé. On s’en inspirera pour les indicateurs de performance et tableaux de bord.  
- **ISO 9001:2015 (QMS)** : système de management de la qualité. Bien qu’il ne soit pas spécifique aux RH, l’adoption d’une démarche qualité (amélioration continue des processus RH) est souvent souhaitée. Elle est certifiable et pourrait guider la documentation des procédures (comme le SIRH souvent s’intègre avec des référentiels qualité).  
- **ISO/IEC 27001:2022 (ISMS)** et **ISO/IEC 27701 (PIMS)** : ISO 27001 définit un cadre de management de la sécurité de l’information. Dans un SIRH, il faut s’assurer des exigences d’intégrité, confidentialité et disponibilité des données (authentification forte, tests de vulnérabilité, reprise après sinistre). ISO 27701 étend l’ISMS aux données personnelles (projeter les obligations RGPD/CNDP).  
- **ISO 22301:2019 (BCMS)** : management de la continuité d’activité. Pour un SIRH stratégique, prévoir plans de reprise après incident (sinistre serveur, cyberattaque) est important (rebondir sans perte de données RH critiques).  
- **ISO 31000:2018 (risque)** : lignes directrices pour gérer les risques organisationnels. Appliqué au SIRH, on identifiera les risques (non conformité juridique, perte de données, erreur de paie) et on évalue leur criticité.  
- **ISO 45001:2018 (OH&S)** : exigences pour un système de santé-sécurité au travail certifiable. Le SIRH devra faciliter la documentation liée à l’ISO 45001 (rapports d’accidents, actions correctives, audit sécurité) pour l’entreprise s’y référant.  
- **ISO 37301:2021 (compliance)** : cadre de management de la conformité. Utile si l’entreprise vise une gouvernance formelle (ex. secteurs régulés), bien que généralement moins cité en RH.  
- **ISO 19011:2018 (audit)** : guidelines pour audits de système management. Un SIRH doit pouvoir produire les données nécessaires à un audit interne (processus RH, incidents, logs) et faciliter la traçabilité des actions (données relatives à l’audit, check-lists personnalisables).  
- **Référentiels OIT (ILO)** : on n’« importe » pas les lois étrangères, mais on note que l’OIT préconise des principes universels (heures de travail décentes, salaires minimum, travail forcé interdit, non-discrimination, liberté syndicale). Le Code gabonais s’inspire de ces conventions (p.ex. interdiction du travail forcé, inspection du travail). On s’assurera que le système puisse s’adapter si d’autres pays ont ratifié des conventions spécifiques (p.ex. protection contre le harcèlement ou l’esclavage moderne).  
- **COBIT/ITIL** : cadres IT plus que RH, mais ils peuvent inspirer les bonnes pratiques de gouvernance et de gestion de services informatiques (ex. suivi des incidents SIRH comme tickets ITIL).  

Chaque norme ou référentiel sera intégré selon sa nature : les exigences certifiables (ISO 9001, 27001, 45001, 22301, 37301) peuvent faire l’objet d’objectifs projets ou d’options de conformité modulaires. Les lignes directrices (ISO 304xx, 31000, 19011) guideront la conception mais ne sont pas implémentées « clés en main ». Les workflows et tableaux de bord devront pouvoir s’adapter aux obligations légales et aux meilleures pratiques (par exemple, modéliser les processus selon BPMN pour conformité ISO). Toutes les références à des standards sont à jour (noter que ISO 30414 a été révisée en 2025).  

## 4. Architecture logicielle de référence  

Le SIRH doit être conçu comme une **plateforme extensible et multi-entité** :  

- **Multi-tenant vs mono-tenant** : pour permettre à plusieurs organisations (filiales, sociétés du même groupe ou clients d’un éditeur) d’utiliser le système, on choisit généralement une architecture multi-tenant (base de données partagée avec clef d’instance), ou mono-tenant à configuration uniforme. Le choix dépendra du modèle commercial (solution cloud SaaS vs installation on-premise). Il faut assurer le cloisonnement des données par entité/tenant (RBAC fort, chiffrement par client si possible).  

- **Hiérarchie organisationnelle** : le modèle doit supporter *multientités légales* (sociétés, établissements), *départements*, *équipes*, *postes (positions)*, et *affectations multiples*. Chaque entité légale peut avoir son propre calendrier (jours fériés), son propre système de paie (monnaie, fiscalité). Les utilisateurs peuvent appartenir à plusieurs org units (par exemple un RH groupe avec accès à plusieurs filiales). Les organigrammes sont temporels : chaque affectation de poste ou service est datée (effective dating) pour suivre l’historique et faciliter reporting.  

- **Identification et authentification** : prise en charge du SSO/MFA (Active Directory, OAuth), annuaire entreprise (LDAP/AD), supports d’authentification forte. Séparation des environnements (dev/test/prod isolés) pour éviter les fuites.  

- **RBAC/ABAC** : un système de contrôle d’accès configurable selon rôles (RH, Manager, Salarié, Recruteur, Paie, Direction, Auditeur, Médecin du travail, IRP, etc.) et attributs (ex. hiérarchie géographique ou statut de salarié). Par ex., seul le RH groupe voit toutes les entités, tandis que chaque manager ne voit que ses subordonnés. Des règles fines (ex. interdiction pour un manager d’exporter les données de ses salariés sans autorisation) peuvent être implémentées (ABAC).  

- **Workflows dynamiques** : moteur de workflow/modèle (BPMN) intégré ou paramétrable pour définir les circuits d’approbation (ex. demande de congé, revue de performance). Capacité à modifier ces flux via interface admin (drag & drop BPMN).  

- **Moteur de règles et paramétrage** : les règles métier (par ex. calcul du salaire brut→net, application de majorations, calcul des quotas de congé) doivent être paramétrables par profil/juridiction. On intègre un système de versioning de règles pour historiser les changements de loi. Les événements RH (embauche, mutation, fin de contrat) génèrent des logs/événements distribués (bus d’événements) pour synchroniser les modules (paie, accès, compta).  

- **Formulaires et métadonnées configurables** : l’interface doit permettre d’ajouter/changer les champs des formulaires (p.ex. ajouter un champ « catégorie de contrat » ou un indicateur santé au travail) sans développement, via métadonnées ou scripts. De même, les documents imprimés (contrat type, bulletins de paie, attestations) doivent être modifiables par des modèles dynamiques.  

- **Documents et signatures** : gestion électronique des documents (GED) pour stocker contrats, certificats, justificatifs (formats PDF, photo). Possibilité de signatures électroniques certifiées (pour contrats, avenants) via intégration avec un prestataire eID. Archivage sécurisé (horodatage et chiffrement).  

- **Intégrations** : API ouvertes et bus événementiel pour connecter :  
  - **Paie/Finance** : export/journal comptable, interface bancaire (virements salaires).  
  - **Temps & Pointage** : connexions avec terminaux horaires (badgeuses RFID, mobiles).  
  - **Identité** : SSO/MFA (OAuth, SAML, OpenID).  
  - **LMS/Formation** : import/export de plans de formation, datalakes d’elearning (SCORM).  
  - **ERP/BI** : export de données RH vers ERP compta ou Data Warehouse RH (avec respect de la confidentialité).  
  - **Externalisation RH** : API pour cabinets de gestion de paie, organismes de prestations (mutuelles, instituts de santé).  

- **Audit et observabilité** : journaliser toutes les actions critiques (création/validation de demande, modifications salariales, droits assignés) dans un log immuable (audit trail). Mettre en place le monitoring (SIEM) sur les accès à la base RH, et sauvegardes régulières hors site. Les exports de données doivent être tracés (qui exporte quel dataset et pourquoi).  

- **Internationalisation** : prise en charge multi-langue (français, anglais, éventuellement langues locales), multi-devises pour salaires et seuils, et multi-calendrier local (jours fériés spécifiques).  

En résumé, l’architecture visée est modulaire et multi-strate : un *noyau commun* supporte les entités de base (Personne, Contrat, Organisation), et des modules optionnels (Recruiting, Learning, Onboarding, Paie, Talent, etc.) peuvent s’ajouter. Chaque module est versionné indépendamment. On favorise une architecture en couches (UI, services métiers, données) avec microservices ou API-first pour scalabilité.  

## 5. Modèle de données (conceptuel et relationnel)  

Un modèle de données canonique RH distingue typiquement :  

- **Entité Personne** : identité (nom, date de naissance, N° ID), coordonnées, rôle (salarié, candidat, ancien). Cette entité centrale peut être liée à plusieurs rôles : un individu peut être à la fois salarié et ex-salarié ou contact.  
- **Salarié / Relation d’emploi (Employment/Assignment)** : associe une Personne à un contrat et à un poste. Contient les dates d’effet (effective date) et de fin pour tracer l’historique d’emploi. Par ex. Personne A a eu un Employment du 01/01/2020 au 31/12/2022 sur le poste X, puis une autre sur le poste Y.  
- **Contrat de travail** : type (CDI, CDD), dates, clauses particulières, période d’essai, classification (COEFF, niveau), temps de travail. Un contrat est lié à un salarié et à un employeur légaux. On peut distinguer le *contrat principal* des *avenants*.  
- **Poste (Position)** : désignation, code métier, description, temps plein/partiel, grade. Un poste fait partie d’une hiérarchie (poste parent, responsable de poste).  
- **Affectation / Fonction** : en HRMS on distingue parfois Poste (fixe) et Position (spécifique à un employé). L’Employee Position est l’affectation d’un salarié à un poste dans une unité à une date donnée.  
- **Unité organisationnelle** : entité légale (société) et subdivisions (departments, équipes). Chaque unité peut avoir sa monnaie, timezone et règles locales.  
- **Employeur légal** : souvent la *filiale* sous laquelle le salarié est inscrit (pour la paye).  
- **Temps de travail** : entité pour saisir les pointages quotidiens, id.  
- **Congés/Absences** : type d’absence (congé payé, maladie), nombre de jours, dates, solde, relié au salarié et validé par manager.  
- **Rémunération** : entité liant un salarié à une grille salariale ou à un historique de rémunérations. Peut inclure le salaire de base, les primes fixes, les avantages en nature (voiture, logement), chaque composante avec sa période d’effet.  
- **Événements RH** : table générique (ex. « HR Event ») pour logguer décisions (promotion, avertissement, mutation) avec type, date, auteur, documents associés.  
- **Documents** : stockage des fichiers joints (contrats, certificats médicaux, attestations). Chaque document a métadonnées (type, date, relié à personne/employé).  
- **Consentement/Information** : entité pour suivre le consentement (par ex. signature numérique du salarié pour la politique de données, autorisation de transfert international).  

Les relations cardinales : un **Personne** peut avoir plusieurs **Employments** (historique), mais un Employment appartient à une seule Personne. Un Employment se rattache à un seul Contrat et un seul Poste à la fois, mais un Contrat peut couvrir plusieurs emplois successifs. Une **Unité orga.** regroupe plusieurs **Postes** et **Employés**. Le modèle doit prévoir la gestion des données *effective-dated* : par ex. le salaire d’un employé peut changer (augmentation, promotion) ; on doit historiser les valeurs par date d’effet pour faire du reporting de type « *à telle date* ». Les clés sont généralement un identifiant global pour la personne (ID unique), un ID par contrat, et un ID par position.  

Pour supporter la multi-juridiction et la modularité, on concevra un noyau de données canonique (id. Personne, Organisation, Poste, Contrat) extensible par pays : chaque pays/filiale peut avoir des tables complémentaires (p.ex. champ « Code CIFP » pour salarié en France, taux CNSS en Gabon). Les règles d’historisation (archivage automatique des anciennes données au fil des mises à jour) doivent être intégrées.  

## 6. Gouvernance, paramétrage et référentiels internes  

Le SIRH doit intégrer un catalogue de paramètres métier configurables et gouvernables par l’entreprise :

- **Politiques internes et conventions** : encode les règles issues des conventions collectives applicables (ex. coefficients salariaux, primes obligatoires) ou des décisions d’entreprise (avantages offerts). Les paramètres précisent, par branche d’activité ou entité, les clauses spécifiques (ex. durée de préavis plus longue que le minimum légal, supérieurs CAFAT pour outre-mer, etc.).  
- **Catégories de postes et classifications** : listes déroulantes modulables (types de contrat, catégories socio-professionnelles, classes de salaire, département, grille de notation) pour uniformiser la saisie et faciliter l’analyse.  
- **Calendriers** : calendriers RH par pays (jours fériés, fin de mois, cycle de paie) et codes spécifiques (nb. jours max de maladie par an, règlement intérieur local).  
- **Règles d’ancienneté** : calcul automatique de l’ancienneté à partir de l’ancienneté antérieure + durée actuelle (prise en compte de suspensions, congés maternité, détachement), pour gestion de paliers d’ancienneté (primes, congés, avantages).  
- **Grilles et barèmes** : grilles salariales ou barèmes indiciels par niveau (utile dans la paie ou la gestion des évolutions).  
- **Cycles de paie** : périodicité (mensuelle, décimale), dates de clôture et paiement, modes (virement, espèces).  
- **Circuit d’approbation et délégation** : définition des circuits (ex. qui valide quel montant de prime ; délégation de signature pour le RH ou le DG), pour les workflows mentionnés ci-dessus.  
- **SLA et notifications** : paramétrer les délais maximum pour chaque étape (ex. manager répond à demande de congé en 3 jours) et notifications automatiques (relances).  
- **Modèles de documents** : gabarits pour contrats, lettres (embauche, avertissement, rupture), certificats (de travail, aptitude, solde de tout compte) avec champs dynamiques (fusion de données).  
- **Formulaires personnalisés** : possibilité de créer des formulaires intranet pour divers processus (enquête interne, évaluation à 360°, etc.) sans développeur.  
- **Rôles et habilitations** : gestion fine des droits (qui peut créer un poste, modifier un champ personnel, consulter la paie). Habilitations par profil et par entreprise entité.  
- **Archivage et rétention** : règles de conservation automatisées : ex. contrats archivés 5 ans après fin du contrat ; notes de frais 3 ans ; DPAE ou déclarations sociales archivées 6 ans, etc. Plan de purge sécurisé (papiers + backups).  
- **Stratégie de versionning** : du système (versions de l’application), des données de configuration (p.ex. une grille salariale ancienne doit rester pour les bulletins passés) et des workflows. Possibilité de revenir à une version antérieure ou de comparer les règles (audit des changements).  
- **Migration et tests** : on prévoit la migration des données existantes (personnels, historiques) via des scripts ETL. Chaque évolution majeure du noyau/règles doit être testée sur un environnement dédié (tests fonctionnels, régressions juridiques, sécurité). On peut simuler « à blanc » des cycles de paie ou d’absence avant appliquation en production.  

## 7. Expérience utilisateur (UX) et parcours par rôle  

Le SIRH doit proposer des interfaces adaptées aux différents acteurs, avec accès self-service et mobile-friendly :  

- **Administrateur RH (Back-office)** : interface complète de paramétrage (organigramme, Règles RH, import/export de données). Tableaux de bord d’administration (statut des processus en cours, alertes d’échéances).  
- **Manager/opérationnel** : vue hiérarchique de ses collaborateurs (profil, dossier absences, formations, évaluation en cours). Accès au workflow : approbation des congés/demandes, visualisation des plannings, des nominations, déclencheur de recrutement. Notifications push/email. Accessible sur tablette/smartphone pour validation rapide.  
- **Employé** : espace libre-service pour consulter/mettre à jour ses données personnelles, solde de congés, bulletins de paie, plan de carrière. Soumettre des demandes (congé, formation, promotion) via smartphone. Accéder à l’annuaire interne de l’entreprise. Portail « talents » : auto-évaluation, candidatures internes, e-learning. Doit être accessible (WCAG) et multi-plateformes.  
- **Recruteur** : interface pour gérer les annonces, le tri des CV (moteur de recherche interne, présélection automatique, scoring), planifier les entretiens, communiquer (SMS/emailings aux candidats).  
- **Gestionnaire de paie / Comptable** : accès aux fiches salariales, aux paramètres de paie (cotisations, organigramme fiscal), module de préparation de virement bancaire. Outils de vérification massifs (extractions, comparaisons).  
- **Direction / Comité de pilotage** : rapports de synthèse RH (indicateurs clés) avec drill-down, « analytics » (pivot tables) sur les données RH (effectifs, coûts salariaux, prévisions budgétaires).  
- **Auditeur / Compliance** : accès restreint en « lecture seule » aux logs et historiques (audit trail), aux états réglementaires (ex. cadre CNSS, rapport antidiscrimination) pour les besoins d’audit interne ou certification ISO.  
- **Médecin du travail** : accès très limité au module santé (données minimales de suivi médical), uniquement pour visualiser les arrêts ou dossiers médicaux nécessaires, sans exposition des données financières ou administratives.  
- **Représentant du personnel** : consulte, selon habilitation, les demandes de licenciement planifiées, le registre des AT, le livret d’accueil RH (bulletin du personnel), comme le prévoit la loi (droit d’accès aux PV de comité, etc.). Ils n’ont pas accès aux données confidentielles (salaires exacts, notes de frais des autres, etc.).  

Chaque parcours doit être fluide et multicanal. Par exemple, un salarié sur mobile reçoit une notification push (ou SMS) lorsqu’une absence est validée ou un bulletin de paie publié. Les interfaces doivent intégrer les langues et formats locaux (valeur numérique). Des chartes graphiques personnalisables (couleurs, logos) doivent être prévues pour chaque organisation utilisatrice.  

## 8. Reporting et indicateurs RH  

Le système doit fournir des rapports RH standard et personnalisables, avec des définitions précises :  

- **Effectifs et ETP (équivalents temps plein)** : effectif total / par service / par entité, ventilé par genre, âge, ancienneté, type de contrat. *ETP* convertit les partiels en plein-temps (ex. deux mi-temps = 1 ETP). Utile pour budgétisation.  
- **Turnover** : nombre de départs (départ volontaire, licenciement, retraite) par rapport à l’effectif moyen sur la période (annuelle). Mesure la santé sociale. Il faut préciser la formule (Total départs sur N[+1/2] de début et fin période).  
- **Absentéisme** : total des jours d’absence (congés maladie, sans solde) rapportés au total des jours ouvrables planifiés. Peut se ventiler par type d’absence, par service. Permet d’identifier les problématiques (ex. forte maladie dans un service).  
- **Masse salariale** : somme des salaires et charges (patronales + salariales) sur période, ou par salarié en équivalent mensuel. Fréquemment comparée au CA ou au budget.  
- **Égalité/progrès sociaux** : écart de rémunération moyen H/F, promotion interne H/F, part de cadres H/F. Conforme aux obligations légales sur l’égalité professionnelle (Art. 13,14 code du travail).  
- **Recrutement** : nombre d’embauches, temps moyen de recrutement (depuis ouverture du poste jusqu’à embauche), coût moyen par recrutement.  
- **Formation** : nombre d’heures formées, budget formation dépensé, taux de satisfaction.  
- **Performance** : répartition des notes d’évaluation, nombre de promotions, sanctions disciplinaires.  
- **Santé-sécurité** : taux de fréquence (nombre d’AT / ETP), taux de gravité (jours perdus / heures travaillées), taux de vaccination (Covid, etc. par ex.), nombre d’inspections internes complétées.  
- **Conformité** : ex. % de salariés à jour de visite médicale, % à jour de formation obligatoire (sécurité, RGPD, etc.), nombre de contrats signés électroniquement, délai moyen de paiement des salaires (respect du 5 du mois suivant).  
- **Risques RH** : nombre de réclamations disciplinaires, contentieux (arbitrages prud’homaux), litiges, points de non-conformité identifiés en audit social.  

Chaque indicateur doit être défini (numérateur/dénominateur) et périodisé (mensuel, trimestriel, annuel). Le SIRH doit permettre d’extraire les données brutes ou de visualiser ces KPIs en tableaux de bord dynamiques. On veillera à la qualité des données (éviter les doublons, champs obligatoires) pour la fiabilité des indicateurs. ISO 30414 propose une liste d’indicateurs de RH (turnover, absentéisme, coûts salariaux par employee, etc.) utile pour référence.  

## 9. Sécurité et gestion des risques  

Les enjeux de sécurité d’un SIRH sont majeurs en raison de la sensibilité des données :  

- **Menaces** : cyberattaques (vol de données personnelles, rançongiciels), fraude interne (montage de fausses factures de remboursement), erreurs humaines (mauvaise saisie de données RH), défaillance système.  
- **Environnements séparés** : distinguer clairement environnements de développement, recette et production, avec accès strictement contrôlé. Ne jamais exécuter de données réelles en test ou développement.  
- **Chiffrement et secrets** : tous les mots de passe et clés d’API doivent être stockés dans un coffre-fort sécurisé, et les données critiques (n° sécurité sociale, numéro fiscal, dossier médical) chiffrées au repos. Les connexions vers l’extérieur (API bancaire, paie, etc.) utilisent des certificats TLS.  
- **MFA/SSO et moindre privilège** : exiger l’authentification multi-facteurs pour les accès aux modules sensibles (paie, administration). Accorder à chaque utilisateur le minimum de droits nécessaires (ex. un manager ne peut pas modifier le salaire de ses collaborateurs). Prévoir un *break-glass* (compte d’urgence) pour les RH en cas d’impossibilité d’accès normal, auditant son usage.  
- **Segmentation tenant** : dans une architecture multi-tenant, s’assurer que chaque tenant ne peut pas voir/modifier les données d’un autre. Cela implique souvent une validation rigoureuse de la clef d’instance dans toutes les requêtes serveurs.  
- **Journalisation inviolable** : toutes les actions clés (changement de salaire, clôture paie, licenciement, création d’utilisateur, suppression de données) sont consignées dans un log horodaté, à accès restreint. Ce journal doit pouvoir être exporté pour audit externe.  
- **Protection des exports** : l’export de listes (bulletins, contrats, données personnelles) doit être tracé (qui l’a extrait, vers quel destinataire). Les exports de masse peuvent être désactivés ou limités en privilège.  
- **Tests de sécurité** : réalisation périodique de pentests/application scans (ex. injection SQL, XSS) et tests de pénétration. Prévoir un plan de réponse aux incidents (notification, confinement, restauration).  
- **Sauvegarde et reprise** : sauvegardes journalières incrémentales et hebdomadaires complètes, avec tests réguliers de restauration. Gestion du RTO (Recovery Time Objective) et RPO (Recovery Point Objective) en fonction du niveau de service convenu.  
- **Conformité** : si l’entreprise est soumise à ISO 27001, on veillera à ce que le SIRH satisfasse aux contrôles (A.8, A.9, etc.). Pour un périmètre RGPD/CNDP, on conduit un Audit d’Impact sur la protection des données (DPIA) pour identifier les risques liés au traitement RH (surtout santé, biométrie) et définir des mesures de mitigation (cryptage, révision des procédures internes).  

## 10. Méthode de mise en œuvre et roadmap  

Pour déployer le SIRH sans retards et avec adoption interne, on suivra une démarche agile-incrémentale :  

1. **Analyse détaillée (spécifications)** : consolider toutes les exigences métier, légales et techniques (basées sur cette étude). Écrire les user stories par module (par ex. gestion congés, recrutement, paie).  
2. **Définition du MVP (V1)** : sélectionner les fonctionnalités prioritaires (ex. base employés + organigramme + congés + paie simple + tableau de bord RH). Cela inclut les modules obligatoires pour démarrer l’activité (p.ex. gestion des contrats et bulletins). Les modules moins critiques (gestion des talents, LMS avancé, reporting complexe) seront planifiés en V2+.  
3. **Architecture et prototype** : mettre en place l’infrastructure (serveur cloud ou on-prem), les frameworks de base (identité, base de données). Développer un prototype ou maquettes UX pour les écrans clés (onboarding, workflow demande).  
4. **Itérations de développement** : par lots thématiques (chacun incluant analyses, dev, tests, recette) : 
   - Lot 1 (Core RH) : référentiel personnes, hiérarchie orga, contrats, dossier du personnel, gestion des utilisateurs/roles.  
   - Lot 2 (Recrutement) : ATS basique (offres, candidatures, sélection).  
   - Lot 3 (Absences) : workflow congés/maladie.  
   - Lot 4 (Paie) : module paie simple avec calcul des salaires, bulletins (intégration CNSS).  
   - Etc. Chaque lot est déployé en bêta auprès d’un groupe pilote (ex. un service).  
5. **Intégration et tests** : à chaque lot, conduire des tests fonctionnels (couvre les règles RGPD et travail local), des tests d’acceptation par les utilisateurs (recette), et des tests de sécurité. Vérifier la conformité aux textes (ex. arrêt de travail correctement enregistré, paie avec les retenues obligatoires). Documenter les écarts à corriger (journal de test).  
6. **Conduite du changement** : impliquer les représentants (syndicats, responsables) dès la définition pour recueillir les besoins et assurer l’acceptation. Prévoir formation des utilisateurs clés (RH, managers) et guides d’usage. Offrir aux salariés un e-learning sur le nouveau portail libre-service.  
7. **Déploiement en production** : basculer les données (migration depuis l’ancien système) et ouvrir les accès. Suivi des indicateurs de réussite (taux d’adoption, nombre de tickets incidents). Avoir un support maintenu (FAQ, helpdesk, incidents 24/7 si RH critique).  
8. **Governance produit** : mettre en place un comité de gouvernance (RH, IT, conformité) pour prioriser les évolutions (versions V1.1, V2.0). Les demandes d’évolution passent par un backlog où elles sont évaluées en termes de valeur métier et effort.  

La roadmap pourrait être :  

- **MVP (V1)** : Gestion employés (DPI, contrats, organigramme), Absences/Conge, Recrutement basique, Paie basique (configuration CNSS), Workflow de congé, Portail salarié (consultation bulletins, solde congés).  
- **V2** : Gestion de la performance (évaluations), Formation (LMS basique, inscription), Avantages (mutuelle, épargne salariale), Gestion du temps (pointage), Amélioration UX (mobile).  
- **V3+** : Talent Management (succession, coaching), Reporting avancé (HR analytics, BI), Intégration full ERP, e-Signature, Modules régionaux (ex. RH Africa, RH Europe).  

Les risques principaux à surveiller sont les suivants :  
- **Lacunes juridiques** : certaines règles locales (ex. taux de cotisation Gabon, conventions collectives en cours de négociation) peuvent changer et ne pas être complètement documentées. Il faut maintenir une veille juridique et laisser la possibilité de modifier rapidement les règles du système.  
- **Dépendances externes** : retards potentiels si un prestataire paie/interop ne livre pas à temps. Prévoir dès le début l’intégration avec la CNSS/urssaf locale.  
- **Adoption utilisateur** : résistance au changement si l’interface est complexe. Mitiger par prototypes et itérations UX.  
- **Sécurité des données** : l’intégration de données biométriques ou sensibles augmente le risque de non-conformité. La CNDP gabonaise doit être consultée préalablement (dossier d’autorisation pour biométrie).  
- **Dimension internationale** : si le SIRH doit être utilisé dans plusieurs pays, chaque pays peut avoir des obligations (ex. fiscalité, emploi des étrangers, données médicales plus sensibles). Il faut donc prévoir des modules pays (Data isolation, formulaires et règles locale) et un paramétrage multi-juridiction.  

## 11. Conclusions et recommandations  

La mise en place d’un SIRH extensible pour le Gabon et l’international requiert un noyau de fonctionnalités stable et des extensions paramétrables. Il est recommandé :  

- **Concevoir un noyau de base de données** clair (personnes, contrats, postes) commun à tous, et ajouter des modules/pays avec leurs propres règles. Par exemple, les congés et paie peuvent avoir des éléments spécifiques par pays (CNSS Gabon vs sécurité sociale FRA).  
- **Architecture orientée services** avec API et bus d’événements pour faciliter l’intégration et l’évolution.  
- **Approche incrémentale** (MVP) pour prouver rapidement les gains métier (ex. premier module paie simple) avant de complexifier.  
- **Paramétrage poussé** des règles métier : un moteur de règles ou scripts métiers (par ex. en python ou DSL) peut rendre l’application flexible sans recompilation.  
- **Gestion rigoureuse de la conformité** : tenir à jour les versions légales (Code du travail, prélèvements, conventions) et prévoir l’affichage contextuel (lien vers texte de loi, voire Jurisprudence locale si pertinent).  
- **Séparation des responsabilités** : les administrateurs RH doivent pouvoir modifier les paramètres métier (hors code source), les administrateurs IT gérer la plateforme et la sécurité, sans qu’un rôle empiète sur l’autre.  
- **Documenter toutes les décisions** : pour chaque règle métier importante (durée de congé, taux CNSS, workflow d’approbation), garder une trace écrite (dans la documentation fonctionnelle) avec la source légale.  

Ce rapport recense les principales exigences et recommandations. Les informations non vérifiées (par exemple, taux de cotisation exacte) sont identifiées comme besoins de validation locale. Un audit de conformité final (juridique et sécurité) doit être réalisé avant la mise en production. Le SIRH conçu ainsi offrira une base modulaire robuste, un socle stable et des extensions (par pays, secteur) versionnées, évitant une complexité « infinie ». 

**Sources :** textes de loi gabonais (Code du Travail n°022/2021, loi CNDP 001/2011), normes ISO (30414, 30409, 30405, 45001, 9001, 27001). Les citations sont datées aux lois en vigueur. Des points sujets à interprétation locale sont indiqués pour expertise complémentaire.