import type React from 'react';
import { CarouselDemo } from '@egen/ui-kit/components/examples/carousel-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  carousel-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'carousel-demo',
  description: 'À documenter.',
  component: CarouselDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CarouselDemo />',
  propsDoc: [],
};

export default entry;
