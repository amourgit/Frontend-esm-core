import type React from 'react';
import { ItemGroupExample } from '@egen/ui-kit/components/examples/item-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-group',
  description: 'À documenter.',
  component: ItemGroupExample as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemGroupExample />',
  propsDoc: [],
};

export default entry;
