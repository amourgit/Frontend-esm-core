import type React from 'react';
import { TypographyTable } from '@egen/ui-kit/components/examples/typography-table';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-table — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-table',
  description: 'À documenter.',
  component: TypographyTable as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyTable />',
  propsDoc: [],
};

export default entry;
