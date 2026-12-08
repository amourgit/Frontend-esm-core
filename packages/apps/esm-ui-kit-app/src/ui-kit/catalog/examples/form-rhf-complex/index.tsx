import type React from 'react';
import { FormRhfComplex } from '@egen/ui-kit/components/examples/form-rhf-complex';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-complex — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-complex',
  description: 'À documenter.',
  component: FormRhfComplex as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfComplex />',
  propsDoc: [],
};

export default entry;
