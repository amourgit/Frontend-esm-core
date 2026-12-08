import type React from 'react';
import { ItemAvatar } from '@egen/ui-kit/components/examples/item-avatar';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  item-avatar — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'item-avatar',
  description: 'À documenter.',
  component: ItemAvatar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ItemAvatar />',
  propsDoc: [],
};

export default entry;
