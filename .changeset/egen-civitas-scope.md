---
'@egen-civitas/egen': major
'@egen-civitas/esm-app-shell': minor
---

Le Core publie désormais sous le scope `@egen-civitas`, comme le framework (les noms `@egen/*` n'ont jamais été publiés).
`egen` et `esm-app-shell` poursuivent leur lignée npm existante.

**Rupture (`egen`)** : Node.js `^22.22.2 || ^24.15.0 || >=26` requis (yargs 18, pacote 22).
`esm-app-shell` : démarrage découpé en modules (`src/boot`), runtime du ui-kit partagé en singleton Module Federation.
