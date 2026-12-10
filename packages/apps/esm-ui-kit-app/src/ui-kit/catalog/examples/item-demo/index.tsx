import type React from 'react';
import ItemDemo from '../../../../demos/examples/item-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-demo',
  description: 'À documenter.',
  component: ItemDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemDemo />',
  propsDoc: [],
};

export default entry;
