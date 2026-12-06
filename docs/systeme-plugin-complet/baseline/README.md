# Instantané de référence du registre (phase 0)

`registry-snapshot.json` fige, pour les 29 apps du Core, les pages, extensions et modals (nom, ordre, slot, privilèges, `meta`). Référence de non-régression avant et après chaque version du framework (XIV.6).

- Régénérer (changement voulu uniquement) : `yarn snapshot:registry`
- Vérifier : `yarn snapshot:registry:check` ou `node --test tools/registry-snapshot.test.mjs`
- Inventaire des usages du framework : `yarn inventory` (comptes approximatifs, voir `tools/inventory.mjs`)

Totaux au 6 décembre 2026 : 29 apps, 18 pages, 86 extensions, 3 modals, 19 slots.
