import type React from 'react';
import { ButtonGroupSize } from '@egen/ui-kit/components/examples/button-group-size';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-size — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-size',
  description: 'À documenter.',
  component: ButtonGroupSize as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupSize />',
  propsDoc: [],
};

export default entry;
