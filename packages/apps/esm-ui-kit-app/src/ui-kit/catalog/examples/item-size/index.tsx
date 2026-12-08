import type React from 'react';
import { ItemSizeDemo } from '@egen/ui-kit/components/examples/item-size';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-size — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-size',
  description: 'À documenter.',
  component: ItemSizeDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemSizeDemo />',
  propsDoc: [],
};

export default entry;
