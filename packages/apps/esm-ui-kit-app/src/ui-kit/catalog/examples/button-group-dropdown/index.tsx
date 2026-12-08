import type React from 'react';
import { ButtonGroupDropdown } from '@egen/ui-kit/components/examples/button-group-dropdown';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-dropdown — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-dropdown',
  description: 'À documenter.',
  component: ButtonGroupDropdown as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupDropdown />',
  propsDoc: [],
};

export default entry;
