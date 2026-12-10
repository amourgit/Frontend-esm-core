import type React from 'react';
import { Combobox } from '@egen-civitas/ui-kit/components/ui/combobox';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  combobox — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'combobox',
  description: 'À documenter.',
  component: Combobox as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Combobox />',
  propsDoc: [],
};

export default entry;
