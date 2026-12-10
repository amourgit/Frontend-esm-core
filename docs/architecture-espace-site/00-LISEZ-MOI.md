# Architecture Espace → Site → Apps — Dossier de conception

> **Amendement D34 (7 décembre 2026)** : le système tenant n'existe plus (ADR-21 du framework : une instance EGEN = une organisation). La chaîne est **Espace → Site → Apps**. Tout passage de ce dossier qui mentionne `esm-tenant`, `EGEN_TENANT_*`, `X-Tenant-ID`, `EGEN_CTX_TENANT_SCOPED` ou `tenantScoped` est **historique et ne fait plus foi** ; l'étape 9.6 est retirée.
> **Amendement D35 à D42 (8 décembre 2026)** : réforme du framework et du Core (framework neutre, pipeline de politiques de visibilité FW-05, shell et CLI `egen` passés dans le Core, `esm-styleguide` fusionné dans `@egen-civitas/ui-kit`). **Lire `16-reforme-de-decembre-divergences-et-decisions.md`** : la phase 3 est **reconstruite** ; tout passage contraire des autres documents ne fait plus foi.

> **Statut** : plan détaillé validé pour exécution — **aucune ligne de code n'est encore écrite**.
> **Dépôts concernés** : `Frontend-esm-core` (système métier, **propriétaire** du sujet) et, de façon
> minimale et générique, `Frontend-esm-framework` (mécanismes uniquement).
> **Suivi d'avancement (à tenir à jour à chaque étape)** : [`SUIVI-ESPACE-SITE.md`](./SUIVI-ESPACE-SITE.md).

## 1. À quoi sert ce dossier

Il décrit comment doter le Core d'un **système de contexte organisationnel** :

```
Instance                ← une organisation par instance EGEN (plus aucun système tenant)
  └── Espace            ← frontière d'audience : qui voit quoi
        └── Site        ← regroupement fonctionnel : à quoi ça sert (arbre à profondeur illimitée)
              └── Apps  ← déclarent leurs contextes cibles ; le contexte actif filtre ce qui s'affiche
```

Trois exigences gouvernent tout le reste :

1. **Activable et désactivable.** Tout le monde ne veut pas organiser son déploiement en espaces et en sites.
   Système éteint = comportement strictement identique à « sans contexte », zéro surcoût, rien d'affiché.
