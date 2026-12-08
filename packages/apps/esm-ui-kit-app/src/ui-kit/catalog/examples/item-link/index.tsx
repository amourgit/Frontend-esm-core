import type React from 'react';
import { ItemLink } from '@egen/ui-kit/components/examples/item-link';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-link — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-link',
  description: 'À documenter.',
  component: ItemLink as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemLink />',
  propsDoc: [],
};

export default entry;
