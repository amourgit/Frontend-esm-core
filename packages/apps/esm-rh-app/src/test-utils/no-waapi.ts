// happy-dom ≥ 20.8 implémente l'API Web Animations. framer-motion l'utilise alors pour animer,
// et à chaque démontage `Animation.cancel()` rejette `finished` avec une AbortError que rien
// n'intercepte : vitest fait échouer la suite. On rétablit le comportement des versions
// précédentes de happy-dom pour les tests de rendu.
Reflect.deleteProperty(Element.prototype, 'animate');

import '@testing-library/jest-dom/vitest';
