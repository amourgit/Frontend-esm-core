import type React from 'react';
import ComboboxPopover from '../../../../demos/examples/combobox-popover';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  combobox-popover — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'combobox-popover',
  description: 'À documenter.',
  component: ComboboxPopover as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ComboboxPopover />',
  propsDoc: [],
};

export default entry;
