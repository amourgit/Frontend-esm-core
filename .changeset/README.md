# Changesets

Seul le ui-kit est publié sur npm, sous le nom **`@egen-civitas/ui-kit`** ; dans le workspace il s'appelle
`@egen/ui-kit` (c'est ce nom qu'on cite dans un changeset : `yarn changeset`).

- **Release** : à chaque push sur `main`, `.github/workflows/release.yml` ouvre (ou met à jour) la PR « chore: release packages ».
  La fusionner publie sur npm (`yarn ci:publish`). Rien n'est publié sans cette fusion.
- **Canary** : `.github/workflows/publish-next.yml` (déclenchement manuel) publie en tag `next` (`yarn ci:publish-next`).
- **Secret requis** : `NPM_TOKEN` (ou `NPM_AUTH_TOKEN`) dans les secrets du dépôt, token npm autorisé sur le scope `@egen-civitas`.
- Tous les autres paquets (Shell, `egen`, apps, `core-contracts`, `esm-core`, `storybook`) sont privés : jamais versionnés ni publiés.
