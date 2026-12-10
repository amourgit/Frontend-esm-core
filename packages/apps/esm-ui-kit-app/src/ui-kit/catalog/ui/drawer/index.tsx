import type React from 'react';
import { Drawer } from '@egen-civitas/ui-kit/components/ui/drawer';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  drawer — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'drawer',
  description: 'À documenter.',
  component: Drawer as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Drawer />',
  propsDoc: [],
};

export default entry;
