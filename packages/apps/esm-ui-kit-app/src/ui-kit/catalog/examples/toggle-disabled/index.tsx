import type React from 'react';
import ToggleDisabled from '../../../../demos/examples/toggle-disabled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  toggle-disabled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'toggle-disabled',
  description: 'À documenter.',
  component: ToggleDisabled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ToggleDisabled />',
  propsDoc: [],
};

export default entry;
