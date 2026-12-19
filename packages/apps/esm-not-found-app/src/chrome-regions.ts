/**
 * Régions du chrome de la coque (ossature d'`esm-layout-app`) qu'une page plein écran masque. Ce sont des identifiants
 * de l'ossature, pas des composants : la page ne touche ni au DOM ni au CSS, elle propose une couche de réglages.
 */
export const CHROME_REGIONS = [
  'page.haut',
  'page.bas',
  'page.rail-gauche',
  'page.rail-droite',
  'page.zone-gauche',
  'page.zone-droite',
  'page.zone-bas',
  'page.espace-travail',
] as const;

/** Rang de la couche : au-dessus des propositions des apps, sous les couches du déploiement et de l'utilisateur. */
export const FULLSCREEN_RANK = 90;

/** Document de régions : chaque région du chrome est masquée (`visibility.hidden`, l'état des régions est conservé). */
export const hideChromeDocument = () => ({
  regions: Object.fromEntries(CHROME_REGIONS.map((id) => [id, { visibility: { hidden: true } }])),
});
