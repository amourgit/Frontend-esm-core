import type React from 'react';
import FieldCheckbox from '../../../../demos/examples/field-checkbox';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-checkbox — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-checkbox',
  description: 'À documenter.',
  component: FieldCheckbox as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldCheckbox />',
  propsDoc: [],
};

export default entry;
