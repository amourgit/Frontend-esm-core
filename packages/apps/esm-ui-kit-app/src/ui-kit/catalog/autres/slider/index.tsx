import type React from 'react';
import { Slider } from '@egen/ui-kit/components/autres/slider';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  slider — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'slider',
  description: 'À documenter.',
  component: Slider as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Slider />',
  propsDoc: [],
};

export default entry;
