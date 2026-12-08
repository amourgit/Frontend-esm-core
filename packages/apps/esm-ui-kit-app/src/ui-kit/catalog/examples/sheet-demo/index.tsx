import type React from 'react';
import { SheetDemo } from '@egen/ui-kit/components/examples/sheet-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sheet-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'sheet-demo',
  description: 'À documenter.',
  component: SheetDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SheetDemo />',
  propsDoc: [],
};

export default entry;
