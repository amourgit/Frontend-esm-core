import type React from 'react';
import { ButtonWithIcon } from '@egen/ui-kit/components/examples/button-with-icon';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-with-icon — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-with-icon',
  description: 'À documenter.',
  component: ButtonWithIcon as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonWithIcon />',
  propsDoc: [],
};

export default entry;
