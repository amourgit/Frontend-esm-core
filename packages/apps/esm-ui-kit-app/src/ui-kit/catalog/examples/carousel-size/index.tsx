import type React from 'react';
import { CarouselSize } from '@egen/ui-kit/components/examples/carousel-size';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  carousel-size — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'carousel-size',
  description: 'À documenter.',
  component: CarouselSize as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CarouselSize />',
  propsDoc: [],
};

export default entry;
