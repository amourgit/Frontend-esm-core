import type React from 'react';
import ButtonSize from '../../../../demos/examples/button-size';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-size — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-size',
  description: 'À documenter.',
  component: ButtonSize as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonSize />',
  propsDoc: [],
};

export default entry;
