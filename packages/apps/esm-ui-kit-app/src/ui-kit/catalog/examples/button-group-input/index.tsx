import type React from 'react';
import { ButtonGroupInput } from '@egen/ui-kit/components/examples/button-group-input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-input',
  description: 'À documenter.',
  component: ButtonGroupInput as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupInput />',
  propsDoc: [],
};

export default entry;
