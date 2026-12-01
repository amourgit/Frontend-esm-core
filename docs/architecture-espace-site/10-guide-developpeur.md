# 10 — Guide du développeur (à lire avant la première étape)

> Ce guide suppose que vous savez lire du TypeScript et du React, mais que **vous découvrez ce dépôt**.

## 1. Les deux dépôts et comment ils s'articulent

- **`Frontend-esm-framework`** : bibliothèques (`@egen-civitas/esm-*`), shell (`esm-app-shell`), outillage
  (`egen`, `rspack-config`). On y ajoute **uniquement du générique**.
- **`Frontend-esm-core`** : les apps (`packages/apps/esm-*-app`) et la config. C'est là qu'on travaille **le plus**.
- Le Core consomme le framework **publié sur npm**. Une modification du framework n'est visible dans le Core qu'après
  **publication** d'une nouvelle version et mise à jour des dépendances (`yarn deps:egen` dans le Core).
  → Les phases ordonnent donc le travail : framework d'abord, **publication**, puis Core.
- Le shell est livré **pré-compilé** avec *sa* version du framework : un helper récent du framework peut ne pas exister
  au runtime. Voir le pattern de repli dans `esm-navigation-app/src/utils/buildNavItemsFromSlot.ts`.

## 2. Mise en route

```sh
# Core
git clone https://github.com/amourgit/Frontend-esm-core.git && cd Frontend-esm-core
git checkout main && git pull
yarn install                         # Yarn 4 (jamais npm)
yarn deps:egen:check                 # vérifie l'alignement des @egen-civitas/*
yarn turbo run test --filter="@egen/esm-spaces-sites-app"   # état de référence de l'app

# Framework (dépôt séparé, uniquement quand une étape le demande)
git clone https://github.com/amourgit/Frontend-esm-framework.git
```

> Si `yarn install` plante avec une erreur WASM de `@yarnpkg/libzip` : problème déjà rencontré, contourné en
> générant le `yarn.lock` avec `@yarnpkg/cli-dist`. Ne pas modifier le `yarn.lock` à la main ; demander de l'aide
> via le journal du suivi.

## 3. Règles de codage du dépôt (extraits)

- Composants : `*.component.tsx` ; tests : `*.test.tsx` ; styles en `*.scss` (le dépôt migre vers Tailwind : suivre
  la convention de l'app touchée, ne pas mélanger).
- Textes : `t('clé', 'texte par défaut')`, jamais de texte français en dur sans clé ; ajouter la clé dans
  `translations/fr.json` **et** `en.json`.
- Prettier : 120 colonnes, guillemets simples, virgules finales.
- Commits : [Conventional Commits](https://www.conventionalcommits.org/) (`feat(spaces-sites): …`, `docs(…)`, `test(…)`).
- **Règle permanente** : ne jamais modifier la logique d'authentification, ni la logique métier d'une app non concernée.
  Si quelque chose d'autre semble à corriger : le **consigner** dans le suivi, ne pas le corriger.
- Aucune dépendance `Core → framework` ajoutée « en passant » : on consomme les exports publics de
  `@egen-civitas/esm-framework`.
- Utiliser `tools/scaffold-app.py` pour créer une app (jamais copier-coller une app existante).

## 4. Méthode de travail pour chaque étape

1. **Lire** l'étape en entier, puis les fichiers listés dans « Où ».
2. **Écrire le test d'abord** (ou en même temps) en s'appuyant sur la matrice (`09`).
3. **Faire le plus petit changement** qui satisfait l'étape. Pas de refactoring opportuniste.
4. **Lancer** les tests du paquet, le typecheck, le lint, le build du paquet.
5. **Vérifier à la main** le critère d'acceptation (indiqué dans l'étape).
6. **Mettre à jour** `SUIVI-ESPACE-SITE.md` (case cochée, commit, décisions, pièges).
7. **Commit** (message conventionnel) ; **push sur `main`** une fois la validation obtenue et les tests verts.
   Les hooks `husky` sont ignorés (`--no-verify`) tant que les échecs anciens de typecheck/tests ne sont pas traités :
   **ce qui compte est un build vert**. Cela ne dispense **pas** d'exécuter les tests de l'étape.

## 5. Quand on est bloqué

1. Relire l'étape et le document de référence qu'elle cite.
2. Chercher la même mécanique dans le **système tenant** (c'est le modèle) :
   `framework/packages/framework/esm-tenant`.
3. Consulter `docs/integration-apps/` et `docs/guide-montage-apps-rails-zones.md`.
4. Toujours bloqué : écrire dans le journal du suivi (« Question ») **avec une proposition de décision** et continuer
   avec elle (choix le plus simple, le plus conforme aux principes `01`, réversible). Ne pas attendre sans rien faire.

## 6. Pièges connus (récapitulatif)

| Piège | Conséquence | Parade |
| --- | --- | --- |
| Oublier une des copies de la table du pont `.env` | Variable ignorée en silence | Test de dérive (1.7) |
| Appeler un helper du framework absent du shell pré-compilé | La TopBar plante | Repli `typeof fn === 'function'` |
| Lire `window.egenCtx*` ailleurs que dans `kernel/deployment.ts` | Interrupteur contournable | Test d'architecture |
| Écrire dans le store depuis une app | Contexte incohérent | Écrivain unique : le noyau |
| Mettre une valeur métier « pour tester » dans un `_default` ou un `routes.json` | Viole P3 | Fixtures neutres, test d'architecture |
| Éditer les `meta` d'une app depuis l'administration | Divergence avec le dépôt de l'app | Inventaire en lecture seule |
| Boucle URL ↔ store (le store écrit l'URL, l'URL réécrit le store) | Rendu infini | Comparer avant d'écrire ; test dédié |
| Oublier que `provide()` est en mémoire | Changements perdus au rechargement | Adaptateur de persistance + bandeau « non persisté » |
| Supprimer un `id` utilisé par des liens ou des `meta` | Liens et filtres orphelins | Garde de suppression + inventaire |
| Pousser une version framework sans la publier | Le Core ne la voit pas | Étape « publication » explicite dans la phase |
