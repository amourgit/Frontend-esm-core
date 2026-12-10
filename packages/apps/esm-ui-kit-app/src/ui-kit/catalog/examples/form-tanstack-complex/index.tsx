import type React from 'react';
import FormTanstackComplex from '../../../../demos/examples/form-tanstack-complex';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-complex — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-complex',
  description: 'À documenter.',
  component: FormTanstackComplex as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackComplex />',
  propsDoc: [],
};

export default entry;
