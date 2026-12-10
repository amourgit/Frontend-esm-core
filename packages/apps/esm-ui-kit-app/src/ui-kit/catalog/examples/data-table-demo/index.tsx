import type React from 'react';
import DataTableDemo from '../../../../demos/examples/data-table-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  data-table-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'data-table-demo',
  description: 'À documenter.',
  component: DataTableDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DataTableDemo />',
  propsDoc: [],
};

export default entry;
