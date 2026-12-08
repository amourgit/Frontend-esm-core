import type React from 'react';
import { TableDemo } from '@egen/ui-kit/components/examples/table-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  table-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'table-demo',
  description: 'À documenter.',
  component: TableDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TableDemo />',
  propsDoc: [],
};

export default entry;
