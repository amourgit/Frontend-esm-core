import type React from 'react';
import { ButtonIcon } from '@egen/ui-kit/components/examples/button-icon';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-icon — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-icon',
  description: 'À documenter.',
  component: ButtonIcon as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonIcon />',
  propsDoc: [],
};

export default entry;
