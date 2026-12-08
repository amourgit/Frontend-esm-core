import type React from 'react';
import { FormRhfPassword } from '@egen/ui-kit/components/examples/form-rhf-password';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-password — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-password',
  description: 'À documenter.',
  component: FormRhfPassword as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfPassword />',
  propsDoc: [],
};

export default entry;
