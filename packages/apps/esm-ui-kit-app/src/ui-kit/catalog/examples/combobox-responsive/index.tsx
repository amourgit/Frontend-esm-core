import type React from 'react';
import { ComboBoxResponsive } from '@egen/ui-kit/components/examples/combobox-responsive';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  combobox-responsive — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'combobox-responsive',
  description: 'À documenter.',
  component: ComboBoxResponsive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ComboBoxResponsive />',
  propsDoc: [],
};

export default entry;
