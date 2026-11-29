import type React from 'react';
import { CarouselDApiDemo } from '@egen/ui-kit/src/components/autres/carousel-api';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  carousel-api — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'carousel-api',
  description: 'À documenter.',
  component: CarouselDApiDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CarouselDApiDemo />',
  propsDoc: [],
};

export default entry;
