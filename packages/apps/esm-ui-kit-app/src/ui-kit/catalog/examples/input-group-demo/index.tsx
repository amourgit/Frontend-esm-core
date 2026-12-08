import type React from 'react';
import { InputGroupDemo } from '@egen/ui-kit/components/examples/input-group-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-demo',
  description: 'À documenter.',
  component: InputGroupDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupDemo />',
  propsDoc: [],
};

export default entry;
