import type React from 'react';
import { SelectDemo } from '@egen/ui-kit/components/examples/select-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  select-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'select-demo',
  description: 'À documenter.',
  component: SelectDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SelectDemo />',
  propsDoc: [],
};

export default entry;
