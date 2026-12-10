// L'index du catalog vitrine est généré (import.meta.glob n'est pas supporté
// par rspack) — régénéré à chaque invocation : build, serve, analyze.
require('./scripts/generate-catalog.mjs').generateCatalogIndex();

module.exports = require('@egen-civitas/egen/default-rspack-config');
