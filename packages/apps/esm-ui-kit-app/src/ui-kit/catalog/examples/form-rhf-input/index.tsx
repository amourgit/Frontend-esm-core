import type React from 'react';
import FormRhfInput from '../../../../demos/examples/form-rhf-input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-input',
  description: 'À documenter.',
  component: FormRhfInput as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfInput />',
  propsDoc: [],
};

export default entry;
