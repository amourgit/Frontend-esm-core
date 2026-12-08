import type React from 'react';
import { ToggleSm } from '@egen/ui-kit/components/examples/toggle-sm';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-sm — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-sm',
  description: 'À documenter.',
  component: ToggleSm as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleSm />',
  propsDoc: [],
};

export default entry;
