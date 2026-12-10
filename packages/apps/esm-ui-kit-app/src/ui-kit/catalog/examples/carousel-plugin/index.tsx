import type React from 'react';
import CarouselPlugin from '../../../../demos/examples/carousel-plugin';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  carousel-plugin — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'carousel-plugin',
  description: 'À documenter.',
  component: CarouselPlugin as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CarouselPlugin />',
  propsDoc: [],
};

export default entry;
