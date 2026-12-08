import type React from 'react';
import { PaginationDemo } from '@egen/ui-kit/components/examples/pagination-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  pagination-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'pagination-demo',
  description: 'À documenter.',
  component: PaginationDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<PaginationDemo />',
  propsDoc: [],
};

export default entry;
