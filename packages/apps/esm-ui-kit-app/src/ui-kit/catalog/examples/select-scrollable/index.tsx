import type React from 'react';
import { SelectScrollable } from '@egen/ui-kit/components/examples/select-scrollable';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  select-scrollable — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'select-scrollable',
  description: 'À documenter.',
  component: SelectScrollable as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SelectScrollable />',
  propsDoc: [],
};

export default entry;
