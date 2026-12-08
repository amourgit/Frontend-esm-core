import type React from 'react';
import { FormFormischTextarea } from '@egen/ui-kit/components/examples/form-formisch-textarea';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-formisch-textarea — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-formisch-textarea',
  description: 'À documenter.',
  component: FormFormischTextarea as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormFormischTextarea />',
  propsDoc: [],
};

export default entry;
