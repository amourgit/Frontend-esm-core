const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { default: extendConfig, ...rest } = require('@egen-civitas/rspack-config');

/**
 * Modules du Core partagés en singleton entre le shell (fournisseur, cf. esm-app-shell/dependencies.json) et les apps.
 *
 * `@egen-civitas/ui-kit/internal` porte l'état d'exécution de l'UI (pile de modales, workspaces, workbench, toasts) : sans ce
 * partage chaque app en embarque une copie et la manipule en parallèle de celle du shell. Les imports sans état
 * (`@egen-civitas/ui-kit`, `@egen-civitas/ui-kit/components/*`) restent embarqués par app, pour profiter du tree-shaking.
 */
const CORE_SINGLETONS = ['@egen-civitas/ui-kit/internal'];

function dependsOn(packageName, cwd = process.cwd()) {
  const manifest = resolve(cwd, 'package.json');
  if (!existsSync(manifest)) return false;
  const { dependencies = {}, peerDependencies = {} } = JSON.parse(readFileSync(manifest, 'utf8'));
  return packageName in dependencies || packageName in peerDependencies;
}

function egenRspackConfig(env, argv) {
  const config = extendConfig(env, argv);

  // Une app externe qui n'utilise pas le ui-kit garde exactement la configuration du framework.
  if (dependsOn('@egen-civitas/ui-kit')) {
    const { sharing } = require('@rspack/core');
    config.plugins.push(
      new sharing.SharePlugin({
        shared: Object.fromEntries(
          CORE_SINGLETONS.map((name) => [name, { singleton: true, strictVersion: false, requiredVersion: false }]),
        ),
      }),
    );
  }

  return config;
}

module.exports = Object.assign(egenRspackConfig, rest, { CORE_SINGLETONS });
