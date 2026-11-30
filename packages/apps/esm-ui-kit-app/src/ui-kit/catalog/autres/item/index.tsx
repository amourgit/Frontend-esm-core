import type React from 'react';
import { Item } from '@egen/ui-kit/components/autres/item';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'item',
  description: 'À documenter.',
  component: Item as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Item />',
  propsDoc: [],
};

export default entry;
