import type React from 'react';
import { FormFormischInput } from '@egen/ui-kit/components/examples/form-formisch-input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-formisch-input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-formisch-input',
  description: 'À documenter.',
  component: FormFormischInput as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormFormischInput />',
  propsDoc: [],
};

export default entry;
