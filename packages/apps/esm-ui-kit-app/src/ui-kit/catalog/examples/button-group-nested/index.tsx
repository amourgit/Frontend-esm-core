import type React from 'react';
import { ButtonGroupNested } from '@egen/ui-kit/components/examples/button-group-nested';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-group-nested — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-group-nested',
  description: 'À documenter.',
  component: ButtonGroupNested as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonGroupNested />',
  propsDoc: [],
};

export default entry;
