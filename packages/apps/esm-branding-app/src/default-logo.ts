// Logo fourni avec la solution (source unique : <racine du dépôt>/branding/, voir branding/README.md). Utilisé tant que
// l'entreprise n'a pas renseigné `logo.src` dans la configuration.
import civitasLogoFull from '../../../../branding/civitas-logo-full.png';
import ungLogoFull from '../../../../branding/ung-logo-full.png';

// Une seule variante UNG pour l'instant : icône et logo complet pointent sur
// le même asset, exposés sous deux noms pour les contextes d'usage.
export { civitasLogoFull, ungLogoFull as logoDefaultIcon, ungLogoFull as logoDefaultFull };
