import type React from 'react';
import { Sheet } from '@egen-civitas/ui-kit/components/ui/sheet';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sheet — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'sheet',
  description: 'À documenter.',
  component: Sheet as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Sheet />',
  propsDoc: [],
};

export default entry;
