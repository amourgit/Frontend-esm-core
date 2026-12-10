# Changesets

Toute modification d'un paquet publié (`@egen-civitas/*`) s'accompagne d'un changeset : `yarn changeset`.

- **Release** : à chaque push sur `main`, `.github/workflows/release.yml` ouvre (ou met à jour) la PR « chore: release packages ».
  La fusionner publie sur npm. Rien n'est publié sans cette fusion.
- **Canary** : `.github/workflows/publish-next.yml` (déclenchement manuel) publie en tag `next`.
- **Secret requis** : `NPM_TOKEN` (ou `NPM_AUTH_TOKEN`) dans les secrets du dépôt, token npm autorisé sur le scope `@egen-civitas`.
- Paquets privés (`core-contracts`, `esm-core`, `storybook`) : jamais versionnés ni publiés.
