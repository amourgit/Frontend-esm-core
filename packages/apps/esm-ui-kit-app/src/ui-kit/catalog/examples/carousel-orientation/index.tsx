import type React from 'react';
import { CarouselOrientation } from '@egen/ui-kit/components/examples/carousel-orientation';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  carousel-orientation — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'carousel-orientation',
  description: 'À documenter.',
  component: CarouselOrientation as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CarouselOrientation />',
  propsDoc: [],
};

export default entry;
