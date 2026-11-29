import type React from 'react';
import { FormTanstackSelect } from '@egen/ui-kit/src/components/autres/form-tanstack-select';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-select — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'form-tanstack-select',
  description: 'À documenter.',
  component: FormTanstackSelect as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackSelect />',
  propsDoc: [],
};

export default entry;
