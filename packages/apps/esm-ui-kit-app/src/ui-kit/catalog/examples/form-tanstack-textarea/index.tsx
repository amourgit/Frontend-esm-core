import type React from 'react';
import { FormTanstackTextarea } from '@egen/ui-kit/components/examples/form-tanstack-textarea';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-textarea — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-textarea',
  description: 'À documenter.',
  component: FormTanstackTextarea as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormTanstackTextarea />',
  propsDoc: [],
};

export default entry;
