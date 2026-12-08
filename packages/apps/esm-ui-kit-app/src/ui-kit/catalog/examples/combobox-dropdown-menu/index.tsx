import type React from 'react';
import { ComboboxDropdownMenu } from '@egen/ui-kit/components/examples/combobox-dropdown-menu';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  combobox-dropdown-menu — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'combobox-dropdown-menu',
  description: 'À documenter.',
  component: ComboboxDropdownMenu as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ComboboxDropdownMenu />',
  propsDoc: [],
};

export default entry;
