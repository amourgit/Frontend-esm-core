import type React from 'react';
import { InputGroupDropdown } from '@egen/ui-kit/components/examples/input-group-dropdown';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-group-dropdown — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-group-dropdown',
  description: 'À documenter.',
  component: InputGroupDropdown as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputGroupDropdown />',
  propsDoc: [],
};

export default entry;
