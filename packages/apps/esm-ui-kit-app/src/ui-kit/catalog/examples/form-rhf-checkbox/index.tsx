import type React from 'react';
import { FormRhfCheckbox } from '@egen/ui-kit/components/examples/form-rhf-checkbox';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-checkbox — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-checkbox',
  description: 'À documenter.',
  component: FormRhfCheckbox as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfCheckbox />',
  propsDoc: [],
};

export default entry;
