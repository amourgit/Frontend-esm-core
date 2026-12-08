import type React from 'react';
import { ButtonOutline } from '@egen/ui-kit/components/examples/button-outline';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-outline — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-outline',
  description: 'À documenter.',
  component: ButtonOutline as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonOutline />',
  propsDoc: [],
};

export default entry;
