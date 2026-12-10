import type React from 'react';
import FormTanstackCheckbox from '../../../../demos/examples/form-tanstack-checkbox';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-checkbox — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-checkbox',
  description: 'À documenter.',
  component: FormTanstackCheckbox as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackCheckbox />',
  propsDoc: [],
};

export default entry;
