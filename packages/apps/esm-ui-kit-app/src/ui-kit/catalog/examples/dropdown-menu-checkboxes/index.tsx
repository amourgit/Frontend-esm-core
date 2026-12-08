import type React from 'react';
import { DropdownMenuCheckboxes } from '@egen/ui-kit/components/examples/dropdown-menu-checkboxes';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dropdown-menu-checkboxes — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'dropdown-menu-checkboxes',
  description: 'À documenter.',
  component: DropdownMenuCheckboxes as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DropdownMenuCheckboxes />',
  propsDoc: [],
};

export default entry;
