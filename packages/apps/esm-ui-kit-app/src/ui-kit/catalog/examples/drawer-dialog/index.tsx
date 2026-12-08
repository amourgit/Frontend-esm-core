import type React from 'react';
import { DrawerDialogDemo } from '@egen/ui-kit/components/examples/drawer-dialog';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  drawer-dialog — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'drawer-dialog',
  description: 'À documenter.',
  component: DrawerDialogDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<DrawerDialogDemo />',
  propsDoc: [],
};

export default entry;
