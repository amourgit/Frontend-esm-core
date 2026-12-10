/**
 * Source unique des paquets publiés sur npm par le Core.
 *
 * Dans le workspace, le ui-kit s'appelle `@egen/ui-kit` : le Shell, les apps et le tooling le consomment en
 * `workspace:*`, jamais depuis npm. Seul le tarball publié est renommé `@egen-civitas/ui-kit` (le scope npm
 * autorisé), au moment de la publication (tools/ci-publish.mjs). Tout autre paquet du Core reste `private`.
 */
export const PUBLISH_TARGETS = [
  {
    dir: 'packages/ui-kit',
    workspaceName: '@egen/ui-kit',
    npmName: '@egen-civitas/ui-kit',
    /** Fichiers qui doivent figurer dans le tarball (tools/verify-publish.mjs). */
    expectedFiles: [
      'dist/index.js',
      'dist/internal.js',
      'dist/r/registry.json',
      'dist/r/button.json',
      'dist/r/theme.json',
      'egen.tw.css',
      'styles.css',
    ],
  },
];

export const NPM_SCOPE = '@egen-civitas/';

/** Manifeste publié : nom npm, jamais `private`, aucun protocole de workspace résiduel. */
export function toPublishedManifest(manifest, target) {
  if (manifest.name !== target.workspaceName) {
    throw new Error(`${target.dir} : nom de workspace « ${manifest.name} », attendu « ${target.workspaceName} »`);
  }
  const published = { ...manifest, name: target.npmName };
  delete published.private;
  if (published.scripts) {
    const { prepublishOnly, prepack, postpack, ...scripts } = published.scripts;
    published.scripts = scripts;
  }
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [dep, range] of Object.entries(published[field] ?? {})) {
      if (String(range).startsWith('workspace:')) throw new Error(`${target.npmName} : ${field}.${dep} = ${range} (workspace:)`);
    }
  }
  return published;
}
