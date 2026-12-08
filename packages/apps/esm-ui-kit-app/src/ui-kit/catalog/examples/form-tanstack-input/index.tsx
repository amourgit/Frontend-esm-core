import type React from 'react';
import { FormTanstackInput } from '@egen/ui-kit/components/examples/form-tanstack-input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-input',
  description: 'À documenter.',
  component: FormTanstackInput as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackInput />',
  propsDoc: [],
};

export default entry;
