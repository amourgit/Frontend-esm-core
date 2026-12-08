import type React from 'react';
import { DropdownMenuDemo } from '@egen/ui-kit/components/examples/dropdown-menu-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dropdown-menu-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'dropdown-menu-demo',
  description: 'À documenter.',
  component: DropdownMenuDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DropdownMenuDemo />',
  propsDoc: [],
};

export default entry;
