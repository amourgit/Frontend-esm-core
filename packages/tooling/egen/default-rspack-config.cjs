const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { default: extendConfig, ...rest } = require('@egen-civitas/rspack-config');
const { scriptRuleConfig } = require('@egen-civitas/rspack-config');

// Runtime JSX automatique (`react/jsx-runtime`) pour toutes les apps du Core : les sources n'importent
// pas React pour le JSX, et le runtime classique de SWC émet `React.createElement` — il exige `React`
// en scope, absent de la plupart des fichiers. Sans ce réglage, seuls les modules chanceux (portés par
// la concatenation avec un voisin qui importe React) survivaient : « ReferenceError: React is not defined »
// ailleurs (ex. les démos du catalog ui-kit au rendu).
scriptRuleConfig.options ??= {};
scriptRuleConfig.options.jsc ??= {};
scriptRuleConfig.options.jsc.transform ??= {};
scriptRuleConfig.options.jsc.transform.react = { runtime: 'automatic' };

/**
 * Modules du Core partagés en singleton entre le shell (fournisseur, cf. esm-app-shell/dependencies.json) et les apps.
 *
 * `@egen/ui-kit/internal` porte l'état d'exécution de l'UI (pile de modales, workspaces, workbench, toasts) : sans ce
 * partage chaque app en embarque une copie et la manipule en parallèle de celle du shell. Les imports sans état
 * (`@egen/ui-kit`, `@egen/ui-kit/components/*`) restent embarqués par app, pour profiter du tree-shaking.
 */
const CORE_SINGLETONS = ['@egen/ui-kit/internal'];

function dependsOn(packageName, cwd = process.cwd()) {
  const manifest = resolve(cwd, 'package.json');
  if (!existsSync(manifest)) return false;
  const { dependencies = {}, peerDependencies = {} } = JSON.parse(readFileSync(manifest, 'utf8'));
  return packageName in dependencies || packageName in peerDependencies;
}

function egenRspackConfig(env, argv) {
  const config = extendConfig(env, argv);

  // Une app externe qui n'utilise pas le ui-kit garde exactement la configuration du framework.
  if (dependsOn('@egen/ui-kit')) {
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
