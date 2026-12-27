import type React from 'react';
import { SphereImageGrid, type SphereImage } from '@egen/ui-kit';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sphere-image-grid — entrée vitrine (catalog). Données de démo uniquement.
// =============================================================================

/** Pastille colorée générée localement : aucune image distante. */
const avatar = (name: string, from: string, to: string) => {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><text x="40" y="50" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const PEOPLE: Array<[string, string, string]> = [
  ['Awa Ngoma', '#6366f1', '#312e81'],
  ['Brice Meye', '#0ea5e9', '#0c4a6e'],
  ['Clarisse Obame', '#f472b6', '#831843'],
  ['Davy Ondo', '#34d399', '#064e3b'],
  ['Estelle Nguema', '#fbbf24', '#78350f'],
  ['Fabrice Ovono', '#fb7185', '#881337'],
  ['Grâce Ekomy', '#a78bfa', '#4c1d95'],
  ['Hervé Koumba', '#22d3ee', '#164e63'],
  ['Inès Moutsinga', '#f97316', '#7c2d12'],
  ['Jules Massengo', '#4ade80', '#14532d'],
];

const DEMO_IMAGES: SphereImage[] = PEOPLE.map(([name, from, to], i) => ({
  id: `demo-${i}`,
  src: avatar(name, from, to),
  alt: name,
  title: name,
  description: 'Membre de l’équipe — contenu de démonstration',
}));

const VARIANT_PROPS = { images: DEMO_IMAGES, containerSize: 520, autoRotate: true };

const entry: UiKitComponentEntry = {
  name: 'sphere-image-grid',
  description:
    'Grille d’images en sphère 3D (@egen/ui-kit) : distribution de Fibonacci, rotation au drag avec inertie, auto-rotation, mise à l’échelle et anticollision ; clic configurable par le consommateur via onImageClick.',
  component: SphereImageGrid as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: VARIANT_PROPS,
  variants: [
    { name: 'auto-rotate', props: VARIANT_PROPS },
    {
      name: 'statique',
      props: { ...VARIANT_PROPS, autoRotate: false, dragSensitivity: 0.8 },
    },
    {
      name: 'compact',
      props: { ...VARIANT_PROPS, containerSize: 320, sphereRadius: 110, baseImageScale: 0.16 },
    },
  ],
  usage: `import { SphereImageGrid, type SphereImage } from '@egen/ui-kit';

const images: SphereImage[] = people.map((p) => ({
  id: p.id,
  src: p.photoUrl,
  alt: p.fullName,
  title: p.fullName,
  description: p.role,
}));

// Comportement par défaut : visionneuse intégrée au clic.
<SphereImageGrid images={images} containerSize={520} autoRotate />

// Clic contrôlé par le consommateur : la visionneuse ne s'ouvre pas,
// l'action est définie avec ses propres états (navigation, modale…).
<SphereImageGrid
  images={images}
  onImageClick={(image) => navigate(\`/personnes/\${image.id}\`)}
/>`,
  propsDoc: [
    { name: 'images', type: 'SphereImage[]', description: 'id, src, alt, title?, description?' },
    { name: 'containerSize', type: 'number', defaultValue: '400', description: 'Taille du conteneur en px.' },
    { name: 'sphereRadius', type: 'number', defaultValue: 'containerSize * 0.5' },
    { name: 'dragSensitivity', type: 'number', defaultValue: '0.5' },
    { name: 'momentumDecay', type: 'number', defaultValue: '0.95' },
    { name: 'maxRotationSpeed', type: 'number', defaultValue: '5' },
    {
      name: 'baseImageScale',
      type: 'number',
      defaultValue: '0.12',
      description: 'Taille de référence (à ~12 images) ; ajustée automatiquement selon le nombre (1/√n borné).',
    },
    { name: 'hoverScale', type: 'number', defaultValue: '1.2' },
    { name: 'perspective', type: 'number', defaultValue: '1000' },
    { name: 'autoRotate', type: 'boolean', defaultValue: 'false' },
    { name: 'autoRotateSpeed', type: 'number', defaultValue: '0.3' },
    {
      name: 'onImageClick',
      type: '(image: SphereImage, index: number) => void',
      description:
        'Clic contrôlé par le consommateur : la visionneuse intégrée est désactivée quand le handler est fourni.',
    },
    { name: 'className', type: 'string' },
  ],
};

export default entry;
