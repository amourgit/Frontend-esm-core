import type React from 'react';
import CheckboxDisabled from '../../../../demos/examples/checkbox-disabled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  checkbox-disabled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'checkbox-disabled',
  description: 'À documenter.',
  component: CheckboxDisabled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CheckboxDisabled />',
  propsDoc: [],
};

export default entry;
