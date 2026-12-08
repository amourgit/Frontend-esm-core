import type React from 'react';
import { ButtonGroupOrientation } from '@egen/ui-kit/components/examples/button-group-orientation';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-orientation — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-orientation',
  description: 'À documenter.',
  component: ButtonGroupOrientation as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupOrientation />',
  propsDoc: [],
};

export default entry;
