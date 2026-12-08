import type React from 'react';
import { ToggleDemo } from '@egen/ui-kit/components/examples/toggle-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-demo',
  description: 'À documenter.',
  component: ToggleDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleDemo />',
  propsDoc: [],
};

export default entry;
