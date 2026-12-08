import type React from 'react';
import { FormRhfSelect } from '@egen/ui-kit/components/examples/form-rhf-select';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-select — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-select',
  description: 'À documenter.',
  component: FormRhfSelect as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfSelect />',
  propsDoc: [],
};

export default entry;
