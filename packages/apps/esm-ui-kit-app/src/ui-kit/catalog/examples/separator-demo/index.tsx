import type React from 'react';
import { SeparatorDemo } from '@egen/ui-kit/components/examples/separator-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  separator-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'separator-demo',
  description: 'À documenter.',
  component: SeparatorDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SeparatorDemo />',
  propsDoc: [],
};

export default entry;
