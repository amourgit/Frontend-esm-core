import type React from 'react';
import { ItemIcon } from '@egen/ui-kit/components/examples/item-icon';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-icon — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-icon',
  description: 'À documenter.',
  component: ItemIcon as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemIcon />',
  propsDoc: [],
};

export default entry;
