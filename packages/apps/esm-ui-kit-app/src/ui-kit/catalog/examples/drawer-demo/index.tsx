import type React from 'react';
import DrawerDemo from '../../../../demos/examples/drawer-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  drawer-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'drawer-demo',
  description: 'À documenter.',
  component: DrawerDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DrawerDemo />',
  propsDoc: [],
};

export default entry;
