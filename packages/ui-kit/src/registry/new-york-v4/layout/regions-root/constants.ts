/** Racine de l'arbre global : toute disposition de page se pose sous cette région. */
export const FRAME_REGION = 'page';
export const ORGANIZATION = 'default';
/**
 * Région des fonds de page, sous tout le reste. Sans parent tant que la grille historique existe : un enfant de
 * `page` passerait au-dessus des apps (voir docs/SUIVI-SHELL-REGIONS.md).
 */
export const BACKGROUND_REGION = 'page.fond';
/** Région de la barre du haut dans l'ossature par défaut (`@egen/esm-layout-app`). */
export const TOP_REGION = 'page.haut';
/** Préfixe historique des régions de la barre : les identifiants enregistrés par les utilisateurs le portent. */
export const TOPBAR_PREFIX = 'topbar.';
/**
 * Espace de traduction des textes de la barre (bouton « nouvelle région », libellé des annonces) : ils restent dans
 * les fichiers de l'app de la barre, chargée dès le démarrage.
 */
export const TOPBAR_NAMESPACE = '@egen/esm-primary-navigation-app';
