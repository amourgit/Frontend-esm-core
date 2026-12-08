import type React from 'react';
import { FormTanstackRadioGroup } from '@egen/ui-kit/components/examples/form-tanstack-radiogroup';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-radiogroup — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-radiogroup',
  description: 'À documenter.',
  component: FormTanstackRadioGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackRadioGroup />',
  propsDoc: [],
};

export default entry;
