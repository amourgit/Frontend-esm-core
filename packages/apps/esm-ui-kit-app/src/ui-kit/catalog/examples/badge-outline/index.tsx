import type React from 'react';
import { BadgeOutline } from '@egen/ui-kit/components/examples/badge-outline';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  badge-outline — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'badge-outline',
  description: 'À documenter.',
  component: BadgeOutline as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<BadgeOutline />',
  propsDoc: [],
};

export default entry;
