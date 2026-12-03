# Phase 5 — Reconstruction de l'app « Sites »

> **Objectif** : l'app `esm-sites-app` n'est plus une maquette : **aucune donnée en dur**, tout vient du registre et du
> contexte ; elle devient l'**hôte** des sites, dans lequel d'autres apps contribuent des sections.
> **Dépôt** : Core (`packages/apps/esm-sites-app`). **Prérequis** : phases 2, 3, 4.
> **Règle** : cette phase **supprime** du code et des données ; chaque suppression est justifiée dans le suivi.

---

### Étape 5.1 — Inventaire de l'existant

- **Où** : `esm-sites-app/src/` (`data/sites-data.ts` 301 lignes ; `pages/` : `sites-list`, `site-layout`,
  `site-applications`, `site-tasks`, `site-members`, `site-resources`, `site-activity`, `site-settings`, `site-context.ts` ;
  `home-sections/` ; `routes.json` ; `utils/`).
- **Faire** : tableau dans le suivi : *fichier / rôle / source de données / décision* (**garder**, **réécrire depuis le
  registre**, **supprimer**, **transformer en slot**). Repérer **toutes** les données personnelles ou métier :
  ```sh
  grep -rniE "responsable|M\. |Mme|direction|DSI|DRH|srv-" packages/apps/esm-sites-app/src
  ```
- **Vérifier** : chaque fichier a une décision.

### Étape 5.2 — Concevoir la cible (décisions)

Décisions retenues (à consigner, modifiables par écrit) :

| Page actuelle | Décision | Raison |
| --- | --- | --- |
| Liste des sites | **Réécrite** depuis le registre filtré par Espace actif | Donnée réelle disponible |
| Mise en page d'un site (en-tête, onglets) | **Réécrite** : en-tête = site du registre ; onglets = **sections contribuées** | Le Site n'a pas de contenu propre |
| « Applications » | **Réécrite** : contributions **visibles dans le site** (`isContributionVisible`), regroupées par section | C'est la vue du contexte |
| Tâches, membres, ressources, activité, paramètres (maquettes) | **Supprimées** de l'app | Aucune source réelle ; relèvent d'**autres apps** qui contribueront via le slot ci-dessous |
| (nouveau) | Slot `site-section-slot` | Permet à toute app d'ajouter une section (onglet) à un site, filtrée par contexte |

Le **slot** `site-section-slot` : extension avec `meta: { label | labelKey, route?, order, spaces?, sites?, sitesScope?,
requires? }` et un composant ; l'hôte les rend en onglets **filtrés** par `isContributionVisible`.

### Étape 5.3 — Supprimer les données et les entrées en dur

- **Faire** : supprimer `src/data/sites-data.ts` ; supprimer des `routes.json` les entrées de navigation propres à des
  sites nommés (`sites-nav-dsi`, `sites-nav-drh`, …) ; ne garder **une seule** entrée de navigation « Sites »
  (`labelKey`, `requires: ["sites"]`, **sans** `workspaces`). Supprimer les pages maquettes décidées en 5.2.
- **Vérifier** : `grep -rniE "srv-|BIKANGA|DSI|DRH|direction" packages/apps/esm-sites-app` ne renvoie **rien** (hors
  commentaires de migration, à supprimer).
- **Piège** : retirer d'abord les imports de `sites-data.ts` partout (le compilateur les signale).

### Étape 5.4 — Page « Liste des sites »

- **Faire** : lire le registre via `useSpacesSites()` ; afficher `sitesVisibleInSpace(...)` sous forme d'**arbre**
  navigable (réutiliser les composants existants si adaptés) ; états **vides propres** :
  - mode inactif (`off`/`spaces`) → message « Les sites ne sont pas activés » (clé de traduction), aucun bouton d'action ;
  - le **Site par défaut existe toujours** en mode `full` : la liste n'est jamais vide ; un seul site → liste simple, avec (si
    privilège d'administration) un lien vers l'administration pour en créer d'autres ;
  Clic sur un site : `setActiveSite(id)` **et** navigation vers la route configurée (`sites.route`).
- **Tests** : états vides (3), arbre, clic.

### Étape 5.5 — Page « Site actif » (hôte)

- **Faire** : `site-layout` : en-tête (nom, sigle, description, chemin d'ancêtres) ; onglets = sections du slot
  `site-section-slot` visibles dans le contexte + onglet « Applications » (5.6). Deep-link `/sites/{id}` : si le site
  n'existe pas ou n'est pas visible dans l'Espace actif → message « site introuvable » + retour à la liste (jamais
  d'écran blanc).
- **Tests** : site inexistant ; site masqué par l'espace ; site désactivé ; sections filtrées.

### Étape 5.6 — Onglet « Applications » du site

- **Faire** : lister les **entrées de navigation** et extensions visibles pour `(espace actif, ce site)` en réutilisant
  la fonction de construction de `esm-navigation-app` **si exportable sans dépendance de code** ; sinon, lire les
  mêmes slots avec `useExtensionSlotMeta` et appliquer `isContributionVisible` (avec la clé de contribution 4.5, donc
  **les affectations s'appliquent**). Grouper par `section` / `group` existants.
- **Tests** : une app affectée à un site apparaît ; une autre non ; sous-arbre (`subtree`) vs `self`.

### Étape 5.7 — Slot `site-section-slot` et documentation

- **Faire** : déclarer/consommer le slot ; l'ajouter au README de l'app et au guide `docs/guide-contexte-org.md`
  (comment une app ajoute un onglet à un site). Pas d'app contributrice obligatoire pour la livraison ; fournir **un
  exemple de test** (fixture) qui contribue une section.

### Étape 5.8 — `home-sections`

- **Où** : `src/home-sections/`.
- **Faire** : lire ce qu'elles affichent ; si elles utilisent des données en dur, les brancher sur le registre ou les
  supprimer (justifier). Neutraliser les libellés.

### Étape 5.9 — Traductions et neutralité

- **Faire** : toutes les clés dans `translations/fr.json` et `en.json` ; aucun libellé d'organisation ; relancer le
  `grep` de 5.3.

### Étape 5.10 — Tests de l'app

- **Faire** : réécrire `root.test.tsx` et les tests de pages sur les fixtures ; vérifier « plus aucune donnée en dur »
  par un test qui lit le dossier `src/` et cherche les termes interdits (préfigure 10.4).

### Étape 5.11 — Suivi

- Cocher ; consigner les suppressions (fichiers, lignes) et le nombre de lignes retirées.

## Critères de sortie de la phase 5

- [ ] `sites-data.ts` et toutes les maquettes supprimés ; aucune donnée personnelle dans l'app.
- [ ] Liste, hôte et onglet « Applications » alimentés par le registre et le contexte.
- [ ] États vides et sites introuvables gérés sans écran cassé.
- [ ] Slot `site-section-slot` opérationnel et documenté.
