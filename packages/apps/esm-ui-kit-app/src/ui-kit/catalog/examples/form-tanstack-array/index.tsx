import type React from 'react';
import { FormTanstackArray } from '@egen/ui-kit/components/examples/form-tanstack-array';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-array — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-array',
  description: 'À documenter.',
  component: FormTanstackArray as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackArray />',
  propsDoc: [],
};

export default entry;
