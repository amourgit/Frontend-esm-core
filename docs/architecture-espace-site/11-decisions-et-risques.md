# 11 — Décisions (ADR) et risques

> Décisions prises pour avancer sans blocage (principe : trancher selon les conventions du projet, rester réversible).
> Chaque décision a un statut : **Retenue** (appliquée par le plan) ou **Ouverte** (à confirmer au moment indiqué).

## 1. Décisions

| # | Décision | Alternatives écartées | Raison | Statut |
| --- | --- | --- | --- | --- |
| D1 | Interrupteur `EGEN_CTX_MODE` ∈ `off`/`spaces`/`full`, **éteint par défaut** | Booléen simple ; un drapeau par niveau | Calqué sur `EGEN_TENANT_MODE` (cohérence, connu des équipes) ; 3 états couvrent les besoins | Retenue |
| D2 | Réglages de déploiement (catégorie A) **autoritaires** ; structure (B) superposable | Tout fusionner dans une seule pile | Sinon l'administration rallume ce que l'exploitant a éteint | Retenue |
| D3 | Appartenance **Site → Espaces** par `spaces: string[]` (défaut `['*']`), héritée par les enfants | `spaceId` unique obligatoire ; sites imbriqués sous l'espace | Un regroupement fonctionnel sert souvent plusieurs audiences ; compatibilité avec les sites existants | Retenue |
| D4 | ~~Sans site actif, tout est visible~~ | — | **Caduque** : remplacée par D30 (un Site est toujours actif en mode full) | Caduque |
| D5 | Cibler un site couvre ses **descendants** par défaut (`sitesScope: 'subtree'`) | `self` par défaut | Évite de redéclarer tout le sous-arbre ; `self` reste disponible | Retenue |
| D6 | Clé `meta.spaces` **alias additif** de `workspaces` (dépréciation douce) | Renommage cassant | Aucune app existante ne doit casser | Retenue |
| D7 | Store neutre `egen-contribution-context` (contrat public) en plus de `egen-spaces-sites` | Le framework lit `egen-spaces-sites` | Le framework ne doit pas connaître la forme du store du Core | Retenue |
| D8 | Visibilité = **fonction pure** du framework | Logique dans chaque app | Testable, partagée, générique | Retenue |
| D9 | Administration **dans** `esm-spaces-sites-app`, isolée et lazy | App séparée dès le départ | Propriétaire naturel du contexte ; moins de coordination ; extraction possible (règle de dépendance) | Retenue |
| D10 | L'administration **n'édite jamais** les `meta` d'un `routes.json` ; elle écrit des **affectations** (surcouche) | Édition des `meta` ; lecture seule pure | Une source de déclaration, une surcouche explicite (R3) | Retenue |
| D11 | Application **immédiate** des changements d'admin (pas de brouillon en v1) | Brouillon/publication | Simplicité ; brouillon en horizon | Retenue |
| D12 | Persistance via **adaptateurs** (`memory`, `local`, `http`) ; v1 livre `memory` + `local` + **contrat** `http` | Backend obligatoire | Le backend est hors périmètre ; le port rend son ajout trivial | Retenue |
| D13 | « Supprimer » une entrée héritée d'une couche basse = **désactivation** (`enabled:false`) | Suppression de la couche basse | La fusion est une superposition | Retenue |
| D14 | Gabarits : un seul intégré (`empty`) ; exemples hors paquet | Livrer des espaces par défaut | P3 : rien d'organisationnel dans le code | Retenue |
| D15 | Gating admin : `privileges` + garde de page + rappel « pas une sécurité » | Seulement masquer l'entrée | P9 | Retenue |
| D16 | Pas de paquet `esm-context*` ; vocabulaire « noyau de contexte » | Réutiliser `esm-context` | Collision avec l'`AppContext` du framework | Retenue |
| D17 | ~~`EGEN_CTX_TENANT_SCOPED`~~ — remplacée par D34 | — | Le tenant n'existe plus | Retirée |
| D18 | Le Site actif est lu dans l'URL par le **gabarit de route** configuré (`sites.route`), l'Espace par un **paramètre** (`?space=`) | Espace dans le chemin (`/{espace}/…`) | Le préfixage des routes est un chantier lourd (horizon) ; le paramètre est additif et sans risque | Retenue |
| D19 | Les icônes d'espace/site passent par la **liste blanche** d'icônes de la navigation | Icônes libres | Cohérence et sécurité (pas de chargement arbitraire) | Retenue |
| D22 | **Affectations** de contributions (clé `<module>/<extension>`) dans la configuration, publiées dans le store neutre (`overrides`) | Valeurs d'espace dans les `routes.json` | Une app livrée ne connaît pas les `id` d'un client ; aucune valeur de client dans le dépôt | Retenue |
| D23 | Aucun `id` d'espace/site de client dans un `routes.json` du dépôt (test 4.2) | Tolérance | P3 | Retenue |
| D27 | Une contribution sans déclaration appartient à l'**élément par défaut** de l'axe (pas à tous) ; `'*'` = tous | « Visible partout par défaut » | Consigne produit : au déploiement toutes les apps sont dans l'Espace/Site par défaut ; un nouvel Espace démarre vide | Retenue (voir `14`) |
| D28 | Espace par défaut (mode ≠ off) et Site par défaut (mode full) : entités **système** réelles, id technique `default`, noms traduits, renommables | Structure vide ; entités non modifiables | Aucune donnée d'organisation en dur, mais un point de départ réel et éditable | Retenue |
| D29 | `defaultSpaceId` / `defaultSiteId` : pointeurs résolus par couches ; `EGEN_CTX_DEFAULT_SPACE` en donne la base | Id figé | Le défaut doit pouvoir changer à chaud | Retenue |
| D30 | Espace actif et Site actif toujours définis ; « tous les sites » supprimé | Garder la vue « tous » | Cohérence avec D27 | Retenue |
| D31 | Sélecteur d'Espace visible même avec un seul Espace | Le masquer | Savoir où l'on est ; l'incident de navigation du 2 décembre | Retenue |
| D32 | Aucune structure d'organisation versionnée dans le dépôt (code, `routes.json`, `egen-config.json`) | Structure de référence dans `egen-config.json` | Consigne produit ; remplace D26 | Retenue |
| D33 | Noms par défaut fournis par le `.env`, **obligatoires** dès que le système est actif ; démarrage refusé sinon (serveur : `tools/ctx-env.mjs` ; application : `DeploymentError`) ; règles de forme communes, testées en parité | Noms traduits dans le code ; valeurs par défaut en dur | Consigne produit : « sans cela, le serveur doit planter, de façon flexible et sécurisée » | Retenue (voir `14` §3.3) |
| D34 | Le tenant n'existe plus (ADR-21 du framework) : chaîne Espace → Site → Apps, une instance = une organisation ; `EGEN_CTX_TENANT_SCOPED` / `tenantScoped` / étape 9.6 supprimés ; clés de stockage jamais préfixées | Conserver l'option en la neutralisant | Le framework a supprimé `esm-tenant`, `egenTenant*` et `egenCtxTenantScoped` ; le Core est aligné (c9fb04e2) | Retenue (7 déc. 2026) |
| D35 | Phase 3 reconstruite sur FW-05 / CO-02 : pipeline neutre dans le framework (extensions, pages, modals), **une** politique du Core ; **aucun** mot interdit dans le framework | Types et fonction dans `esm-extensions` | `no-business-code` du framework et ADR-01/03 l'interdisent | Retenue (8 déc. 2026) |
| D36 | Contrat de contexte (types, constante, `isContributionVisible`) **dans le noyau du Core** ; types seuls exposés aux apps | Paquet partagé ; contrat dans le framework | FW-06 retire `NavEntryMeta` du framework ; pas de couplage d'exécution | Retenue |
| D37 | Politique enregistrée **seulement si mode ≠ `off`**, désenregistrée au retour à `off`, `invalidateVisibility()` à chaque changement du store | Toujours enregistrée | « Éteint = rien » ; réactivité sans polling | Retenue |
| D38 | **Filtrage universel** des contributions assignées ; l'administration lit les contributions **sans filtre** (accès fourni à l'étape 3.11) | Filtrer app par app | Une seule règle ; l'administration doit pouvoir tout affecter | Retenue |
| D39 | `@egen-civitas/ui-kit` remplace `esm-styleguide` dans toutes les phases | — | Styleguide retiré du framework, UI centralisée dans le Core | Retenue |
| D40 | Contrat HTTP inchangé ; écrivain autorisé = Plugin Manager à terme ; affectation additive « tout le plugin » (`plugin: <id>`) | Réécrire le contrat | CO-03 ; additif, aucun test existant ne casse | Retenue |
| D41 | Pont `.env`, build du shell et `serve-prod` modifiés **dans le Core en un commit** ; « publier le framework » ne concerne plus que FW-05 ; `deps:egen` ignore les paquets du workspace | Cycle framework → publication pour le shell | Le shell et `egen` sont des paquets du Core | Retenue |
| D42 | Axes limités à **espace → site** ; axes configurables = horizon (phase 11) | Implémenter des axes génériques | Rester sur l'objectif | Retenue |
| D20 | Réutilisation de l'éditeur de config d'`esm-implementer-tools-app` pour les **paramètres génériques** : décision **après inventaire** (phase 6, 6.10) | Réécrire un éditeur | Ne pas dupliquer l'existant | **Ouverte** (6.10) |
| D21 | Format et point d'accès du backend (`http`) | — | Dépend de l'équipe backend | **Ouverte** (phase 7, 7.6 : contrat proposé) |

