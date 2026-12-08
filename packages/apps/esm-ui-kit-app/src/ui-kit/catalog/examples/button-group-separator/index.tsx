import type React from 'react';
import { ButtonGroupSeparatorDemo } from '@egen/ui-kit/components/examples/button-group-separator';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-separator — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-separator',
  description: 'À documenter.',
  component: ButtonGroupSeparatorDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupSeparatorDemo />',
  propsDoc: [],
};

export default entry;
