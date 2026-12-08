import type React from 'react';
import { ComboboxDemo } from '@egen/ui-kit/components/examples/combobox-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  combobox-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'combobox-demo',
  description: 'À documenter.',
  component: ComboboxDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ComboboxDemo />',
  propsDoc: [],
};

export default entry;
