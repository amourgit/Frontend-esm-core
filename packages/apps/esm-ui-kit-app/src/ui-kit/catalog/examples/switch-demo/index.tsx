import type React from 'react';
import { SwitchDemo } from '@egen/ui-kit/components/examples/switch-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  switch-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'switch-demo',
  description: 'À documenter.',
  component: SwitchDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SwitchDemo />',
  propsDoc: [],
};

export default entry;
