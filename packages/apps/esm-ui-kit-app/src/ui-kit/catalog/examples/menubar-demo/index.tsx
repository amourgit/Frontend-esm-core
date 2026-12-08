import type React from 'react';
import { MenubarDemo } from '@egen/ui-kit/components/examples/menubar-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  menubar-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'menubar-demo',
  description: 'À documenter.',
  component: MenubarDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<MenubarDemo />',
  propsDoc: [],
};

export default entry;
