import type React from 'react';
import { ToggleOutline } from '@egen/ui-kit/components/examples/toggle-outline';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-outline — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-outline',
  description: 'À documenter.',
  component: ToggleOutline as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleOutline />',
  propsDoc: [],
};

export default entry;
