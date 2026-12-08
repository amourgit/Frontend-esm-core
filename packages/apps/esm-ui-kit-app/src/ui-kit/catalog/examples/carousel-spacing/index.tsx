import type React from 'react';
import { CarouselSpacing } from '@egen/ui-kit/components/examples/carousel-spacing';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  carousel-spacing — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'carousel-spacing',
  description: 'À documenter.',
  component: CarouselSpacing as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CarouselSpacing />',
  propsDoc: [],
};

export default entry;
