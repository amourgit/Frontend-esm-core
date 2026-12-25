/**
 * Logos du projet — ré-export de la source unique `esm-branding-app/src/default-logo.ts`
 * (elle-même adossée à <racine du dépôt>/branding/, voir branding/README.md).
 * N'exporter ici que les variantes réellement utilisées par l'app : chaque import
 * est embarqué dans son bundle.
 *
 * Deux marques à ne pas confondre : EGEN est le produit, CIVITAS l'entreprise qui l'a créé.
 *
 *  - `logoDefaultFull` : logo + « EGEN » écrit (connexion, en-têtes)
 *  - `civitasLogoFull` : logo CIVITAS complet (tête + nom + signature), tel que fourni (pied de page : « créé par »)
 *  - `civitasWebsite` : site de CIVITAS, cible du lien du logo CIVITAS
 *  - `noelBackdropSrc` : image d'environnement du fond de Noël (page de connexion)
 */
export { civitasLogoFull, logoDefaultFull } from '../../esm-branding-app/src/default-logo';
export { noelBackdropSrc } from '../../esm-branding-app/src/noel-backdrop';

export const civitasWebsite = 'https://civitas-africa.vercel.app/';
