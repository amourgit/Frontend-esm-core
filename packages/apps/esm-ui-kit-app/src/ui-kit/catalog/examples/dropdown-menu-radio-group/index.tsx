import type React from 'react';
import { DropdownMenuRadioGroupDemo } from '@egen/ui-kit/components/examples/dropdown-menu-radio-group';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  dropdown-menu-radio-group — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'dropdown-menu-radio-group',
  description: 'À documenter.',
  component: DropdownMenuRadioGroupDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DropdownMenuRadioGroupDemo />',
  propsDoc: [],
};

export default entry;
