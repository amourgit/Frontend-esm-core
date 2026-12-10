import type React from 'react';
import DropdownMenuDialog from '../../../../demos/examples/dropdown-menu-dialog';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dropdown-menu-dialog — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'dropdown-menu-dialog',
  description: 'À documenter.',
  component: DropdownMenuDialog as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DropdownMenuDialog />',
  propsDoc: [],
};

export default entry;
