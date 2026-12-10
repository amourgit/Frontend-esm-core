# @egen-civitas/esm-login-app

## 10.0.0

### Major Changes

- ea6eabb: Compatibilité avec le framework 3.x (couche clinique retirée) : les apps n'utilisent plus d'API supprimées, et restent compatibles avec les versions 2.x actuellement publiées.

  - `esm-home-app` : la vitrine de composants ne présente plus `NumericDataPoint`.
  - `esm-implementer-tools-app` : suppression des éditeurs de valeur « concept », « type d'attribut de personne » et « type d'identifiant d'entité », liés aux types de configuration `Type.ConceptUuid`, `Type.PersonAttributeTypeUuid` et `Type.EntityIdentifierTypeUuid` (retirés du framework) ; ces valeurs s'éditent désormais comme n'importe quel texte.
  - `esm-offline-tools-app` : app neutre : plus de colonnes sexe/âge ni de type de ressource propre à un métier. `fetchCurrentEntity` (retiré du framework) est remplacé par un utilitaire local `fetchEntity` qui interroge la ressource REST `${restBaseUrl}/entity` et renvoie un `OfflineEntity` (`id`, `name`, champs libres) ; la dépendance de types externe qui servait à cette app est retirée. L'ancien repli sur les entités `entity-registration` enregistrées hors-ligne n'est pas repris, aucune app de ce dépôt n'en produit (le contenu de ces éléments de synchronisation est lu sous la clé `entity`).
  - `esm-login-app` : suppression du sélecteur de lieu de connexion (page `login/location`, extension `location-picker`, lien « changer de lieu » `location-changer`) et de la configuration `chooseLocation` ; le changement d'espace passe par le sélecteur d'espace de la navigation. Le texte « poweredBySubtext » ne mentionne plus de système de dossier médical.

### Minor Changes

- 0293fbd: Pied de page de la connexion : il crédite désormais CIVITAS (l'entreprise qui a créé EGEN) à la place d'EGEN (le produit). Le logo CIVITAS complet, tel que fourni, dont la hauteur s'adapte à l'espace du pied de page (9 % de la hauteur de fenêtre, entre 3,5 et 6 rem), renvoie vers https://civitas-africa.vercel.app/ (nouvel onglet, `noopener noreferrer`). Le lien « En savoir plus » vers le site d'EGEN est retiré, ainsi que les clés de traduction `builtWith` et `learnMore` ; nouvelles clés `builtBy`, `civitasLogo`, `civitasLinkLabel` (en, fr ; les autres langues retombent sur l'anglais).

  Branding : ajout du logo CIVITAS dans `branding/` (master et version web), régénérables par `generate-derivatives.py` (les dérivés EGEN sont reproduits à l'identique) ; README mis à jour (EGEN = produit, CIVITAS = éditeur).

### Patch Changes

- 73867ea: Nouveau logo EGEN (mascotte) : deux variantes — logo seul et logo + « EGEN » — centralisées dans `branding/` (source unique, avec masters, dérivés web, favicon et icône PWA). La topbar niveau 1, la page de connexion, « changer le mot de passe » et le pied de page de connexion utilisent désormais ces fichiers ; l'ancien sprite SVG fourni par le framework n'est plus utilisé et les filtres `brightness(0) invert(1)` (prévus pour un logo monochrome) sont retirés.
- Updated dependencies [47beb6c]
  - @egen-civitas/ui-kit@0.2.0
