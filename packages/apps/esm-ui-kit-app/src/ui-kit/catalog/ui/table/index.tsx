import type React from 'react';
import { Table } from '@egen-civitas/ui-kit/components/ui/table';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  table — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'table',
  description: 'À documenter.',
  component: Table as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Table />',
  propsDoc: [],
};

export default entry;
