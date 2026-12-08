import type React from 'react';
import { ToggleGroupDemo } from '@egen/ui-kit/components/examples/toggle-group-outline';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-group-outline — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-group-outline',
  description: 'À documenter.',
  component: ToggleGroupDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleGroupDemo />',
  propsDoc: [],
};

export default entry;
