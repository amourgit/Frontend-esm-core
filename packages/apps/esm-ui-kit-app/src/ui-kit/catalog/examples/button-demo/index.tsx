import type React from 'react';
import { ButtonDemo } from '@egen/ui-kit/components/examples/button-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-demo',
  description: 'À documenter.',
  component: ButtonDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonDemo />',
  propsDoc: [],
};

export default entry;
