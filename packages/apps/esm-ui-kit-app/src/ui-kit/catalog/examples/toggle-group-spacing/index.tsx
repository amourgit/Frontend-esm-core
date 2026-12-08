import type React from 'react';
import { ToggleGroupSpacing } from '@egen/ui-kit/components/examples/toggle-group-spacing';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-group-spacing — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-group-spacing',
  description: 'À documenter.',
  component: ToggleGroupSpacing as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleGroupSpacing />',
  propsDoc: [],
};

export default entry;