## 2. Risques

| # | Risque | Prob. | Impact | Parade |
| --- | --- | --- | --- | --- |
| R1 | **Régression de déploiement** : défaut `off` retire des sélecteurs actuellement visibles | Élevée | Moyen | Note de migration + `example.env` + mention dans le CHANGELOG + `EGEN_CTX_MODE=full` dans l'`.env` local du Core de référence (10.7) |
| R2 | Dérive des tables de pont `.env` | Moyenne | Élevé (variable ignorée en silence) | Test de dérive (1.7) |
| R3 | **Double source de vérité** : `meta` des apps vs ce que l'admin affiche | Moyenne | Moyen | Lecture seule (D10) ; la config n'écrase jamais les `meta` d'une app |
| R4 | Shell pré-compilé sans le helper du framework | Élevée | Élevé (TopBar) | Repli local identique + test des deux chemins |
| R5 | Changements d'admin perdus (mémoire) | Élevée si mal compris | Moyen | Bandeau « non persisté », adaptateur `local`, export |
| R6 | Boucle URL ↔ store | Moyenne | Moyen | Comparaison avant écriture + test |
| R7 | Arbre de sites très profond/large : lenteur du sélecteur et de l'admin | Faible | Moyen | Résolution d'ancêtres mémoïsée, rendu virtualisé si > N nœuds (9.4) |
| R8 | Confusion « masquage = sécurité » | Moyenne | Élevé | Mentions explicites (P9, bandeau d'admin, doc) |
| R9 | Fuite de valeurs métier (tests, démos, traductions) | Moyenne | Faible/Moyen | Test d'architecture (10.4) |
| R10 | Surcharge du framework (trop de notions) | Faible | Moyen | Revue « générique ? » à chaque PR framework ; test de généricité (3.2) |
| R11 | Publication framework retardée → Core bloqué | Moyenne | Moyen | Phases ordonnées ; repli local ; étapes « publication » explicites |
| R12 | Verrou `EGEN_CTX_LOCK` contourné par l'UI | Faible | Élevé | Le refus est dans le **noyau**, pas dans l'UI ; test |
| R13 | Quota `localStorage` dépassé / navigateur privé | Moyenne | Faible | Gestion d'erreur + message ; repli mémoire |
| R14 | Identifiants réutilisés après suppression | Faible | Moyen | `id` figé ; garde de suppression ; inventaire des références |
| R15 | FW-05 absent du framework publié : la phase 3 dépend d'une publication | Moyenne | Élevé | Le livrer (neutre, additif) ; repli local de la navigation tant que la capacité manque ; publication par le propriétaire |
| R16 | Un mot interdit entre dans le framework (JSDoc, noms, chaînes) : `no-business-code` échoue | Moyenne | Moyen | Test de généricité (3.5) ; exemples neutres uniquement |
| R17 | Ordre des politiques avec l'activation des plugins (futur) | Faible | Moyen | Champ `order` documenté ; ET logique, échec fermé |
| R18 | Performance du pipeline à chaque calcul de slot | Faible | Moyen | Cible < 16 ms (200 extensions, 5 politiques), testée en 3.5 |
| R19 | Administration aveugle (le filtre masque ce qu'il faut affecter) | Moyenne | Élevé | Accès non filtré fourni en 3.11, **avant** la phase 5 |
| R20 | Mocks du framework sans FW-05 : tests d'apps cassés | Moyenne | Moyen | Mettre à jour `mock.tsx` et `mock-jest.tsx` dans la même PR (3.4) |
