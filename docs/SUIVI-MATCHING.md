# Suivi — alignement du Core sur le moteur de matching

Moteur : `@egen-civitas/esm-matching` (dépôt framework, `docs/matching/`). Les apps l'importent depuis
`@egen-civitas/esm-framework` ; `ui-kit` l'importe directement.

## Règle

Toute décision « cette donnée correspond-elle à cette configuration ? » passe par le moteur :
`engine.test` pendant un rendu, `engine.run` quand il faut suivre la progression ou déclencher des actions.

## Fait
- Filtres de `ui-kit` (`matchesFilters`), donc annuaire, actualités et événements
- Validation des champs de `ui-kit` (`useFieldValidation`)
- Audiences (`esm-informations-app`), filtre de département (`esm-annuaire-app`)
- Règles d'affichage de la TopBar (`isAllowedByRule`)
- Niveau des journaux (`esm-logs-app`)

## Hors périmètre
Outillage de build (`tooling/egen`), service worker, contrôles de format isolés (URL, identifiant, couleur), recherche
libre par texte, démonstrations du ui-kit : ce ne sont pas des données confrontées à des configurations.
