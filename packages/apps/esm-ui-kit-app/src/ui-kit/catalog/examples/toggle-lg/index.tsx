import type React from 'react';
import { ToggleLg } from '@egen/ui-kit/components/examples/toggle-lg';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-lg — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-lg',
  description: 'À documenter.',
  component: ToggleLg as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleLg />',
  propsDoc: [],
};

export default entry;
