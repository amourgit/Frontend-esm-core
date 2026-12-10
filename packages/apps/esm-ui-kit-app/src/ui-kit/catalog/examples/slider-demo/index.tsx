import type React from 'react';
import SliderDemo from '../../../../demos/examples/slider-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  slider-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'slider-demo',
  description: 'À documenter.',
  component: SliderDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SliderDemo />',
  propsDoc: [],
};

export default entry;