2. **Zéro valeur codée en dur.** Aucun nom d'espace, de site, de direction, de personne dans le code, ni dans les données du
   dépôt. Le code pose un **socle** et deux entités techniques (l'Espace par défaut, le Site par défaut) ; tout le reste est
   **configuration** (`.env`, fichiers runtime, interface d'administration), à chaud.
3. **Contrôle total depuis le Core**, par une interface d'administration, sans toucher au code ni au framework.

## 2. Comment lire ce dossier (ordre conseillé)

| # | Document | Pour qui / pour quoi |
| --- | --- | --- |
| 01 | [`01-vision-et-principes.md`](./01-vision-et-principes.md) | Tout le monde. Le « pourquoi » et les règles non négociables. |
| 02 | [`02-nomenclature.md`](./02-nomenclature.md) | Tout le monde. Le vocabulaire **générique** à utiliser partout (code, config, docs). |
| 03 | [`03-etat-des-lieux.md`](./03-etat-des-lieux.md) | Développeurs. Ce qui existe déjà (vérifié dans le code) et les écarts à combler. |
| 04 | [`04-architecture-cible.md`](./04-architecture-cible.md) | Développeurs. Modèle de données, composants, flux, filtrage. |
| 05 | [`05-activation-et-desactivation.md`](./05-activation-et-desactivation.md) | Développeurs / exploitants. L'interrupteur, les modes, le canal `.env`. |
| 06 | [`06-configuration.md`](./06-configuration.md) | Développeurs / exploitants. Sources de configuration, priorités, schéma. |
| 07 | [`07-administration.md`](./07-administration.md) | Développeurs / UX. L'espace d'administration qui pilote le tout. |
| 08 | [`08-contrat-declaration-apps.md`](./08-contrat-declaration-apps.md) | Équipes d'apps (internes et externes). Comment une app déclare ses contextes. |
| 09 | [`09-strategie-de-tests.md`](./09-strategie-de-tests.md) | Développeurs / relecteurs. Ce qu'on teste, comment, où. |
| 10 | [`10-guide-developpeur.md`](./10-guide-developpeur.md) | **Développeur novice : à lire avant la première étape.** |
| 11 | [`11-decisions-et-risques.md`](./11-decisions-et-risques.md) | Tout le monde. Décisions prises (ADR) et risques. |
| 12 | [`12-gabarits-exemples.md`](./12-gabarits-exemples.md) | Exemples de gabarits de configuration (jamais des défauts du code). |
| 16 | [`16-reforme-de-decembre-divergences-et-decisions.md`](./16-reforme-de-decembre-divergences-et-decisions.md) | **Réforme de décembre : divergences, décisions D35 à D42, plan révisé. À lire avec le 15.** |
| 15 | [`15-guide-de-reprise.md`](./15-guide-de-reprise.md) | **Reprendre le travail : point exact, boucle de travail, principes de tests, tests restants. À lire en premier à chaque nouvelle session.** |
| 14 | [`14-espaces-et-sites-par-defaut.md`](./14-espaces-et-sites-par-defaut.md) | **Règle d'amorçage : Espace par défaut et Site par défaut. À lire en premier avec le 01.** |
| 13 | [`13-contrat-persistance-http.md`](./13-contrat-persistance-http.md) | Contrat proposé pour une persistance serveur (équipe backend). |
| — | [`phases/`](./phases/) | **Le plan d'exécution** : une fiche par phase, étape par étape. |
| — | [`SUIVI-ESPACE-SITE.md`](./SUIVI-ESPACE-SITE.md) | Le tableau de bord d'avancement. |

## 3. Les phases en un coup d'œil

| Phase | Titre | Livrable principal |
| --- | --- | --- |
| [0](./phases/PHASE-00-cadrage.md) | Cadrage, état de référence, branche | Base verte, décisions figées |
| [1](./phases/PHASE-01-interrupteur-et-env.md) | Interrupteur maître et canal `.env` | `EGEN_CTX_*` de bout en bout, système éteint par défaut |
| [2](./phases/PHASE-02-noyau-de-contexte.md) | Noyau de contexte (modèle, sources, store, URL) | Contexte actif fiable, config sans valeur métier |
| [3](./phases/PHASE-03-moteur-de-filtrage.md) | Moteur de filtrage par Espace et par Site | `isContributionVisible` + navigation filtrée |
| [4](./phases/PHASE-04-declarations-des-apps.md) | Déclarations par les apps (internes + externes) | Contrat `meta` adopté, apps migrées |
| [5](./phases/PHASE-05-app-sites.md) | Reconstruction de l'app « Sites » | Plus aucune donnée en dur |
| [6](./phases/PHASE-06-administration.md) | Espace d'administration | CRUD espaces/sites, inventaire, paramètres |
| [7](./phases/PHASE-07-persistance-et-audit.md) | Persistance, import/export, audit | Les changements survivent, traçabilité |
| [8](./phases/PHASE-08-gabarits-et-amorcage.md) | Gabarits et amorçage | Démarrage assisté, présets neutres |
| [9](./phases/PHASE-09-durcissement.md) | Durcissement : a11y, i18n, perf, sécurité, offline (étape 9.6 retirée, D34) | Qualité production |
| [10](./phases/PHASE-10-documentation-et-livraison.md) | Documentation, tests d'architecture, release, migration | Livraison propre |
| [11](./phases/PHASE-11-horizon.md) | Horizon (hors périmètre immédiat) | Pistes cadrées |

## 4. Règle d'or de la lecture des étapes

Chaque étape d'une phase est écrite pour qu'un développeur **qui découvre le dépôt** puisse l'exécuter :
elle dit **où** travailler (chemins réels, vérifiés), **quoi** faire (pas à pas), **comment vérifier** (critères
d'acceptation observables) et **les pièges** connus. Si une étape ne suffit pas, **ne pas improviser** : consigner la
question dans le journal du suivi et proposer une décision (voir `10-guide-developpeur.md`, §« Quand on est bloqué »).
