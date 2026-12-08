import type React from 'react';
import { FormRhfRadioGroup } from '@egen/ui-kit/components/examples/form-rhf-radiogroup';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-radiogroup — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-radiogroup',
  description: 'À documenter.',
  component: FormRhfRadioGroup as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfRadioGroup />',
  propsDoc: [],
};

export default entry;
