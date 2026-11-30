import type React from 'react';
import { Menubar } from '@egen/ui-kit/components/autres/menubar';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  menubar — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'menubar',
  description: 'À documenter.',
  component: Menubar as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Menubar />',
  propsDoc: [],
};

export default entry;
