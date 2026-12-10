import type React from 'react';
import ItemLink from '../../../../demos/examples/item-link';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-link — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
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
