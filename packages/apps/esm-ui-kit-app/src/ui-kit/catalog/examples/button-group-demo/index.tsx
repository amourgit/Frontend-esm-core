import type React from 'react';
import { ButtonGroupDemo } from '@egen/ui-kit/components/examples/button-group-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-demo',
  description: 'À documenter.',
  component: ButtonGroupDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupDemo />',
  propsDoc: [],
};

export default entry;
