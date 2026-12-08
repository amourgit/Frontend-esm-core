import type React from 'react';
import { FormRhfTextarea } from '@egen/ui-kit/components/examples/form-rhf-textarea';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-textarea — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-textarea',
  description: 'À documenter.',
  component: FormRhfTextarea as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfTextarea />',
  propsDoc: [],
};

export default entry;
