import type React from 'react';
import { SheetSide } from '@egen/ui-kit/components/examples/sheet-side';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sheet-side — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'sheet-side',
  description: 'À documenter.',
  component: SheetSide as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SheetSide />',
  propsDoc: [],
};

export default entry;
