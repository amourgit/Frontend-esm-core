import type React from 'react';
import { ButtonRounded } from '@egen/ui-kit/components/examples/button-rounded';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  button-rounded — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'button-rounded',
  description: 'À documenter.',
  component: ButtonRounded as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ButtonRounded />',
  propsDoc: [],
};

export default entry;
