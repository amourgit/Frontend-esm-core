import type React from 'react';
import { ItemDropdown } from '@egen/ui-kit/components/examples/item-dropdown';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-dropdown — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-dropdown',
  description: 'À documenter.',
  component: ItemDropdown as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemDropdown />',
  propsDoc: [],
};

export default entry;
