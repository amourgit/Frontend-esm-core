import type React from 'react';
import { ButtonGroupSelect } from '@egen/ui-kit/components/examples/button-group-select';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-select — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-select',
  description: 'À documenter.',
  component: ButtonGroupSelect as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupSelect />',
  propsDoc: [],
};

export default entry;
