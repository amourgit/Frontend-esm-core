import type React from 'react';
import { ItemVariant } from '@egen/ui-kit/components/examples/item-variant';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-variant — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-variant',
  description: 'À documenter.',
  component: ItemVariant as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemVariant />',
  propsDoc: [],
};

export default entry;
