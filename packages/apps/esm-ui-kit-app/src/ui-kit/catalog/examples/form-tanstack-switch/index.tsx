import type React from 'react';
import FormTanstackSwitch from '../../../../demos/examples/form-tanstack-switch';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-switch — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-switch',
  description: 'À documenter.',
  component: FormTanstackSwitch as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackSwitch />',
  propsDoc: [],
};

export default entry;
