import type React from 'react';
import FieldSelect from '../../../../demos/examples/field-select';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  field-select — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'field-select',
  description: 'À documenter.',
  component: FieldSelect as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FieldSelect />',
  propsDoc: [],
};

export default entry;
