/**
 * Logos du projet — ré-export de la source unique `esm-branding-app/src/default-logo.ts`
 * (elle-même adossée à <racine du dépôt>/branding/, voir branding/README.md).
 * N'exporter ici que les variantes réellement utilisées par l'app : chaque import
 * est embarqué dans son bundle.
 *
 * `logoDefaultFull` : logo de l'entreprise + nom, tant que `logo.src` n'est pas
 * renseigné dans la configuration.
 *
 * `noelBackdropSrc` : image d'environnement du fond de Noël, tant que
 * `groundSrc` n'est pas renseigné dans la configuration de la région.
 */
export { logoDefaultFull } from '../../esm-branding-app/src/default-logo';
export { noelBackdropSrc } from '../../esm-branding-app/src/noel-backdrop';
